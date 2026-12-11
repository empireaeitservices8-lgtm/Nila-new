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

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        products: {
          include: { images: true },
        },
      },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }

    await prisma.category.delete({ where: { id } });

    const cloudinaryPublicIds = [
      category.imagePublicId,
      ...category.products.flatMap((p) => p.images.map((img) => img.publicId)),
    ].filter((pid): pid is string => Boolean(pid));

    if (cloudinaryPublicIds.length > 0) {
      await Promise.all(
        cloudinaryPublicIds.map((pid) =>
          deleteCloudinaryImage(pid).catch((err) =>
            console.error("Failed to cleanup Cloudinary image:", err)
          )
        )
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete category:", error);
    return NextResponse.json(
      { error: "Failed to delete category." },
      { status: 500 }
    );
  }
}
