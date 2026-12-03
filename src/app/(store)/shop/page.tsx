import Link from "next/link";
import { ChevronRight, Filter, Search, X } from "lucide-react";
import AddToCartButton from "@/components/shop/AddToCartButton";
import ShopSortSelect from "@/components/shop/ShopSortSelect";
import { Button } from "@/components/ui/button";
import {
  getStorefrontCategories,
  getStorefrontProducts,
  type StorefrontSort,
} from "@/lib/catalog";

export const dynamic = "force-dynamic";

const VALID_SORTS = new Set<StorefrontSort>([
  "newest",
  "price-asc",
  "price-desc",
  "name-asc",
]);

function buildShopHref(params: {
  category?: string;
  q?: string;
  sort?: string;
}) {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  if (params.sort && params.sort !== "newest") sp.set("sort", params.sort);
  const qs = sp.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const categoryFilter =
    typeof resolvedParams.category === "string"
      ? resolvedParams.category
      : undefined;
  const searchQuery =
    typeof resolvedParams.q === "string" ? resolvedParams.q.trim() : undefined;
  const rawSort =
    typeof resolvedParams.sort === "string" ? resolvedParams.sort : "newest";
  const sort: StorefrontSort = VALID_SORTS.has(rawSort as StorefrontSort)
    ? (rawSort as StorefrontSort)
    : "newest";

  const [displayProducts, categories] = await Promise.all([
    getStorefrontProducts({
      category: categoryFilter,
      search: searchQuery,
      sort,
    }),
    getStorefrontCategories(),
  ]);

  const activeCategory = categories.find(
    (c) => c.slug === categoryFilter || c.name === categoryFilter
  );
  const totalProductCount = categories.reduce((sum, c) => sum + c.count, 0);
  const hasFilters = Boolean(categoryFilter || searchQuery || sort !== "newest");

  return (
    <div className="flex flex-col w-full min-h-screen bg-[#faf8f5]">
      {/* Page Header */}
      <div className="w-full bg-slate-900 py-14 md:py-16 px-4 md:px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-orange-600/25 via-slate-900 to-slate-900" />
        <div className="container mx-auto max-w-7xl relative z-10">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center text-xs md:text-sm text-slate-400 mb-4 font-medium"
          >
            <Link href="/" className="hover:text-orange-400 transition-colors">
              Home
            </Link>
            <ChevronRight className="w-4 h-4 mx-1.5" />
            <Link
              href="/shop"
              className={`transition-colors ${
                activeCategory ? "hover:text-orange-400" : "text-white"
              }`}
            >
              Shop
            </Link>
            {activeCategory && (
              <>
                <ChevronRight className="w-4 h-4 mx-1.5" />
                <span className="text-white">{activeCategory.name}</span>
              </>
            )}
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-5xl font-black text-white mb-3 tracking-tight">
                {activeCategory ? activeCategory.name : "Our Complete Catalog"}
              </h1>
              <p className="text-slate-300 text-base md:text-lg max-w-2xl">
                {activeCategory?.description ||
                  "Browse our selection of 100% pure, authentic Kerala spices, masalas, and traditional homemade pickles."}
              </p>
            </div>
            <div className="text-sm text-slate-300 font-medium shrink-0">
              <span className="text-white font-bold">{displayProducts.length}</span>{" "}
              {displayProducts.length === 1 ? "item" : "items"} available
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-7xl px-4 md:px-6 py-10 flex flex-col md:flex-row gap-8">
        {/* Mobile Category Pills */}
        <div className="md:hidden -mx-4 px-4 overflow-x-auto pb-2">
          <div className="flex items-center gap-2 w-max">
            <Link
              href={buildShopHref({ q: searchQuery, sort })}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                !categoryFilter
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-700 border border-slate-200"
              }`}
            >
              All ({totalProductCount || displayProducts.length})
            </Link>
            {categories.map((cat) => {
              const isActive =
                categoryFilter === cat.slug || categoryFilter === cat.name;
              return (
                <Link
                  key={cat.id}
                  href={buildShopHref({
                    category: cat.slug,
                    q: searchQuery,
                    sort,
                  })}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-orange-500 text-white"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  {cat.name} ({cat.count})
                </Link>
              );
            })}
          </div>
        </div>

        {/* Desktop Sidebar Filters */}
        <aside className="hidden md:block w-64 flex-shrink-0">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 sticky top-28 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
                <Filter className="w-5 h-5 text-orange-500" />
                <span>Categories</span>
              </div>
              {hasFilters && (
                <Link
                  href="/shop"
                  className="text-xs font-semibold text-orange-600 hover:underline"
                >
                  Reset
                </Link>
              )}
            </div>

            <ul className="space-y-2">
              <li>
                <Link
                  href={buildShopHref({ q: searchQuery, sort })}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
                    !categoryFilter
                      ? "bg-orange-50 text-orange-600 font-bold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium"
                  }`}
                >
                  <span>All Products</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      !categoryFilter
                        ? "bg-orange-100 text-orange-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {totalProductCount || displayProducts.length}
                  </span>
                </Link>
              </li>
              {categories.map((cat) => {
                const isActive =
                  categoryFilter === cat.slug || categoryFilter === cat.name;
                return (
                  <li key={cat.id}>
                    <Link
                      href={buildShopHref({
                        category: cat.slug,
                        q: searchQuery,
                        sort,
                      })}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
                        isActive
                          ? "bg-orange-50 text-orange-600 font-bold"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium"
                      }`}
                    >
                      <span className="truncate pr-2">{cat.name}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                          isActive
                            ? "bg-orange-100 text-orange-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {cat.count}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* Product Grid Column */}
        <div className="flex-1 min-w-0">
          {/* Top Toolbar */}
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-6 space-y-3">
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
              <form action="/shop" method="GET" className="relative flex-1 sm:max-w-xs">
                {categoryFilter && (
                  <input type="hidden" name="category" value={categoryFilter} />
                )}
                {sort !== "newest" && (
                  <input type="hidden" name="sort" value={sort} />
                )}
                <input
                  type="text"
                  name="q"
                  defaultValue={searchQuery || ""}
                  placeholder="Search spices, pickles..."
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-full text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </form>

              <div className="flex items-center justify-between sm:justify-end gap-3">
                <span className="text-xs md:text-sm text-slate-500 font-medium">
                  Showing{" "}
                  <strong className="text-slate-900">
                    {displayProducts.length}
                  </strong>{" "}
                  {displayProducts.length === 1 ? "result" : "results"}
                </span>
                <ShopSortSelect value={sort} />
              </div>
            </div>

            {/* Active Filter Chips */}
            {(activeCategory || searchQuery) && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Active:
                </span>
                {activeCategory && (
                  <Link
                    href={buildShopHref({ q: searchQuery, sort })}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-bold hover:bg-orange-100 transition-colors"
                  >
                    <span>Category: {activeCategory.name}</span>
                    <X className="w-3.5 h-3.5" />
                  </Link>
                )}
                {searchQuery && (
                  <Link
                    href={buildShopHref({ category: categoryFilter, sort })}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition-colors"
                  >
                    <span>Search: &ldquo;{searchQuery}&rdquo;</span>
                    <X className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Grid */}
          {displayProducts.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-100">
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-orange-50 flex items-center justify-center text-orange-500">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">
                No products found
              </h3>
              <p className="text-slate-500 mb-6 max-w-md mx-auto">
                We couldn&apos;t find any products matching your current filters.
              </p>
              <Link href="/shop">
                <Button className="bg-slate-900 hover:bg-orange-500 text-white rounded-full px-6 font-bold">
                  View All Products
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayProducts.map((product) => (
                <Link
                  href={`/product/${product.slug}`}
                  key={product.id}
                  className="block group"
                >
                  <div className="bg-white rounded-3xl p-5 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 border border-slate-100 flex flex-col h-full">
                    <div className="w-full aspect-square bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl mb-5 relative overflow-hidden flex items-center justify-center border border-orange-100 group-hover:border-orange-300 transition-colors">
                      {product.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-sm text-orange-500 font-black text-2xl uppercase">
                          {product.name.charAt(0)}
                        </div>
                      )}

                      {/* Category Badge */}
                      <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm px-3 py-1 rounded-full text-[10px] font-bold text-slate-700 uppercase tracking-wider shadow-sm">
                        {product.category}
                      </div>

                      {!product.inStock && (
                        <div className="absolute top-3 right-3 bg-slate-900/90 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                          Out of Stock
                        </div>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 leading-tight mb-1 group-hover:text-orange-600 transition-colors line-clamp-1">
                      {product.name}
                    </h3>
                    {product.malayalam && (
                      <p className="text-orange-500 font-medium text-sm mb-2 line-clamp-1">
                        {product.malayalam}
                      </p>
                    )}
                    {product.shortDescription && (
                      <p className="text-slate-500 text-xs leading-relaxed mb-4 line-clamp-2 flex-grow">
                        {product.shortDescription}
                      </p>
                    )}

                    <div className="flex items-end justify-between mt-auto pt-4 border-t border-slate-100 gap-2">
                      <div className="flex flex-col">
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                          {product.sizes}
                        </span>
                        <span className="text-xl font-black text-slate-900">
                          ₹{product.price}
                          {product.variants.length > 1 && (
                            <span className="text-xs text-slate-400 font-normal ml-1">
                              onwards
                            </span>
                          )}
                        </span>
                      </div>
                      <AddToCartButton product={product} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
