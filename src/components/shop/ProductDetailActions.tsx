"use client";

import { useState } from "react";
import { CheckCircle2, ShoppingBag } from "lucide-react";
import AddToCartButton from "@/components/shop/AddToCartButton";
import type { StorefrontVariant } from "@/lib/catalog";

type ProductDetailActionsProps = {
  productId: string;
  productName: string;
  productImage: string;
  fallbackSku: string;
  fallbackPrice: number;
  fallbackSize: string;
  variants: StorefrontVariant[];
};

export default function ProductDetailActions({
  productId,
  productName,
  productImage,
  fallbackSku,
  fallbackPrice,
  fallbackSize,
  variants,
}: ProductDetailActionsProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    variants[0]?.id || productId
  );

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) || variants[0];

  const displayPrice = activeVariant
    ? activeVariant.salePrice ?? activeVariant.price
    : fallbackPrice;
  const originalPrice =
    activeVariant && activeVariant.salePrice ? activeVariant.price : null;
  const displaySku = activeVariant?.sku || fallbackSku;
  const displaySize = activeVariant?.name || fallbackSize;
  const inStock = activeVariant ? activeVariant.stock > 0 : true;

  return (
    <div>
      <div className="flex items-center gap-4 mb-6 flex-wrap">
        <div
          className={`flex items-center gap-2 text-sm font-semibold px-3 py-1.5 rounded-full ${
            inStock
              ? "text-green-700 bg-green-50"
              : "text-red-700 bg-red-50"
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {inStock ? "In Stock" : "Out of Stock"}
        </div>
        <div className="text-sm font-bold text-slate-500 uppercase tracking-wider">
          SKU: {displaySku}
        </div>
      </div>

      <div className="flex items-baseline gap-3 mb-6">
        <span className="text-5xl font-black text-slate-900">₹{displayPrice}</span>
        {originalPrice && (
          <span className="text-xl text-slate-400 line-through font-medium">
            ₹{originalPrice}
          </span>
        )}
        <span className="text-slate-500 font-medium tracking-wide">
          / {displaySize}
        </span>
      </div>

      {variants.length > 0 && (
        <div className="mb-8">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
            Select Pack Size
          </p>
          <div className="flex flex-wrap gap-3">
            {variants.map((variant) => {
              const isSelected = variant.id === activeVariant?.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => setSelectedVariantId(variant.id)}
                  className={`px-4 py-2.5 rounded-2xl border text-sm font-bold transition-all ${
                    isSelected
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-white text-slate-700 border-slate-200 hover:border-orange-400"
                  }`}
                >
                  <span>{variant.name}</span>
                  <span className="ml-2 opacity-75">
                    ₹{variant.salePrice ?? variant.price}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-4">
        <AddToCartButton
          product={{
            id: activeVariant?.id || productId,
            productId,
            variantId: activeVariant?.id || productId,
            name: productName,
            price: displayPrice,
            image: productImage,
            sizes: displaySize,
          }}
          label="Add to Cart"
          className="bg-slate-900 hover:bg-orange-500 text-white rounded-full font-bold px-8 h-14 text-base flex items-center justify-center gap-2 transition-colors"
        />
        <div className="flex items-center gap-2 text-sm text-slate-500 font-medium px-2">
          <ShoppingBag className="w-4 h-4 text-orange-500" />
          <span>Cash on Delivery available</span>
        </div>
      </div>
    </div>
  );
}
