import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/catalog";
import { requireAdminApi } from "@/lib/admin-auth";

const createCategorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required"),
  slug: z.string().trim().optional(),
  description: z.string().trim().optional(),
  image: z.string().trim().url().optional().or(z.literal("")),
  imagePublicId: z.string().trim().optional(),
});

export async function GET() {
  const authError = await requireAdminApi();
  if (authError) return authError;

  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ categories });
  } catch (error) {
    console.error("Failed to fetch categories:", error);
    return NextResponse.json(
      { error: "Failed to fetch categories from MySQL." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  try {
    const body = await request.json();
    const parsed = createCategorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid category payload." },
        { status: 400 }
      );
    }

    const { name, description, image, imagePublicId } = parsed.data;
    const baseSlug = slugify(parsed.data.slug || name) || `category-${Date.now()}`;

    const existing = await prisma.category.findUnique({
      where: { slug: baseSlug },
    });
    const finalSlug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const category = await prisma.category.create({
      data: {
        name,
        slug: finalSlug,
        description: description || null,
        image: image || null,
        imagePublicId: imagePublicId || null,
      },
      include: {
        _count: { select: { products: true } },
      },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    console.error("Failed to create category:", error);
    return NextResponse.json(
      { error: "Failed to create category." },
      { status: 500 }
    );
  }
}
