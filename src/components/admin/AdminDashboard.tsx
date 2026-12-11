"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Banknote,
  FolderPlus,
  ImagePlus,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  imagePublicId: string | null;
  _count?: { products: number };
};

type AdminVariant = {
  id: string;
  name: string;
  sku: string;
  price: number;
  salePrice: number | null;
  stock: number;
  lowStockThreshold?: number;
};

type AdminProductImage = {
  id?: string;
  url: string;
  publicId?: string | null;
  alt?: string | null;
  isMain?: boolean;
};

type AdminProduct = {
  id: string;
  name: string;
  malayalamName: string | null;
  slug: string;
  description: string;
  ingredients?: string | null;
  storageInstructions?: string | null;
  category: { id: string; name: string };
  variants: AdminVariant[];
  images: AdminProductImage[];
};

type AdminOrder = {
  id: string;
  customerEmail: string | null;
  status: string;
  finalAmount: number;
  createdAt: string;
  payment?: {
    provider: string;
    status: string;
  } | null;
  shippingAddress: {
    name: string;
    phone: string;
    email: string | null;
    street: string;
    city: string;
    state: string;
    pinCode: string;
  };
  items: {
    id: string;
    name: string;
    variantName: string;
    quantity: number;
    price: number;
  }[];
};

type VariantDraft = {
  id?: string;
  name: string;
  sku: string;
  price: string;
  stock: string;
};

type AdminTab = "overview" | "products" | "categories" | "orders";

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
];

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "DELIVERED":
      return "bg-green-50 text-green-700 border-green-200";
    case "CONFIRMED":
    case "PROCESSING":
    case "PACKED":
    case "SHIPPED":
    case "OUT_FOR_DELIVERY":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "CANCELLED":
    case "REFUNDED":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-amber-50 text-amber-800 border-amber-200";
  }
}

