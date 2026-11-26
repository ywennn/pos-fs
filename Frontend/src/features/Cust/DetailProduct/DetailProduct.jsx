import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { productsApi } from "@/api/index";
import { useCartStore } from "@/stores/useCartStore";
import { toast } from "sonner";
import {
  ArrowLeft,
  ShoppingBag,
  Star,
  Plus,
  Minus,
  Check,
  Loader2,
  Coffee,
  AlertCircle,
  FileText,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function DetailProductPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const addItemToCart = useCartStore((s) => s.addItem);
  const totalCartQuantity = useCartStore((s) => s.getTotalQuantity());

  // Data state
  const [product, setProduct] = useState(null);
  const [optionGroups, setOptionGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form selection state
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState({});
  const [notes, setNotes] = useState("");
  const [activeImage, setActiveImage] = useState(null);

  // Load product detail & option groups
  useEffect(() => {
    let isMounted = true;

    async function loadProduct() {
      try {
        setLoading(true);
        const [prod, optGroups] = await Promise.all([
          productsApi.getProductById(productId),
          productsApi.getProductOptionGroups(productId),
        ]);

        if (isMounted) {
          setProduct(prod);
          setOptionGroups(optGroups || []);
          setActiveImage(prod?.image_url || null);

          // Inisialisasi default options
          const initialOptions = {};
          (optGroups || []).forEach((grp) => {
            if (grp.selection === "SINGLE") {
              // Pilih yang is_default jika ada, atau nilai pertama jika is_required
              const def = (grp.values || []).find((v) => v.is_default);
              if (def) {
                initialOptions[grp.id] = [def];
              } else if (grp.is_required && (grp.values || []).length > 0) {
                initialOptions[grp.id] = [grp.values[0]];
              } else {
                initialOptions[grp.id] = [];
              }
            } else {
              // MULTIPLE: kumpulkan semua yang is_default
              const defaults = (grp.values || []).filter((v) => v.is_default);
              initialOptions[grp.id] = defaults;
            }
          });
          setSelectedOptions(initialOptions);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Gagal memuat detail produk:", err);
          toast.error("Produk tidak ditemukan");
          setLoading(false);
        }
      }
    }

    if (productId) {
      loadProduct();
    }

    return () => {
      isMounted = false;
    };
  }, [productId]);

  // Hitung total harga satuan (Harga Dasar + Selisih Varian)
  const unitPrice = useMemo(() => {
    if (!product) return 0;
    let extra = 0;
    Object.values(selectedOptions).forEach((optList) => {
      (optList || []).forEach((val) => {
        extra += Number(val.price_delta || val.priceDelta || 0);
      });
    });
    return Number(product.price) + extra;
  }, [product, selectedOptions]);

  // Total keseluruhan (UnitPrice * Quantity)
  const totalPrice = useMemo(() => {
    return unitPrice * quantity;
  }, [unitPrice, quantity]);

  // Format Rupiah
  const formatRupiah = (num) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num || 0);
  };

  // Toggle pilihan opsi
  const handleToggleOption = (group, value) => {
    const current = selectedOptions[group.id] || [];

    if (group.selection === "SINGLE") {
      // Single selection: ganti pilihan
      setSelectedOptions((prev) => ({
        ...prev,
        [group.id]: [value],
      }));
    } else {
      // Multiple selection: tambah atau lepas
      const exists = current.some((v) => v.id === value.id);
      let updated;
      if (exists) {
        updated = current.filter((v) => v.id !== value.id);
      } else {
        // Cek limit maxSelect jika ada
        if (group.max_select && current.length >= group.max_select) {
          toast.warning(`Maksimal memilih ${group.max_select} opsi pada ${group.name}`);
          return;
        }
        updated = [...current, value];
      }
      setSelectedOptions((prev) => ({
        ...prev,
        [group.id]: updated,
      }));
    }
  };

  // Validasi sebelum add to cart
  const validateSelections = () => {
    for (const grp of optionGroups) {
      const selected = selectedOptions[grp.id] || [];
      if (grp.is_required && selected.length === 0) {
        toast.error(`Pilihan '${grp.name}' wajib dipilih!`);
        return false;
      }
      if (grp.min_select && selected.length < grp.min_select) {
        toast.error(`Minimal pilih ${grp.min_select} pada '${grp.name}'`);
        return false;
      }
    }
    return true;
  };

  // Format opsi untuk useCartStore
  const getFlatOptions = () => {
    const flat = [];
    Object.entries(selectedOptions).forEach(([groupId, vals]) => {
      const grp = optionGroups.find((g) => g.id === groupId);
      vals.forEach((v) => {
        flat.push({
          groupId,
          groupName: grp?.name || "",
          valueId: v.id,
          valueName: v.name,
          priceDelta: Number(v.price_delta || v.priceDelta || 0),
        });
      });
    });
    return flat;
  };

  // Handle Tambah ke Keranjang
  const handleAddToCart = () => {
    if (!validateSelections()) return;

    addItemToCart(product, quantity, getFlatOptions(), notes.trim());
    toast.success(`'${product.name}' ditambahkan ke keranjang!`);
  };

  // Handle Langsung Bayar
  const handleBuyNow = () => {
    if (!validateSelections()) return;

    addItemToCart(product, quantity, getFlatOptions(), notes.trim());
    navigate("/cart");
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FDFBF7] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-amber-900">
          <Loader2 className="size-9 animate-spin text-amber-600" />
          <p className="text-sm font-medium">Memuat detail menu...</p>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="min-h-screen bg-[#FDFBF7] flex flex-col items-center justify-center p-4">
        <div className="text-center flex flex-col items-center gap-3 max-w-sm">
          <AlertCircle className="size-12 text-amber-600" />
          <h2 className="text-xl font-bold text-[#2B080B]">Menu Tidak Ditemukan</h2>
          <button
            onClick={() => navigate("/catalog")}
            className="mt-2 px-4 py-2 bg-[#2B080B] text-white rounded-xl text-xs font-semibold"
          >
            Kembali ke Katalog
          </button>
        </div>
      </main>
    );
  }

  // Galeri foto produk (cover utama + foto dari tabel product_images)
  const allImages = [
    ...(product.image_url ? [{ id: "main-cover", image_url: product.image_url, type: "THUMBNAIL" }] : []),
    ...(product.images || []).filter((img) => img.image_url !== product.image_url),
  ];

  return (
    <main className="min-h-screen bg-[#FDFBF7] text-[#2B080B] flex flex-col pb-32">
      {/* ================= HEADER BAR ================= */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-amber-200/60 shadow-xs">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => navigate("/catalog")}
            className="flex items-center gap-1.5 p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-[#2B080B] font-semibold text-xs transition-colors"
          >
            <ArrowLeft className="size-4" />
            <span>Kembali ke Menu</span>
          </button>

          <button
            onClick={() => navigate("/cart")}
            className="relative p-2.5 rounded-xl bg-[#2B080B] text-white hover:bg-[#3C0A0D] transition-transform active:scale-95 shadow-sm"
          >
            <ShoppingBag className="size-5" />
            {totalCartQuantity > 0 && (
              <span className="absolute -top-1.5 -right-1.5 size-5 rounded-full bg-amber-500 text-[#2B080B] text-xs font-bold flex items-center justify-center shadow-md animate-bounce">
                {totalCartQuantity}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* ================= DETAIL CONTENT ================= */}
      <section className="max-w-4xl mx-auto px-4 pt-6 w-full flex flex-col md:flex-row gap-6 lg:gap-8">
        {/* Kolom Kiri: Foto & Galeri Poster */}
        <div className="w-full md:w-1/2 flex flex-col gap-3">
          <div className="relative aspect-4/3 sm:aspect-square w-full rounded-3xl bg-amber-50 overflow-hidden border border-amber-200/60 shadow-sm">
            {activeImage ? (
              <img
                src={activeImage}
                alt={product.name}
                className="size-full object-cover"
              />
            ) : (
              <div className="size-full flex items-center justify-center text-amber-300">
                <Coffee className="size-20 stroke-1" />
              </div>
            )}

            {product.is_featured && (
              <div className="absolute top-3 left-3 bg-linear-to-r from-amber-500 to-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-md flex items-center gap-1">
                <Star className="size-3.5 fill-white text-white" />
                Rekomendasi Utama
              </div>
            )}
          </div>

          {/* Thumbnail Galeri / Poster jika ada lebih dari 1 */}
          {allImages.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
              {allImages.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setActiveImage(img.image_url)}
                  className={`relative size-16 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                    activeImage === img.image_url
                      ? "border-amber-600 scale-105 shadow-sm"
                      : "border-amber-200 opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={img.image_url}
                    alt="Preview"
                    className="size-full object-cover"
                  />
                  {img.type === "POSTER" && (
                    <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[9px] text-white font-bold text-center">
                      POSTER
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Kolom Kanan: Nama, Harga & Pilihan Option Groups */}
        <div className="w-full md:w-1/2 flex flex-col gap-5">
          {/* Info Produk */}
          <div className="flex flex-col gap-1.5 border-b border-amber-200/60 pb-4">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="bg-amber-100 text-amber-900 text-xs">
                {product.category_name}
              </Badge>
              {product.subcategory_name && (
                <Badge variant="outline" className="text-xs">
                  {product.subcategory_name}
                </Badge>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2B080B] tracking-tight">
              {product.name}
            </h1>

            {product.short_description && (
              <p className="text-sm text-amber-900/80 font-medium">
                {product.short_description}
              </p>
            )}

            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-2xl font-black text-amber-900">
                {formatRupiah(unitPrice)}
              </span>
              {unitPrice !== Number(product.price) && (
                <span className="text-xs text-muted-foreground line-through">
                  {formatRupiah(product.price)}
                </span>
              )}
            </div>

            {product.description && (
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed whitespace-pre-line bg-white/70 p-3 rounded-xl border border-amber-100">
                {product.description}
              </p>
            )}
          </div>

          {/* ================= OPTION GROUPS (MODIFIERS) ================= */}
          {optionGroups.length > 0 && (
            <div className="flex flex-col gap-4">
              {optionGroups.map((group) => {
                const selectedInGroup = selectedOptions[group.id] || [];

                return (
                  <div
                    key={group.id}
                    className="p-3.5 rounded-2xl bg-white border border-amber-200/70 shadow-2xs flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-[#2B080B]">
                          {group.name}
                        </span>
                        {group.is_required ? (
                          <span className="text-[10px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded">
                            Wajib
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                            Opsional
                          </span>
                        )}
                      </div>

                      <span className="text-[11px] text-muted-foreground">
                        {group.selection === "SINGLE"
                          ? "Pilih 1"
                          : `Bisa pilih maks ${group.max_select || "bebas"}`}
                      </span>
                    </div>

                    {/* Pills Pilihan Opsi */}
                    <div className="grid grid-cols-2 gap-2">
                      {(group.values || []).map((val) => {
                        const isChosen = selectedInGroup.some((v) => v.id === val.id);

                        return (
                          <button
                            type="button"
                            key={val.id}
                            onClick={() => handleToggleOption(group, val)}
                            className={`p-2.5 rounded-xl text-left border transition-all flex items-center justify-between ${
                              isChosen
                                ? "bg-amber-500/15 border-amber-600 text-amber-950 font-bold shadow-xs"
                                : "bg-white border-amber-200/60 text-[#2B080B] hover:bg-amber-50/50"
                            }`}
                          >
                            <span className="text-xs truncate">{val.name}</span>
                            <div className="flex items-center gap-1 shrink-0 ml-1">
                              {Number(val.price_delta) > 0 && (
                                <span className="text-[11px] text-amber-800 font-semibold">
                                  +{formatRupiah(val.price_delta)}
                                </span>
                              )}
                              {isChosen && (
                                <div className="size-4 rounded-full bg-amber-600 text-white flex items-center justify-center">
                                  <Check className="size-2.5 stroke-3" />
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Catatan Khusus untuk Barista/Dapur */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-[#2B080B] flex items-center gap-1.5">
              <FileText className="size-3.5 text-amber-700" />
              Catatan Pesanan (Opsional)
            </label>
            <input
              type="text"
              placeholder="Contoh: Es sedikit saja ya kak / tanpa sedotan"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="p-2.5 text-xs rounded-xl border border-amber-200/80 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Counter Jumlah Quantity */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30">
            <span className="font-bold text-sm text-[#2B080B]">Jumlah Pesanan</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="size-8 rounded-lg bg-white border border-amber-300 text-[#2B080B] flex items-center justify-center hover:bg-amber-100 transition-colors"
              >
                <Minus className="size-4" />
              </button>
              <span className="font-bold text-base w-6 text-center">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="size-8 rounded-lg bg-[#2B080B] text-white flex items-center justify-center hover:bg-[#3C0A0D] transition-colors"
              >
                <Plus className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FIXED BOTTOM ACTION BAR ================= */}
      <footer className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-amber-200/80 py-3 shadow-2xl">
        <div className="max-w-4xl mx-auto px-4 flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground font-medium">Total Harga</span>
            <span className="text-xl font-extrabold text-amber-900">
              {formatRupiah(totalPrice)}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleAddToCart}
              className="px-4 sm:px-5 py-3 rounded-xl border border-[#2B080B] text-[#2B080B] hover:bg-amber-50 font-bold text-xs flex items-center gap-1.5 transition-transform active:scale-95"
            >
              <Plus className="size-4" />
              <span>Tambah Keranjang</span>
            </button>

            <button
              onClick={handleBuyNow}
              className="px-5 sm:px-7 py-3 rounded-xl bg-[#2B080B] hover:bg-[#3C0A0D] text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition-transform active:scale-95"
            >
              <ShoppingBag className="size-4" />
              <span>Pesan & Bayar</span>
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
