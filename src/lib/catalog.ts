import { prisma } from "@/lib/prisma";
import { getOptimizedCloudinaryUrl } from "@/lib/cloudinary";
import type { Prisma } from "@prisma/client";

export type StorefrontVariant = {
  id: string;
  name: string;
  sku: string;
  price: number;
  salePrice: number | null;
  stock: number;
};

export type StorefrontProductImage = {
  id: string;
  url: string;
  publicId: string | null;
  alt: string | null;
  isMain: boolean;
};

export type StorefrontProduct = {
  id: string;
  slug: string;
  name: string;
  malayalam: string;
  shortDescription: string;
  description: string;
  ingredients: string | null;
  storageInstructions: string | null;
  usageInstructions: string | null;
  category: string;
  categorySlug: string;
  sizes: string;
  price: number;
  salePrice: number | null;
  sku: string;
  inStock: boolean;
  defaultVariantId: string;
  image: string;
  images: StorefrontProductImage[];
  variants: StorefrontVariant[];
};

export type StorefrontCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string;
  count: number;
};

const DEFAULT_CATEGORY_IMAGE =
  "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600&auto=format&fit=crop";

const productInclude = {
  category: true,
  variants: {
    where: { status: "ACTIVE" as const },
    orderBy: { price: "asc" as const },
  },
  images: {
    orderBy: [{ isMain: "desc" as const }, { sortOrder: "asc" as const }],
  },
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof productInclude;
}>;

function mapProduct(product: ProductWithRelations): StorefrontProduct {
  const activeVariants = product.variants;
  const primaryVariant = activeVariants[0];
  const images = product.images.map((img) => ({
    id: img.id,
    url: getOptimizedCloudinaryUrl(img.url, { width: 1000 }),
    publicId: img.publicId,
    alt: img.alt,
    isMain: img.isMain,
  }));

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    malayalam: product.malayalamName || "",
    shortDescription: product.shortDescription || "",
    description: product.description,
    ingredients: product.ingredients,
    storageInstructions: product.storageInstructions,
    usageInstructions: product.usageInstructions,
    category: product.category.name,
    categorySlug: product.category.slug,
    sizes:
      activeVariants.length > 0
        ? activeVariants.map((v) => v.name).join(" / ")
        : "Standard",
    price: primaryVariant ? (primaryVariant.salePrice ?? primaryVariant.price) : 0,
    salePrice: primaryVariant?.salePrice ?? null,
    sku: primaryVariant?.sku || product.slug.toUpperCase(),
    inStock: activeVariants.some((v) => v.stock > 0),
    defaultVariantId: primaryVariant?.id || product.id,
    image: images[0]?.url || "",
    images,
    variants: activeVariants.map((v) => ({
      id: v.id,
      name: v.name,
      sku: v.sku,
      price: v.price,
      salePrice: v.salePrice,
      stock: v.stock,
    })),
  };
}

export type StorefrontSort = "newest" | "price-asc" | "price-desc" | "name-asc";

export async function getStorefrontProducts(options?: {
  limit?: number;
  category?: string;
  search?: string;
  sort?: StorefrontSort;
}): Promise<StorefrontProduct[]> {
  try {
    const where: Prisma.ProductWhereInput = {
      status: "ACTIVE",
    };

    if (options?.category) {
      where.category = {
        OR: [
          { slug: options.category },
          { name: options.category },
        ],
      };
    }

    if (options?.search && options.search.trim().length > 0) {
      const q = options.search.trim();
      where.OR = [
        { name: { contains: q } },
        { malayalamName: { contains: q } },
        { description: { contains: q } },
        { category: { name: { contains: q } } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      include: productInclude,
      orderBy:
        options?.sort === "name-asc"
          ? { name: "asc" }
          : { createdAt: "desc" },
      take: options?.limit,
    });

    const mapped = products.map(mapProduct);

    if (options?.sort === "price-asc") {
      mapped.sort((a, b) => a.price - b.price);
    } else if (options?.sort === "price-desc") {
      mapped.sort((a, b) => b.price - a.price);
    }

    return mapped;
  } catch (error) {
    console.error("Failed to fetch products from MySQL via Prisma:", error);
    return [];
  }
}

export async function getStorefrontCategories(): Promise<StorefrontCategory[]> {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: {
            products: {
              where: { status: "ACTIVE" },
            },
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      image: cat.image
        ? getOptimizedCloudinaryUrl(cat.image, { width: 800 })
        : DEFAULT_CATEGORY_IMAGE,
      count: cat._count.products,
    }));
  } catch (error) {
    console.error("Failed to fetch categories from MySQL via Prisma:", error);
    return [];
  }
}

export async function getStorefrontProductByIdOrSlug(
  idOrSlug: string
): Promise<StorefrontProduct | null> {
  try {
    const product = await prisma.product.findFirst({
      where: {
        status: "ACTIVE",
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: productInclude,
    });

    if (!product) {
      return null;
    }

    return mapProduct(product);
  } catch (error) {
    console.error(`Failed to fetch product "${idOrSlug}" from MySQL via Prisma:`, error);
    return null;
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