export default function AdminDashboard({
  cloudinaryReady,
}: {
  cloudinaryReady: boolean;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);

  // Search & filter state
  const [productSearch, setProductSearch] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState("ALL");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");

  // Category form state
  const [catName, setCatName] = useState("");
  const [catDescription, setCatDescription] = useState("");
  const [catImage, setCatImage] = useState<{ url: string; publicId: string } | null>(
    null
  );
  const [uploadingCatImg, setUploadingCatImg] = useState(false);
  const [savingCat, setSavingCat] = useState(false);

  // Product form state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState("");
  const [prodMalayalam, setProdMalayalam] = useState("");
  const [prodCategoryId, setProdCategoryId] = useState("");
  const [prodDescription, setProdDescription] = useState("");
  const [prodIngredients, setProdIngredients] = useState("");
  const [prodStorage, setProdStorage] = useState("");
  const [prodImages, setProdImages] = useState<
    { url: string; publicId: string }[]
  >([]);
  const [prodVariants, setProdVariants] = useState<VariantDraft[]>([
    { name: "250g", sku: "", price: "", stock: "50" },
  ]);
  const [uploadingProdImg, setUploadingProdImg] = useState(false);
  const [savingProd, setSavingProd] = useState(false);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const [catRes, prodRes, ordRes] = await Promise.all([
        fetch("/api/admin/categories"),
        fetch("/api/admin/products"),
        fetch("/api/admin/orders"),
      ]);

      const [catData, prodData, ordData] = await Promise.all([
        catRes.json(),
        prodRes.json(),
        ordRes.json(),
      ]);

      if (!catRes.ok || !prodRes.ok || !ordRes.ok) {
        throw new Error(
          catData.error ||
            prodData.error ||
            ordData.error ||
            "Could not connect to MySQL database. Verify DATABASE_URL and run `npm run db:push`."
        );
      }

      setCategories(catData.categories || []);
      setProducts(prodData.products || []);
      setOrders(ordData.orders || []);

      if (catData.categories?.length > 0) {
        setProdCategoryId((prev) => prev || catData.categories[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load admin data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  // Derived metrics
  const stats = useMemo(() => {
    const totalRevenue = orders
      .filter((o) => o.status !== "CANCELLED" && o.status !== "REFUNDED")
      .reduce((sum, o) => sum + Number(o.finalAmount || 0), 0);
    const pendingOrders = orders.filter((o) => o.status === "PENDING").length;
    const lowStockProducts = products.filter((p) =>
      p.variants.some((v) => v.stock <= (v.lowStockThreshold ?? 10))
    );
    return {
      totalRevenue,
      pendingOrders,
      lowStockProducts,
    };
  }, [orders, products]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat =
        productCategoryFilter === "ALL" ||
        p.category.id === productCategoryFilter;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.malayalamName && p.malayalamName.toLowerCase().includes(q)) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [products, productSearch, productCategoryFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus =
        orderStatusFilter === "ALL" || o.status === orderStatusFilter;
      const matchesSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.shippingAddress.name.toLowerCase().includes(q) ||
        o.shippingAddress.phone.toLowerCase().includes(q) ||
        (o.customerEmail && o.customerEmail.toLowerCase().includes(q));
      return matchesStatus && matchesSearch;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  async function uploadToCloudinary(
    file: File,
    folder: "products" | "categories"
  ): Promise<{ url: string; publicId: string }> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Cloudinary upload failed.");
    }

    return { url: data.url, publicId: data.publicId };
  }

  async function removeCloudinaryUpload(publicId: string) {
    await fetch("/api/upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicId }),
    }).catch(() => {});
  }

  async function handleCategoryImageChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCatImg(true);
    setError(null);
    try {
      const uploaded = await uploadToCloudinary(file, "categories");
      setCatImage(uploaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingCatImg(false);
      e.target.value = "";
    }
  }

  async function handleProductImagesChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingProdImg(true);
    setError(null);
    try {
      const uploads = await Promise.all(
        Array.from(files).map((file) => uploadToCloudinary(file, "products"))
      );
      setProdImages((prev) => [...prev, ...uploads]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingProdImg(false);
      e.target.value = "";
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    setSavingCat(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: catName,
          description: catDescription,
          image: catImage?.url || "",
          imagePublicId: catImage?.publicId || "",
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create category.");

      setCatName("");
      setCatDescription("");
      setCatImage(null);
      setNotice(`Category "${data.category.name}" saved to MySQL.`);
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save category.");
    } finally {
      setSavingCat(false);
    }
  }

  async function handleDeleteCategory(id: string, productCount = 0) {
    const confirmMsg =
      productCount > 0
        ? `Delete this category and all ${productCount} product(s) inside it? Existing order records will be preserved.`
        : "Delete this category?";
    if (!confirm(confirmMsg)) return;
    setError(null);
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not delete category.");
      return;
    }
    setNotice("Category deleted.");
    await loadAll(true);
  }

  function resetProductForm() {
    setEditingProductId(null);
    setProdName("");
    setProdMalayalam("");
    setProdCategoryId(categories[0]?.id || "");
    setProdDescription("");
    setProdIngredients("");
    setProdStorage("");
    setProdImages([]);
    setProdVariants([{ name: "250g", sku: "", price: "", stock: "50" }]);
  }

  function startEditProduct(product: AdminProduct) {
    setError(null);
    setNotice(null);
    setEditingProductId(product.id);
    setProdName(product.name);
    setProdMalayalam(product.malayalamName || "");
    setProdCategoryId(product.category.id);
    setProdDescription(product.description);
    setProdIngredients(product.ingredients || "");
    setProdStorage(product.storageInstructions || "");
    setProdImages(
      product.images.map((img) => ({
        url: img.url,
        publicId: img.publicId || "",
      }))
    );
    setProdVariants(
      product.variants.length > 0
        ? product.variants.map((v) => ({
            id: v.id,
            name: v.name,
            sku: v.sku,
            price: String(v.price),
            stock: String(v.stock),
          }))
        : [{ name: "250g", sku: "", price: "", stock: "50" }]
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSavingProd(true);
    setError(null);
    setNotice(null);

    const isEditing = Boolean(editingProductId);
    const endpoint = isEditing
      ? `/api/admin/products/${editingProductId}`
      : "/api/admin/products";

    try {
      const res = await fetch(endpoint, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: prodName,
          malayalamName: prodMalayalam,
          categoryId: prodCategoryId,
          description: prodDescription,
          ingredients: prodIngredients,
          storageInstructions: prodStorage,
          variants: prodVariants.map((v) => ({
            ...(v.id ? { id: v.id } : {}),
            name: v.name,
            sku: v.sku,
            price: Number(v.price),
            stock: Number(v.stock) || 0,
          })),
          images: prodImages.map((img, i) => ({
            url: img.url,
            publicId: img.publicId,
            alt: prodName,
            isMain: i === 0,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            (isEditing ? "Failed to update product." : "Failed to create product.")
        );
      }

      resetProductForm();
      setNotice(
        isEditing
          ? `Product "${data.product.name}" updated.`
          : `Product "${data.product.name}" saved to MySQL.`
      );
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save product.");
    } finally {
      setSavingProd(false);
    }
  }

  async function handleDeleteProduct(id: string) {
    if (!confirm("Delete this product and its Cloudinary images?")) return;
    setError(null);
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not delete product.");
      return;
    }
    if (editingProductId === id) {
      resetProductForm();
    }
    setNotice("Product deleted.");
    await loadAll(true);
  }

  async function handleOrderStatusChange(orderId: string, status: string) {
    setError(null);
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to update order status.");
      return;
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    setNotice(`Order #${orderId.slice(-8)} updated to ${status}.`);
  }

  const navItems: {
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "products",
      label: "Products",
      icon: Package,
      badge: products.length,
    },
    {
      id: "categories",
      label: "Categories",
      icon: Tag,
      badge: categories.length,
    },
    {
      id: "orders",
      label: "Orders",
      icon: ShoppingBag,
      badge: stats.pendingOrders > 0 ? stats.pendingOrders : orders.length,
    },
  ];

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-68 bg-slate-900 text-white flex flex-col justify-between border-r border-slate-800 transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Brand */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center font-black text-lg shadow-lg shadow-orange-500/20">
                N
              </div>
              <div>
                <h1 className="font-black text-base leading-tight">
                  Nila Admin
                </h1>
                <p className="text-[11px] text-slate-400">
                  MySQL &amp; Cloudinary
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="space-y-1.5" aria-label="Admin navigation">
            <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
              Management
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-orange-500 text-white shadow-md shadow-orange-500/20"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === "number" && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-slate-800/70 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Cloudinary</span>
              <span
                className={`font-bold ${
                  cloudinaryReady ? "text-green-400" : "text-amber-400"
                }`}
              >
                {cloudinaryReady ? "Ready" : "Missing Keys"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Database</span>
              <span className="font-bold text-green-400">TiDB MySQL</span>
            </div>
          </div>

          <Link
            href="/"
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-white transition-colors"
          >
            <Store className="w-4 h-4" />
            <span>View Storefront</span>
          </Link>

          <button
            type="button"
            onClick={async () => {
              await fetch("/api/admin/auth/logout", { method: "POST" });
              router.refresh();
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-sm font-semibold text-red-300 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-xl"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="font-black text-lg md:text-xl text-slate-900 capitalize leading-none">
                {activeTab}
              </h2>
              <p className="text-xs text-slate-500 hidden sm:block mt-0.5">
                {activeTab === "overview" &&
                  "Store performance, recent orders, and quick shortcuts"}
                {activeTab === "products" &&
                  "Create, search, and manage products & Cloudinary images"}
                {activeTab === "categories" &&
                  "Organize catalog categories and cover imagery"}
                {activeTab === "orders" &&
                  "Track WhatsApp QR customer orders"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => loadAll(true)}
              disabled={refreshing || loading}
              className="rounded-full text-xs font-bold h-9 px-4 gap-1.5"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              type="button"
              onClick={() => selectTab("products")}
              className="bg-slate-900 hover:bg-orange-500 text-white rounded-full text-xs font-bold h-9 px-4 gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </Button>
          </div>
        </header>

        <main className="p-4 md:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Status Banners */}
          {!cloudinaryReady && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
              <strong>Cloudinary not configured:</strong> Add{" "}
              <code className="font-mono">CLOUDINARY_CLOUD_NAME</code>,{" "}
              <code className="font-mono">CLOUDINARY_API_KEY</code>, and{" "}
              <code className="font-mono">CLOUDINARY_API_SECRET</code> to{" "}
              <code className="font-mono">.env</code> to enable image uploads.
            </div>
          )}

          {error && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center justify-between gap-4">
              <span>{error}</span>
              <button onClick={() => setError(null)} type="button">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {notice && (
            <div className="p-4 rounded-2xl bg-green-50 border border-green-200 text-green-800 text-sm flex items-center justify-between gap-4">
              <span>{notice}</span>
              <button onClick={() => setNotice(null)} type="button">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-3xl p-16 text-center border border-slate-100 flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
              <p className="text-slate-500 font-medium">
                Loading store data from MySQL...
              </p>
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === "overview" && (
                <div className="space-y-8">
                  {/* KPI Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Total Revenue
                      </p>
                      <p className="text-3xl font-black text-slate-900 mt-2">
                        ₹{stats.totalRevenue.toLocaleString("en-IN")}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Excludes cancelled &amp; refunded
                      </p>
                    </div>

                    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Orders
                      </p>
                      <p className="text-3xl font-black text-slate-900 mt-2">
                        {orders.length}
                      </p>
                      <p className="text-xs text-amber-600 font-semibold mt-1">
                        {stats.pendingOrders} pending action
                      </p>
                    </div>

                    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Active Products
                      </p>
                      <p className="text-3xl font-black text-slate-900 mt-2">
                        {products.length}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Across {categories.length} categories
                      </p>
                    </div>

                    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Low Stock Alerts
                      </p>
                      <p className="text-3xl font-black text-slate-900 mt-2">
                        {stats.lowStockProducts.length}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Variants at or below threshold
                      </p>
                    </div>
                  </div>

                  {/* Two-column Overview Details */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Recent Orders */}
                    <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-lg text-slate-900">
                          Recent Orders
                        </h3>
                        <button
                          type="button"
                          onClick={() => selectTab("orders")}
                          className="text-xs font-bold text-orange-600 hover:underline"
                        >
                          Manage All
                        </button>
                      </div>

                      {orders.length === 0 ? (
                        <p className="text-sm text-slate-500 py-8 text-center">
                          No orders placed yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {orders.slice(0, 5).map((order) => (
                            <div
                              key={order.id}
                              className="py-3.5 flex items-center justify-between gap-4"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-sm text-slate-900 truncate">
                                  {order.shippingAddress.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                  #{order.id.slice(-8)} •{" "}
                                  {order.items.length} item(s) •{" "}
                                  {order.payment?.provider || "WHATSAPP_QR"}
                                </p>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <span className="font-bold text-sm text-slate-900">
                                  ₹{order.finalAmount}
                                </span>
                                <span
                                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${getStatusBadgeClass(
                                    order.status
                                  )}`}
                                >
                                  {order.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Quick Actions & Stock Health */}
                    <div className="lg:col-span-5 space-y-6">
                      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-3">
                        <h3 className="font-bold text-lg text-slate-900">
                          Quick Actions
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => selectTab("products")}
                            className="p-4 rounded-2xl bg-orange-50 hover:bg-orange-100 text-left transition-colors"
                          >
                            <Package className="w-5 h-5 text-orange-600 mb-2" />
                            <p className="font-bold text-sm text-slate-900">
                              Add Product
                            </p>
                            <p className="text-xs text-slate-600">
                              Upload images &amp; variants
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => selectTab("categories")}
                            className="p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 text-left transition-colors"
                          >
                            <Tag className="w-5 h-5 text-slate-700 mb-2" />
                            <p className="font-bold text-sm text-slate-900">
                              Add Category
                            </p>
                            <p className="text-xs text-slate-600">
                              Organize storefront
                            </p>
                          </button>
                        </div>
                      </div>

                      {stats.lowStockProducts.length > 0 && (
                        <div className="bg-amber-50 rounded-3xl p-6 border border-amber-200 space-y-2">
                          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                            <AlertTriangle className="w-4 h-4" />
                            <span>Low Stock Products</span>
                          </div>
                          <ul className="text-xs text-amber-800 space-y-1">
                            {stats.lowStockProducts.slice(0, 5).map((p) => (
                              <li key={p.id}>
                                • <strong>{p.name}</strong>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* PRODUCTS TAB */}
              {activeTab === "products" && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                  {/* Create / Edit Product Form */}
                  <form
                    onSubmit={handleSaveProduct}
                    className="xl:col-span-5 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4 h-fit"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl font-black flex items-center gap-2">
                        {editingProductId ? (
                          <Pencil className="w-5 h-5 text-orange-500" />
                        ) : (
                          <Plus className="w-5 h-5 text-orange-500" />
                        )}
                        {editingProductId ? "Edit Product" : "Add New Product"}
                      </h3>
                      {editingProductId && (
                        <button
                          type="button"
                          onClick={resetProductForm}
                          className="text-xs font-bold text-slate-500 hover:text-slate-900 px-2.5 py-1 rounded-lg hover:bg-slate-100 transition-colors"
                        >
                          Cancel
                        </button>
                      )}
                    </div>

                    {categories.length === 0 && (
                      <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl">
                        Create at least one category in the Categories tab
                        first.
                      </p>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                        Product Name *
                      </label>
                      <input
                        required
                        value={prodName}
                        onChange={(e) => setProdName(e.target.value)}
                        placeholder="e.g. Kashmiri Chilli Powder"
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                          Malayalam Name
                        </label>
                        <input
                          value={prodMalayalam}
                          onChange={(e) => setProdMalayalam(e.target.value)}
                          placeholder="മുളകുപൊടി"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                          Category *
                        </label>
                        <select
                          required
                          value={prodCategoryId}
                          onChange={(e) => setProdCategoryId(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500"
                        >
                          <option value="">Select category</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                        Description *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={prodDescription}
                        onChange={(e) => setProdDescription(e.target.value)}
                        placeholder="Product description..."
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                          Ingredients
                        </label>
                        <input
                          value={prodIngredients}
                          onChange={(e) => setProdIngredients(e.target.value)}
                          placeholder="100% Pure Red Chillies"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                          Storage
                        </label>
                        <input
                          value={prodStorage}
                          onChange={(e) => setProdStorage(e.target.value)}
                          placeholder="Keep cool & dry"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                    </div>

                    {/* Cloudinary Product Images */}
                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase mb-2">
                        Product Images (Cloudinary)
                      </label>
                      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-orange-400 rounded-2xl p-4 cursor-pointer bg-slate-50 transition-colors">
                        {uploadingProdImg ? (
                          <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
                        ) : (
                          <UploadCloud className="w-6 h-6 text-orange-500 mb-1" />
                        )}
                        <span className="text-xs font-semibold text-slate-600">
                          {uploadingProdImg
                            ? "Uploading to Cloudinary..."
                            : "Click to upload image(s) (max 5MB)"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={uploadingProdImg}
                          onChange={handleProductImagesChange}
                          className="hidden"
                        />
                      </label>

                      {prodImages.length > 0 && (
                        <div className="grid grid-cols-4 gap-2 mt-3">
                          {prodImages.map((img, idx) => (
                            <div
                              key={img.publicId || idx}
                              className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 group"
                            >
                              <img
                                src={img.url}
                                alt="Uploaded preview"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setProdImages((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  );
                                  if (!editingProductId && img.publicId) {
                                    removeCloudinaryUpload(img.publicId);
                                  }
                                }}
                                className="absolute top-1 right-1 bg-slate-900/80 text-white rounded-full p-1"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Variants */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-bold text-slate-600 uppercase">
                          Pack Variants *
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setProdVariants((prev) => [
                              ...prev,
                              { name: "", sku: "", price: "", stock: "50" },
                            ])
                          }
                          className="text-xs font-bold text-orange-600 hover:underline"
                        >
                          + Add Size
                        </button>
                      </div>

                      <div className="space-y-2">
                        {prodVariants.map((variant, idx) => (
                          <div
                            key={idx}
                            className="grid grid-cols-12 gap-2 items-center"
                          >
                            <input
                              required
                              placeholder="Size (250g)"
                              value={variant.name}
                              onChange={(e) =>
                                setProdVariants((prev) =>
                                  prev.map((v, i) =>
                                    i === idx
                                      ? { ...v, name: e.target.value }
                                      : v
                                  )
                                )
                              }
                              className="col-span-3 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                            />
                            <input
                              required
                              placeholder="SKU"
                              value={variant.sku}
                              onChange={(e) =>
                                setProdVariants((prev) =>
                                  prev.map((v, i) =>
                                    i === idx
                                      ? { ...v, sku: e.target.value }
                                      : v
                                  )
                                )
                              }
                              className="col-span-4 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                            />
                            <input
                              required
                              type="number"
                              min="1"
                              placeholder="₹ Price"
                              value={variant.price}
                              onChange={(e) =>
                                setProdVariants((prev) =>
                                  prev.map((v, i) =>
                                    i === idx
                                      ? { ...v, price: e.target.value }
                                      : v
                                  )
                                )
                              }
                              className="col-span-2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                            />
                            <input
                              type="number"
                              min="0"
                              placeholder="Stock"
                              value={variant.stock}
                              onChange={(e) =>
                                setProdVariants((prev) =>
                                  prev.map((v, i) =>
                                    i === idx
                                      ? { ...v, stock: e.target.value }
                                      : v
                                  )
                                )
                              }
                              className="col-span-2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                            />
                            {prodVariants.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setProdVariants((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  )
                                }
                                className="col-span-1 text-red-500 flex justify-center"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {editingProductId && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={resetProductForm}
                          className="rounded-xl font-bold py-3 h-auto"
                        >
                          Cancel
                        </Button>
                      )}
                      <Button
                        type="submit"
                        disabled={savingProd || categories.length === 0}
                        className="flex-1 bg-slate-900 hover:bg-orange-500 text-white rounded-xl font-bold py-3 h-auto transition-colors"
                      >
                        {savingProd
                          ? "Saving to MySQL..."
                          : editingProductId
                            ? "Update Product"
                            : "Save Product"}
                      </Button>
                    </div>
                  </form>

                  {/* Product List */}
                  <div className="xl:col-span-7 space-y-4">
                    {/* Search & Category Filter */}
                    <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-sm flex flex-col sm:flex-row gap-3">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          placeholder="Search by product name or SKU..."
                          className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500"
                        />
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      </div>
                      <select
                        value={productCategoryFilter}
                        onChange={(e) =>
                          setProductCategoryFilter(e.target.value)
                        }
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-orange-500"
                      >
                        <option value="ALL">All Categories</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {filteredProducts.length === 0 ? (
                      <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 text-slate-500">
                        No products match your filter.
                      </div>
                    ) : (
                      filteredProducts.map((product) => (
                        <div
                          key={product.id}
                          className={`bg-white rounded-2xl p-4 border shadow-sm flex items-center gap-4 ${
                            editingProductId === product.id
                              ? "border-orange-400 ring-2 ring-orange-100"
                              : "border-slate-100"
                          }`}
                        >
                          <div className="w-16 h-16 rounded-xl bg-orange-50 overflow-hidden flex-shrink-0 flex items-center justify-center border border-orange-100">
                            {product.images[0]?.url ? (
                              <img
                                src={product.images[0].url}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImagePlus className="w-6 h-6 text-orange-300" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-slate-900 truncate">
                                {product.name}
                              </h3>
                              <span className="text-[11px] font-bold bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full">
                                {product.category.name}
                              </span>
                            </div>
                            {product.malayalamName && (
                              <p className="text-xs text-orange-500 font-medium">
                                {product.malayalamName}
                              </p>
                            )}
                            <p className="text-xs text-slate-500 mt-1">
                              {product.variants
                                .map(
                                  (v) =>
                                    `${v.name}: ₹${v.price} (${v.stock} in stock)`
                                )
                                .join(" • ")}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditProduct(product)}
                              className="p-2 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-colors"
                              title="Edit product"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(product.id)}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                              title="Delete product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* CATEGORIES TAB */}
              {activeTab === "categories" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <form
                    onSubmit={handleCreateCategory}
                    className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4 h-fit"
                  >
                    <h3 className="text-xl font-black flex items-center gap-2">
                      <FolderPlus className="w-5 h-5 text-orange-500" />
                      Add Category
                    </h3>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                        Category Name *
                      </label>
                      <input
                        required
                        value={catName}
                        onChange={(e) => setCatName(e.target.value)}
                        placeholder="e.g. Cold-Pressed Oils"
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        value={catDescription}
                        onChange={(e) => setCatDescription(e.target.value)}
                        placeholder="Short category tagline..."
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase mb-2">
                        Cover Image (Cloudinary)
                      </label>
                      {catImage ? (
                        <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate-200">
                          <img
                            src={catImage.url}
                            alt="Category preview"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              removeCloudinaryUpload(catImage.publicId);
                              setCatImage(null);
                            }}
                            className="absolute top-2 right-2 bg-slate-900/80 text-white rounded-full p-1.5"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-orange-400 rounded-2xl p-5 cursor-pointer bg-slate-50 transition-colors">
                          {uploadingCatImg ? (
                            <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
                          ) : (
                            <UploadCloud className="w-6 h-6 text-orange-500 mb-1" />
                          )}
                          <span className="text-xs font-semibold text-slate-600">
                            {uploadingCatImg
                              ? "Uploading to Cloudinary..."
                              : "Upload category image"}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingCatImg}
                            onChange={handleCategoryImageChange}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>

                    <Button
                      type="submit"
                      disabled={savingCat}
                      className="w-full bg-slate-900 hover:bg-orange-500 text-white rounded-xl font-bold py-3 h-auto transition-colors"
                    >
                      {savingCat ? "Saving..." : "Save Category"}
                    </Button>
                  </form>

                  <div className="lg:col-span-7 space-y-4">
                    {categories.length === 0 ? (
                      <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 text-slate-500">
                        No categories found in MySQL.
                      </div>
                    ) : (
                      categories.map((cat) => (
                        <div
                          key={cat.id}
                          className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center gap-4"
                        >
                          <div className="w-16 h-16 rounded-xl bg-orange-50 overflow-hidden flex-shrink-0 flex items-center justify-center">
                            {cat.image ? (
                              <img
                                src={cat.image}
                                alt={cat.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Tag className="w-6 h-6 text-orange-300" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-slate-900">
                              {cat.name}
                            </h3>
                            <p className="text-xs text-slate-500 truncate">
                              /{cat.slug} • {cat._count?.products ?? 0} products
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteCategory(
                                cat.id,
                                cat._count?.products ?? 0
                              )
                            }
                            className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                            title="Delete category"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* ORDERS TAB */}
              {activeTab === "orders" && (
                <div className="space-y-4">
                  {/* Order Search & Status Filter */}
                  <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-sm flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search by Order ID, customer name, phone, or email..."
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500"
                      />
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    </div>
                    <select
                      value={orderStatusFilter}
                      onChange={(e) => setOrderStatusFilter(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="ALL">All Statuses</option>
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 text-slate-500">
                      No orders match your filter.
                    </div>
                  ) : (
                    filteredOrders.map((order) => (
                      <div
                        key={order.id}
                        className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-xs font-mono text-slate-400">
                                ORDER #{order.id}
                              </p>
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                {order.payment?.provider === "WHATSAPP_QR" ? (
                                  <QrCode className="w-3 h-3 text-orange-600" />
                                ) : (
                                  <Banknote className="w-3 h-3 text-slate-600" />
                                )}
                                {order.payment?.provider || "WHATSAPP_QR"}
                              </span>
                            </div>
                            <h3 className="font-bold text-lg text-slate-900">
                              {order.shippingAddress.name} • ₹
                              {order.finalAmount}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {order.shippingAddress.phone}
                              {order.customerEmail
                                ? ` • ${order.customerEmail}`
                                : ""}
                              {" • "}
                              {order.shippingAddress.street},{" "}
                              {order.shippingAddress.city},{" "}
                              {order.shippingAddress.state}{" "}
                              {order.shippingAddress.pinCode}
                            </p>
                          </div>

                          <select
                            value={order.status}
                            onChange={(e) =>
                              handleOrderStatusChange(order.id, e.target.value)
                            }
                            className={`px-3 py-2 rounded-xl border text-xs font-bold outline-none focus:ring-2 focus:ring-orange-500 ${getStatusBadgeClass(
                              order.status
                            )}`}
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          {order.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex justify-between text-sm text-slate-700"
                            >
                              <span>
                                {item.name} ({item.variantName}) ×{" "}
                                {item.quantity}
                              </span>
                              <span className="font-semibold">
                                ₹{item.price * item.quantity}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
