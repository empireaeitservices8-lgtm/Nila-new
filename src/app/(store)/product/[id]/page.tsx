import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { getStorefrontProductByIdOrSlug } from "@/lib/catalog";
import ProductDetailActions from "@/components/shop/ProductDetailActions";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const product = await getStorefrontProductByIdOrSlug(resolvedParams.id);

  if (!product) {
    notFound();
  }

  return (
    <div className="flex flex-col w-full min-h-screen bg-[#faf8f5]">
      <div className="container mx-auto px-4 md:px-6 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center text-sm text-slate-500 mb-8 font-medium flex-wrap">
          <Link href="/" className="hover:text-orange-500 transition-colors">
            Home
          </Link>
          <ChevronRight className="w-4 h-4 mx-2" />
          <Link href="/shop" className="hover:text-orange-500 transition-colors">
            Shop
          </Link>
          <ChevronRight className="w-4 h-4 mx-2" />
          <Link
            href={`/shop?category=${encodeURIComponent(product.categorySlug)}`}
            className="hover:text-orange-500 transition-colors"
          >
            {product.category}
          </Link>
          <ChevronRight className="w-4 h-4 mx-2" />
          <span className="text-slate-900 line-clamp-1">{product.name}</span>
        </div>

        <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 p-6 md:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
            {/* Image Gallery */}
            <div className="space-y-4">
              <div className="w-full aspect-square bg-gradient-to-br from-orange-50 to-orange-100 rounded-3xl relative overflow-hidden flex items-center justify-center border border-orange-100">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-full bg-white flex items-center justify-center shadow-md text-orange-500 font-black text-6xl uppercase">
                    {product.name.charAt(0)}
                  </div>
                )}

                <div className="absolute top-6 left-6 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full text-xs font-bold text-slate-700 uppercase tracking-wider shadow-sm">
                  {product.category}
                </div>
              </div>

              {product.images.length > 1 && (
                <div className="grid grid-cols-4 gap-3">
                  {product.images.map((img) => (
                    <div
                      key={img.id}
                      className="aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-orange-50"
                    >
                      <img
                        src={img.url}
                        alt={img.alt || product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Product Details */}
            <div className="flex flex-col justify-center">
              <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-2 leading-tight">
                {product.name}
              </h1>

              {product.malayalam && (
                <p className="text-orange-500 font-bold text-xl mb-6">
                  {product.malayalam}
                </p>
              )}

              <ProductDetailActions
                productId={product.id}
                productName={product.name}
                productImage={product.image}
                fallbackSku={product.sku}
                fallbackPrice={product.price}
                fallbackSize={product.sizes}
                variants={product.variants}
              />

              <div className="w-full h-[1px] bg-slate-100 my-8"></div>

              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    Product Description
                  </h3>
                  <p className="text-slate-600 leading-relaxed text-base">
                    {product.description ||
                      "Made with 100% natural and authentic ingredients sourced from local farms."}
                  </p>
                </div>

                {product.ingredients && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-1">
                      Ingredients
                    </h4>
                    <p className="text-slate-600 text-sm">
                      {product.ingredients}
                    </p>
                  </div>
                )}

                {product.storageInstructions && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-1">
                      Storage Instructions
                    </h4>
                    <p className="text-slate-600 text-sm">
                      {product.storageInstructions}
                    </p>
                  </div>
                )}
              </div>

              {/* Trust Badges */}
              <div className="grid grid-cols-3 gap-4 mt-10 pt-8 border-t border-slate-100">
                <div className="text-center">
                  <div className="w-12 h-12 mx-auto bg-orange-50 rounded-full flex items-center justify-center mb-2">
                    <span className="text-orange-500 font-bold">100%</span>
                  </div>
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                    Natural
                  </span>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 mx-auto bg-orange-50 rounded-full flex items-center justify-center mb-2">
                    <span className="text-orange-500 font-bold">0%</span>
                  </div>
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                    Preservatives
                  </span>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 mx-auto bg-orange-50 rounded-full flex items-center justify-center mb-2">
                    <span className="text-orange-500 font-bold text-xl">₹</span>
                  </div>
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                    Secure Pay
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Back Link */}
        <div className="mt-8">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Catalog
          </Link>
        </div>
      </div>
    </div>
  );
}
