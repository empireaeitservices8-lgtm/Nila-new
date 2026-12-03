"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/context/CartContext";

type AddToCartProduct = {
  id: string;
  productId?: string;
  variantId?: string;
  defaultVariantId?: string;
  name: string;
  price: number;
  image?: string;
  sizes?: string;
};

export default function AddToCartButton({
  product,
  label = "Add",
  className,
}: {
  product: AddToCartProduct;
  label?: string;
  className?: string;
}) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const variantId = product.variantId || product.defaultVariantId || product.id;
    const productId = product.productId || product.id;

    addToCart({
      id: variantId,
      productId,
      variantId,
      name: product.name,
      price: product.price,
      quantity: 1,
      image: product.image || "",
      size: product.sizes,
    });

    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <Button
      type="button"
      onClick={handleAdd}
      className={
        className ||
        "bg-slate-900 hover:bg-orange-500 text-white rounded-full font-bold px-5 transition-colors"
      }
    >
      {added ? "Added!" : label}
    </Button>
  );
}
