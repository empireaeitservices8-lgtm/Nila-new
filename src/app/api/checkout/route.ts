import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const checkoutSchema = z.object({
  paymentMethod: z.enum(["WHATSAPP_QR", "COD"]).default("WHATSAPP_QR"),
  customer: z.object({
    firstName: z.string().trim().min(1, "First name is required"),
    lastName: z.string().trim().min(1, "Last name is required"),
    email: z.string().trim().email("Valid email is required"),
    phone: z.string().trim().min(7, "Valid phone number is required"),
    address: z.string().trim().min(3, "Address is required"),
    city: z.string().trim().min(1, "City is required"),
    state: z.string().trim().min(1, "State is required"),
    zip: z.string().trim().min(3, "PIN/ZIP code is required"),
  }),
  cart: z
    .array(
      z.object({
        id: z.string().min(1),
        variantId: z.string().min(1).optional(),
        productId: z.string().min(1).optional(),
        name: z.string().min(1),
        price: z.number().nonnegative(),
        quantity: z.number().int().positive(),
        size: z.string().optional(),
      })
    )
    .min(1, "Cart is empty"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid checkout payload",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { customer, cart, paymentMethod } = parsed.data;

    // Look up all variants from MySQL to compute authoritative prices
    const requestedIds = cart.map((item) => item.variantId || item.id);
    const dbVariants = await prisma.productVariant.findMany({
      where: {
        OR: [
          { id: { in: requestedIds } },
          { productId: { in: requestedIds } },
        ],
      },
      include: { product: true },
    });

    const variantById = new Map(dbVariants.map((v) => [v.id, v]));
    const firstVariantByProductId = new Map<string, (typeof dbVariants)[number]>();
    for (const v of dbVariants) {
      if (!firstVariantByProductId.has(v.productId)) {
        firstVariantByProductId.set(v.productId, v);
      }
    }

    const resolvedItems = cart.map((item) => {
      const lookupId = item.variantId || item.id;
      const variant =
        variantById.get(lookupId) ||
        (item.productId ? firstVariantByProductId.get(item.productId) : undefined) ||
        firstVariantByProductId.get(lookupId);

      if (!variant) {
        throw new Error(`Product variant not found for "${item.name}".`);
      }

      const unitPrice = variant.salePrice ?? variant.price;
      return {
        variantId: variant.id,
        quantity: item.quantity,
        price: unitPrice,
        name: variant.product.name,
        variantName: variant.name,
        currentStock: variant.stock,
      };
    });

    const totalAmount = resolvedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const shippingAmount = 0;
    const discountAmount = 0;
    const finalAmount = totalAmount - discountAmount + shippingAmount;

    const stockUpdates = resolvedItems
      .filter((item) => item.currentStock >= item.quantity)
      .map((item) =>
        prisma.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { decrement: item.quantity } },
        })
      );

    const [order] = await prisma.$transaction([
      prisma.order.create({
        data: {
          customerEmail: customer.email,
          status: "PENDING",
          totalAmount,
          discountAmount,
          shippingAmount,
          finalAmount,
          shippingAddress: {
            create: {
              type: "SHIPPING",
              name: `${customer.firstName} ${customer.lastName}`.trim(),
              email: customer.email,
              phone: customer.phone,
              street: customer.address,
              city: customer.city,
              state: customer.state,
              pinCode: customer.zip,
              country: "India",
            },
          },
          items: {
            create: resolvedItems.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
              price: item.price,
              name: item.name,
              variantName: item.variantName,
            })),
          },
          payment: {
            create: {
              provider: paymentMethod,
              amount: finalAmount,
              status: "PENDING",
            },
          },
        },
      }),
      ...stockUpdates,
    ]);

    return NextResponse.json(
      {
        success: true,
        orderId: order.id,
        finalAmount: order.finalAmount,
        paymentMethod,
        items: resolvedItems.map((item) => ({
          name: item.name,
          variantName: item.variantName,
          quantity: item.quantity,
          price: item.price,
        })),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Checkout error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to process checkout.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
