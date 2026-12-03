import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteCloudinaryImage } from "@/lib/cloudinary";
import { requireAdminApi } from "@/lib/admin-auth";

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
