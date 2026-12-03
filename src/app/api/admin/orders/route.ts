import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";

export async function GET() {
  const authError = await requireAdminApi();
  if (authError) return authError;

  try {
    const orders = await prisma.order.findMany({
      include: {
        shippingAddress: true,
        items: true,
        payment: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Failed to fetch orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders from MySQL." },
      { status: 500 }
    );
  }
}
