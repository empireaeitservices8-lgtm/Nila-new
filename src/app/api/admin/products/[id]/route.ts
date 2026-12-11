import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { deleteCloudinaryImage } from "@/lib/cloudinary";
import { requireAdminApi } from "@/lib/admin-auth";

const updateVariantSchema = z.object({
  id: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1, "Variant size/name is required"),
  sku: z.string().trim().min(1, "SKU is required"),
  price: z.coerce.number().positive("Price must be greater than 0"),
  salePrice: z.coerce.number().positive().nullable().optional(),
  stock: z.coerce.number().int().nonnegative().default(0),
});

const updateImageSchema = z.object({
  url: z.string().trim().url("Valid image URL is required"),
  publicId: z.string().trim().nullable().optional(),
  alt: z.string().trim().nullable().optional(),
  isMain: z.boolean().optional(),
});

const updateProductSchema = z.object({
  name: z.string().trim().min(1, "Product name is required"),
  malayalamName: z.string().trim().nullable().optional(),
  categoryId: z.string().trim().min(1, "Category is required"),
  description: z.string().trim().min(1, "Description is required"),
  ingredients: z.string().trim().nullable().optional(),
  storageInstructions: z.string().trim().nullable().optional(),
  variants: z.array(updateVariantSchema).min(1, "At least one variant is required"),
  images: z.array(updateImageSchema).default([]),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product payload." },
        { status: 400 }
      );
    }

    const existing = await prisma.product.findUnique({
      where: { id },
      include: { variants: true, images: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const data = parsed.data;
    const existingVariantIds = new Set(existing.variants.map((v) => v.id));
    const incomingExistingIds = new Set(
      data.variants.map((v) => v.id).filter((vid): vid is string => Boolean(vid))
    );
    const removedVariantIds = existing.variants
      .map((v) => v.id)
      .filter((vid) => !incomingExistingIds.has(vid));

    const variantsToUpdate = data.variants.filter(
      (v): v is typeof v & { id: string } =>
        Boolean(v.id && existingVariantIds.has(v.id))
    );
    const variantsToCreate = data.variants.filter(
      (v) => !v.id || !existingVariantIds.has(v.id)
    );

    const variantOps: Promise<unknown>[] = [];

    if (removedVariantIds.length > 0) {
      variantOps.push(
        prisma.productVariant.deleteMany({
          where: { id: { in: removedVariantIds } },
        })
      );
    }

    for (const v of variantsToUpdate) {
      variantOps.push(
        prisma.productVariant.update({
          where: { id: v.id },
          data: {
            name: v.name,
            sku: v.sku,
            price: v.price,
            salePrice: v.salePrice ?? null,
            stock: v.stock,
          },
        })
      );
    }

    if (variantsToCreate.length > 0) {
      variantOps.push(
        prisma.productVariant.createMany({
          data: variantsToCreate.map((v) => ({
            productId: id,
            name: v.name,
            sku: v.sku,
            price: v.price,
            salePrice: v.salePrice ?? null,
            stock: v.stock,
          })),
        })
      );
    }

    await Promise.all([
      prisma.product.update({
        where: { id },
        data: {
          name: data.name,
          malayalamName: data.malayalamName || null,
          categoryId: data.categoryId,
          description: data.description,
          ingredients: data.ingredients || null,
          storageInstructions: data.storageInstructions || null,
        },
      }),
      ...variantOps,
      (async () => {
        await prisma.productImage.deleteMany({ where: { productId: id } });
        if (data.images.length > 0) {
          await prisma.productImage.createMany({
            data: data.images.map((img, index) => ({
              productId: id,
              url: img.url,
              publicId: img.publicId || null,
              alt: img.alt || data.name,
              isMain: img.isMain ?? index === 0,
              type: index === 0 ? "MAIN" : "GALLERY",
              sortOrder: index,
            })),
          });
        }
      })(),
    ]);

    const updated = await prisma.product.findUniqueOrThrow({
      where: { id },
      include: {
        category: true,
        variants: { orderBy: { price: "asc" } },
        images: { orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] },
      },
    });

    const keptPublicIds = new Set(
      data.images.map((img) => img.publicId).filter(Boolean)
    );
    const removedPublicIds = existing.images
      .map((img) => img.publicId)
      .filter((pid): pid is string => Boolean(pid) && !keptPublicIds.has(pid));

    if (removedPublicIds.length > 0) {
      await Promise.all(
        removedPublicIds.map((pid) =>
          deleteCloudinaryImage(pid).catch((err) =>
            console.error("Failed to delete old Cloudinary asset:", err)
          )
        )
      );
    }

    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error("Failed to update product:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to update product.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  try {
    const { id } = await params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: { images: true },
    });

    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    await prisma.product.delete({ where: { id } });

    // Clean up associated images in Cloudinary
    await Promise.all(
      product.images
        .filter((img) => Boolean(img.publicId))
        .map((img) =>
          deleteCloudinaryImage(img.publicId as string).catch((err) =>
            console.error("Failed to delete Cloudinary asset:", err)
          )
        )
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete product:", error);
    return NextResponse.json(
      { error: "Failed to delete product. It may be referenced by existing orders." },
      { status: 500 }
    );
  }
}
