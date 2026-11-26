import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { productsApi } from "@/api/index";
import { useCustomerStore } from "@/stores/useCustomer";
import { useCartStore } from "@/stores/useCartStore";
import {
  Search,
  ShoppingBag,
  Star,
  ChevronRight,
  ArrowLeft,
  Loader2,
  Sparkles,
  AlertCircle,
  Coffee,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

export default function CatalogPage() {
  const navigate = useNavigate();
  const customerName = useCustomerStore((s) => s.name);
  const totalCartQuantity = useCartStore((s) => s.getTotalQuantity());
  const cartTotal = useCartStore((s) => s.getTotal());

  // Data state
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter state
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedSubcategory, setSelectedSubcategory] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Redirect ke customer page jika nama kosong
  useEffect(() => {
    if (!customerName) {
      navigate("/customer");
    }
  }, [customerName, navigate]);

  // Load catalog data
  useEffect(() => {
    let isMounted = true;

    async function loadCatalog() {
      try {
        const [cats, subcats, prods] = await Promise.all([
          productsApi.getCategories(),
          productsApi.getSubCategories(),
          productsApi.getProducts(),
        ]);
        if (isMounted) {
          setCategories(cats || []);
          setSubcategories(subcats || []);
          setProducts(prods || []);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Gagal memuat katalog:", err);
          setLoading(false);
        }
      }
    }

    loadCatalog();

    return () => {
      isMounted = false;
    };
  }, []);

  // Filter subkategori berdasarkan kategori yang aktif
  const currentSubcategories = useMemo(() => {
    if (selectedCategory === "ALL") return [];
    return subcategories.filter((s) => s.category_id === selectedCategory);
  }, [selectedCategory, subcategories]);

  // Handle pilih kategori induk
  const handleSelectCategory = (catId) => {
    setSelectedCategory(catId);
    setSelectedSubcategory("ALL"); // Reset filter subkategori setiap ganti kategori
  };

  // Filter produk berdasarkan Kategori, Subkategori, dan Pencarian
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // Hanya tampilkan produk aktif
      if (p.is_active === false) return false;

      // Filter kategori
      if (selectedCategory !== "ALL" && p.category_id !== selectedCategory) {
        return false;
      }

      // Filter subkategori
      if (selectedSubcategory !== "ALL" && p.subcategory_id !== selectedSubcategory) {
        return false;
      }

      // Filter pencarian
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = p.name?.toLowerCase().includes(query);
        const matchDesc = p.short_description?.toLowerCase().includes(query);
        if (!matchName && !matchDesc) return false;
      }

      return true;
    });
  }, [products, selectedCategory, selectedSubcategory, searchQuery]);

  // Format Rupiah
  const formatRupiah = (num) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num || 0);
  };

  return (
    <main className="min-h-screen bg-[#FDFBF7] text-[#2B080B] flex flex-col pb-28">
      {/* ================= HEADER SECTION ================= */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#FCCD7F]/40 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          {/* Back button & Greeting */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/customer")}
              className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-[#2B080B] transition-colors"
              title="Ganti Nama Pelanggan"
            >
              <ArrowLeft className="size-5" />
            </button>
            <div>
              <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                <Sparkles className="size-3 text-amber-500 fill-amber-500" />
                Selamat Datang di Asooka
              </p>
              <h1 className="text-lg font-bold text-[#2B080B] truncate max-w-[180px] sm:max-w-xs">
                {customerName || "Pelanggan"}
              </h1>
            </div>
          </div>

          {/* Search bar & Cart shortcut */}
          <div className="flex items-center gap-2.5">
            <div className="relative w-36 sm:w-56">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Cari menu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-9 text-xs bg-amber-50/50 border-amber-200 focus-visible:ring-amber-500 rounded-xl"
              />
            </div>

            <button
              onClick={() => navigate("/cart")}
              className="relative p-2.5 rounded-xl bg-[#2B080B] text-white hover:bg-[#3C0A0D] transition-transform active:scale-95 shadow-sm"
              title="Lihat Keranjang"
            >
              <ShoppingBag className="size-5" />
              {totalCartQuantity > 0 && (
                <span className="absolute -top-1.5 -right-1.5 size-5 rounded-full bg-amber-500 text-[#2B080B] text-xs font-bold flex items-center justify-center shadow-md animate-bounce">
                  {totalCartQuantity}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ================= FILTER KATEGORI (LEVEL 1) ================= */}
        <div className="max-w-6xl mx-auto px-4 pt-2 pb-2.5 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 min-w-max">
            {/* Pill Semua Menu */}
            <button
              onClick={() => handleSelectCategory("ALL")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                selectedCategory === "ALL"
                  ? "bg-[#2B080B] text-white shadow-md shadow-[#2B080B]/20 scale-102"
                  : "bg-white border border-amber-200 text-[#2B080B] hover:bg-amber-50"
              }`}
            >
              Semua Menu
            </button>

            {/* Pills Kategori */}
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isSelected
                      ? "bg-[#2B080B] text-white shadow-md shadow-[#2B080B]/20 scale-102"
                      : "bg-white border border-amber-200 text-[#2B080B] hover:bg-amber-50"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* ================= FILTER SUBKATEGORI (LEVEL 2 - JIKA ADA) ================= */}
        {currentSubcategories.length > 0 && (
          <div className="bg-amber-50/70 border-t border-amber-100/80 px-4 py-2">
            <div className="max-w-6xl mx-auto flex items-center gap-2 overflow-x-auto no-scrollbar min-w-max">
              <span className="text-[11px] font-semibold text-amber-900/70 mr-1">
                Subkategori:
              </span>

              {/* Pill Semua Sub */}
              <button
                onClick={() => setSelectedSubcategory("ALL")}
                className={`px-3 py-1 rounded-lg text-[11px] font-medium transition-all ${
                  selectedSubcategory === "ALL"
                    ? "bg-amber-600 text-white font-semibold shadow-xs"
                    : "bg-white/80 border border-amber-200 text-amber-950 hover:bg-white"
                }`}
              >
                Semua
              </button>

              {/* Pills Subkategori */}
              {currentSubcategories.map((sub) => {
                const isSelected = selectedSubcategory === sub.id;
                return (
                  <button
                    key={sub.id}
                    onClick={() => setSelectedSubcategory(sub.id)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-medium transition-all ${
                      isSelected
                        ? "bg-amber-600 text-white font-semibold shadow-xs"
                        : "bg-white/80 border border-amber-200 text-amber-950 hover:bg-white"
                    }`}
                  >
                    {sub.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* ================= MAIN CONTENT (PRODUCT GRID) ================= */}
      <section className="max-w-6xl mx-auto px-4 pt-6 w-full flex-1">
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="size-9 animate-spin text-amber-600" />
            <p className="text-sm font-medium">Menyiapkan daftar menu lezat...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center justify-center gap-3">
            <div className="size-16 rounded-2xl bg-amber-100/70 flex items-center justify-center text-amber-800">
              <AlertCircle className="size-8" />
            </div>
            <h3 className="font-bold text-lg text-[#2B080B]">Tidak Ada Menu Ditemukan</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              Coba pilih kategori lain atau gunakan kata kunci pencarian yang berbeda.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
            {filteredProducts.map((prod) => {
              const isAvailable = prod.is_available !== false;

              return (
                <div
                  key={prod.id}
                  onClick={() => isAvailable && navigate(`/products/${prod.id}`)}
                  className={`group relative bg-white rounded-2xl border border-amber-100 overflow-hidden flex flex-col transition-all duration-200 ${
                    isAvailable
                      ? "hover:shadow-lg hover:border-amber-300 hover:-translate-y-1 cursor-pointer"
                      : "opacity-60 cursor-not-allowed"
                  }`}
                >
                  {/* Foto Produk */}
                  <div className="relative aspect-4/3 w-full bg-amber-50/50 overflow-hidden">
                    {prod.image_url ? (
                      <img
                        src={prod.image_url}
                        alt={prod.name}
                        className="size-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <div className="size-full flex items-center justify-center text-amber-300">
                        <Coffee className="size-12 stroke-1" />
                      </div>
                    )}

                    {/* Badge Rekomendasi / Best Seller */}
                    {prod.is_featured && (
                      <div className="absolute top-2 left-2 bg-linear-to-r from-amber-500 to-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                        <Star className="size-3 fill-white text-white" />
                        Best Seller
                      </div>
                    )}

                    {/* Badge Habis */}
                    {!isAvailable && (
                      <div className="absolute inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center">
                        <Badge variant="destructive" className="font-bold text-xs uppercase px-3 py-1">
                          Habis
                        </Badge>
                      </div>
                    )}
                  </div>

                  {/* Konten Card */}
                  <div className="p-3.5 flex flex-col flex-1 justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-[#2B080B] line-clamp-1 group-hover:text-amber-800 transition-colors">
                        {prod.name}
                      </h4>
                      {prod.short_description && (
                        <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                          {prod.short_description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-amber-100/60 mt-auto">
                      <span className="font-bold text-sm text-amber-900">
                        {formatRupiah(prod.price)}
                      </span>

                      <button
                        type="button"
                        disabled={!isAvailable}
                        className="size-7 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center group-hover:bg-[#2B080B] group-hover:text-white transition-colors"
                      >
                        <ChevronRight className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ================= FLOATING BOTTOM CART BAR ================= */}
      {totalCartQuantity > 0 && (
        <aside className="fixed bottom-4 left-4 right-4 z-40 max-w-xl mx-auto">
          <div className="bg-[#2B080B] text-white p-3.5 rounded-2xl shadow-xl flex items-center justify-between gap-3 border border-amber-500/30 backdrop-blur-md animate-in slide-in-from-bottom-4 duration-200">
            <div className="flex items-center gap-3 pl-1">
              <div className="size-10 rounded-xl bg-amber-500 text-[#2B080B] flex items-center justify-center font-bold text-sm shadow-sm">
                {totalCartQuantity}
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-amber-200/80 font-medium">Total Pesanan</span>
                <span className="text-base font-bold text-white tracking-wide">
                  {formatRupiah(cartTotal)}
                </span>
              </div>
            </div>

            <button
              onClick={() => navigate("/cart")}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-[#2B080B] font-bold text-xs rounded-xl flex items-center gap-1.5 transition-transform active:scale-95 shadow-md"
            >
              Lihat Keranjang & Bayar
              <ChevronRight className="size-4" />
            </button>
          </div>
        </aside>
      )}
    </main>
  );
}
