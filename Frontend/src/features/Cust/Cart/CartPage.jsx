import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCartStore } from "@/stores/useCartStore";
import { useCustomerStore } from "@/stores/useCustomer";
import { ordersApi } from "@/api/index";
import { toast } from "sonner";
import {
  ArrowLeft,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  CreditCard,
  CheckCircle2,
  Clock,
  Loader2,
  FileText,
  UtensilsCrossed,
} from "lucide-react";

export default function CartPage() {
  const navigate = useNavigate();
  const customerName = useCustomerStore((s) => s.name);
  const orderType = useCustomerStore((s) => s.orderType);
  const billingMode = useCustomerStore((s) => s.billingMode);
  const billCode = useCustomerStore((s) => s.billCode);
  const clearCustomerSession = useCustomerStore((s) => s.clearCustomerSession);

  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const subtotal = useCartStore((s) => s.getSubtotal());
  const total = useCartStore((s) => s.getTotal());

  const [orderNotes, setOrderNotes] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // State untuk Open Bill Success Screen
  const [openBillSuccessOrder, setOpenBillSuccessOrder] = useState(null);
  const [countdown, setCountdown] = useState(5);

  // Format Rupiah
  const formatRupiah = (num) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num || 0);
  };

  // Countdown auto-redirect untuk Open Bill
  useEffect(() => {
    if (!openBillSuccessOrder) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          clearCart();
          clearCustomerSession();
          navigate("/welcome");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [openBillSuccessOrder, navigate, clearCart, clearCustomerSession]);

  // Handle Checkout & Create Order
  const handleProceedToPayment = async () => {
    if (items.length === 0) {
      toast.error("Keranjang belanja masih kosong!");
      return;
    }

    try {
      setSubmittingOrder(true);
      toast.loading("Mengirim pesanan ke kasir/dapur...", { id: "order-toast" });

      const orderPayload = {
        customerName: customerName || "Pelanggan",
        source: "KIOSK",
        orderType: orderType || "DINE_IN",
        billingMode: billingMode || "DIRECT",
        billCode: billCode || null,
        notes: orderNotes.trim() || null,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          notes: item.notes || null,
          selectedOptionValueIds: (item.selectedOptions || []).map((o) => o.valueId),
        })),
      };

      const order = await ordersApi.createOrder(orderPayload);
      toast.success("Pesanan berhasil dikirim!", { id: "order-toast" });

      if (billingMode === "OPEN_BILL") {
        // Tampilkan layar sukses Open Bill langsung di Kiosk
        setOpenBillSuccessOrder(order);
      } else {
        // Mode Bayar Langsung: Navigasi ke halaman Payment (QRIS/Cash)
        navigate(`/payment/${order.id}`);
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal membuat pesanan", {
        id: "order-toast",
      });
    } finally {
      setSubmittingOrder(false);
    }
  };

  // ================= TAMPILAN SUKSES OPEN BILL =================
  if (openBillSuccessOrder) {
    return (
      <main className="min-h-screen bg-[#FCCD7F] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-amber-300 text-center flex flex-col items-center gap-4 animate-in zoom-in-95 duration-200">
          <div className="size-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-md animate-bounce">
            <CheckCircle2 className="size-12 stroke-2" />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-widest">
              Pesanan Diteruskan ke Dapur
            </span>
            <h1 className="text-2xl font-black text-[#2B080B]">
              Pesanan Berhasil Diterima!
            </h1>
            <p className="text-xs text-stone-500">
              Terima kasih, <strong className="text-stone-800">{openBillSuccessOrder.customer_name}</strong>.
              Hidangan Anda sedang dipersiapkan oleh tim barista/dapur.
            </p>
          </div>

          {/* Card Nomor Antrian & Kode Bill */}
          <div className="w-full grid grid-cols-2 gap-3 my-2">
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col items-center">
              <span className="text-[11px] font-bold text-amber-800 uppercase">Nomor Antrian</span>
              <span className="text-3xl font-black text-amber-900 mt-1">
                #{openBillSuccessOrder.queue_number || 1}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 flex flex-col items-center">
              <span className="text-[11px] font-bold text-orange-800 uppercase">Kode Bill Anda</span>
              <span className="text-xl font-black font-mono text-orange-900 mt-1 tracking-wider">
                {openBillSuccessOrder.bill_code || "-"}
              </span>
            </div>
          </div>

          {/* Info Bayar Nanti */}
          <div className="w-full p-3.5 rounded-2xl bg-stone-50 border border-stone-200 text-left text-xs text-stone-600 flex flex-col gap-1.5">
            <p className="font-bold text-stone-800 flex items-center gap-1.5">
              <UtensilsCrossed className="size-4 text-amber-600" />
              Mode Open Bill (Dine-in)
            </p>
            <p>
              Silakan duduk santai di meja. Pembayaran dilakukan di meja kasir saat Anda selesai menikmati hidangan.
            </p>
            <p className="text-[11px] text-amber-800 font-semibold mt-1">
              💡 Mau nambah pesanan nanti? Pilih &ldquo;Gabung Bill Teman&rdquo; di layar Kiosk dan masukkan kode bill di atas.
            </p>
          </div>

          {/* Countdown & Tombol Manual */}
          <div className="flex flex-col items-center gap-2 mt-2 w-full">
            <p className="text-xs font-medium text-stone-500 flex items-center gap-1.5">
              <Clock className="size-4 text-amber-600" />
              Kembali ke Layar Utama dalam {countdown} detik...
            </p>
            <button
              onClick={() => {
                clearCart();
                clearCustomerSession();
                navigate("/welcome");
              }}
              className="w-full py-3 bg-[#2B080B] hover:bg-[#3C0A0D] text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer"
            >
              Selesai & Kembali ke Layar Utama
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FDFBF7] text-[#2B080B] flex flex-col pb-36">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-amber-200/60 shadow-xs">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => navigate("/catalog")}
            className="flex items-center gap-1.5 p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-[#2B080B] font-semibold text-xs transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
            <span>Tambah Menu Lain</span>
          </button>

          <h1 className="font-bold text-base text-[#2B080B] flex items-center gap-2">
            <ShoppingBag className="size-5 text-amber-700" />
            Keranjang ({customerName || "Pelanggan"})
          </h1>

          {items.length > 0 && (
            <button
              onClick={() => {
                if (window.confirm("Kosongkan semua pesanan di keranjang?")) {
                  clearCart();
                }
              }}
              className="text-xs text-red-600 hover:underline font-medium cursor-pointer"
            >
              Kosongkan
            </button>
          )}
        </div>
      </header>

      {/* Konten Utama */}
      <section className="max-w-3xl mx-auto px-4 pt-6 w-full flex flex-col gap-6">
        {/* Banner Info Tipe & Mode Billing */}
        <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/80 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-amber-900">
              {orderType === "DINE_IN" ? "🍽️ Makan di Tempat (Dine-in)" : "🥤 Bawa Pulang (Takeaway)"}
            </span>
            <span>•</span>
            <span className="text-stone-600">
              {billingMode === "OPEN_BILL" ? "📝 Open Bill (Bayar Nanti)" : "💳 Bayar Langsung"}
            </span>
          </div>
          {billCode && (
            <span className="font-mono font-bold bg-amber-200/80 px-2 py-0.5 rounded-lg text-[11px] text-amber-950">
              Bill: {billCode}
            </span>
          )}
        </div>

        {/* Daftar Item Pesanan */}
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
            <div className="size-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
              <ShoppingBag className="size-8" />
            </div>
            <h2 className="text-lg font-bold text-[#2B080B]">Keranjang Masih Kosong</h2>
            <p className="text-xs text-stone-500 max-w-xs">
              Yuk pilih menu minuman dan makanan lezat di katalog kami.
            </p>
            <button
              onClick={() => navigate("/catalog")}
              className="mt-2 px-5 py-2.5 rounded-xl bg-[#2B080B] text-white font-bold text-xs shadow-md hover:bg-[#3C0A0D] transition cursor-pointer"
            >
              Lihat Menu Katalog
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="divide-y divide-amber-100 rounded-3xl bg-white border border-amber-200/80 shadow-xs overflow-hidden">
              {items.map((item) => (
                <div key={item.id} className="p-4 sm:p-5 flex gap-4 items-start">
                  {/* Foto Produk */}
                  <img
                    src={item.image || "/images/placeholder-food.png"}
                    alt={item.name}
                    className="size-16 sm:size-20 rounded-2xl object-cover bg-amber-50 shrink-0 border border-amber-100"
                    onError={(e) => {
                      e.target.src = "https://images.unsplash.com/photo-1541167760496-1628856ab772?w=150&auto=format&fit=crop&q=60";
                    }}
                  />

                  {/* Rincian Produk */}
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm text-[#2B080B] truncate">
                        {item.name}
                      </h3>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-stone-400 hover:text-red-500 p-1 transition cursor-pointer"
                        title="Hapus menu"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>

                    {/* Modifiers / Opsi */}
                    {item.selectedOptions && item.selectedOptions.length > 0 && (
                      <p className="text-[11px] text-stone-500 line-clamp-2">
                        {item.selectedOptions
                          .map((opt) => `${opt.groupName}: ${opt.valueName}`)
                          .join(" • ")}
                      </p>
                    )}

                    {/* Catatan Khusus */}
                    {item.notes && (
                      <p className="text-[11px] text-amber-800 italic bg-amber-50/60 px-2 py-0.5 rounded-md inline-block max-w-fit">
                        &ldquo;{item.notes}&rdquo;
                      </p>
                    )}

                    {/* Harga & Stepper Qty */}
                    <div className="flex items-center justify-between pt-2 mt-1">
                      <span className="font-extrabold text-sm text-amber-900">
                        {formatRupiah(item.price * item.quantity)}
                      </span>

                      <div className="flex items-center gap-2 bg-amber-50 border border-amber-200/60 rounded-xl px-2 py-1">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="size-6 rounded-lg bg-white shadow-xs flex items-center justify-center text-[#2B080B] hover:bg-amber-100 transition cursor-pointer"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="font-bold text-xs w-5 text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="size-6 rounded-lg bg-white shadow-xs flex items-center justify-center text-[#2B080B] hover:bg-amber-100 transition cursor-pointer"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Catatan untuk Barista/Kasir */}
            <div className="p-4 rounded-3xl bg-white border border-amber-200/80 shadow-xs flex flex-col gap-2">
              <label className="text-xs font-bold text-[#2B080B]">
                Catatan Tambahan untuk Pesanan Ini (Opsional)
              </label>
              <textarea
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Contoh: Tolong hidangkan bersamaan, sedotan kertas..."
                rows={2}
                className="w-full text-xs p-3 rounded-2xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-600 resize-none"
              />
            </div>

            {/* Ringkasan Total */}
            <div className="p-4 rounded-3xl bg-white border border-amber-200/80 shadow-xs flex flex-col gap-2 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal ({items.length} Menu)</span>
                <span className="font-semibold text-[#2B080B]">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#2B080B] pt-2 border-t border-amber-200">
                <span>Total Pesanan</span>
                <span className="text-amber-900">{formatRupiah(total)}</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ================= BOTTOM BAR ACTION ================= */}
      {items.length > 0 && (
        <footer className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-amber-200/80 py-3 shadow-2xl">
          <div className="max-w-3xl mx-auto px-4 flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-xs text-stone-500">
                {billingMode === "OPEN_BILL" ? "Total Tagihan Sementara" : "Total yang Harus Dibayar"}
              </span>
              <span className="text-xl font-extrabold text-amber-900">
                {formatRupiah(total)}
              </span>
            </div>

            <button
              onClick={handleProceedToPayment}
              disabled={submittingOrder}
              className="px-6 py-3 rounded-2xl bg-[#2B080B] hover:bg-[#3C0A0D] text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg transition-transform active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {submittingOrder ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Mengirim...</span>
                </>
              ) : billingMode === "OPEN_BILL" ? (
                <>
                  <FileText className="size-4 text-amber-400" />
                  <span>Kirim Pesanan (Open Bill)</span>
                </>
              ) : (
                <>
                  <CreditCard className="size-4 text-amber-400" />
                  <span>Pilih Cara Bayar</span>
                </>
              )}
            </button>
          </div>
        </footer>
      )}
    </main>
  );
}
