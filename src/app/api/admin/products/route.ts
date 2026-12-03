import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/catalog";
import { requireAdminApi } from "@/lib/admin-auth";

const variantSchema = z.object({
  name: z.string().trim().min(1, "Variant size/name is required"),
  sku: z.string().trim().min(1, "SKU is required"),
  price: z.coerce.number().positive("Price must be greater than 0"),
  salePrice: z.coerce.number().positive().nullable().optional(),
  stock: z.coerce.number().int().nonnegative().default(0),
});

const imageSchema = z.object({
  url: z.string().trim().url("Valid image URL is required"),
  publicId: z.string().trim().optional(),
  alt: z.string().trim().optional(),
  isMain: z.boolean().optional(),
});

const createProductSchema = z.object({
  name: z.string().trim().min(1, "Product name is required"),
  malayalamName: z.string().trim().optional(),
  slug: z.string().trim().optional(),
  shortDescription: z.string().trim().optional(),
  description: z.string().trim().min(1, "Description is required"),
  ingredients: z.string().trim().optional(),
  storageInstructions: z.string().trim().optional(),
  categoryId: z.string().trim().min(1, "Category is required"),
  variants: z.array(variantSchema).min(1, "At least one variant is required"),
  images: z.array(imageSchema).default([]),
});

export async function GET() {
  const authError = await requireAdminApi();
  if (authError) return authError;

  try {
    const products = await prisma.product.findMany({
      include: {
        category: true,
        variants: { orderBy: { price: "asc" } },
        images: { orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Failed to fetch admin products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products from MySQL." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  try {
    const body = await request.json();
    const parsed = createProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product payload." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const baseSlug = slugify(data.slug || data.name) || `product-${Date.now()}`;
    const existingSlug = await prisma.product.findUnique({
      where: { slug: baseSlug },
    });
    const finalSlug = existingSlug
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const product = await prisma.product.create({
      data: {
        name: data.name,
        malayalamName: data.malayalamName || null,
        slug: finalSlug,
        shortDescription: data.shortDescription || null,
        description: data.description,
        ingredients: data.ingredients || null,
        storageInstructions: data.storageInstructions || null,
        categoryId: data.categoryId,
        variants: {
          create: data.variants.map((v) => ({
            name: v.name,
            sku: v.sku,
            price: v.price,
            salePrice: v.salePrice ?? null,
            stock: v.stock,
          })),
        },
        images: {
          create: data.images.map((img, index) => ({
            url: img.url,
            publicId: img.publicId || null,
            alt: img.alt || data.name,
            isMain: img.isMain ?? index === 0,
            type: index === 0 ? "MAIN" : "GALLERY",
            sortOrder: index,
          })),
        },
      },
      include: {
        category: true,
        variants: true,
        images: true,
      },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Failed to create product:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to create product.",
      },
      { status: 500 }
    );
  }
}
