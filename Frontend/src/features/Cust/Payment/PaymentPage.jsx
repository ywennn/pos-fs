import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ordersApi, paymentsApi, settingsApi } from "@/api/index";
import { useCartStore } from "@/stores/useCartStore";
import { useCustomerStore } from "@/stores/useCustomer";
import { toast } from "sonner";
import {
  QrCode,
  Banknote,
  CheckCircle2,
  Loader2,
  Clock,
  ArrowLeft,
  Receipt,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function PaymentPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const clearCart = useCartStore((s) => s.clearCart);
  const clearCustomerSession = useCustomerStore((s) => s.clearCustomerSession);

  // Order & Payment Data
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [appSettings, setAppSettings] = useState({});
  const [loadingOrder, setLoadingOrder] = useState(true);
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [simulating, setSimulating] = useState(false);

  // Selected Payment Method: null | 'QRIS' | 'CASH'
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [countdown, setCountdown] = useState(5);

  const pollingTimerRef = useRef(null);

  // Format Rupiah
  const formatRupiah = (num) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num || 0);
  };

  // 1. Fetch Order Details & App Settings on Mount
  useEffect(() => {
    let isMounted = true;

    async function fetchData() {
      try {
        setLoadingOrder(true);
        const [orderData, settingsData] = await Promise.all([
          ordersApi.getOrderById(orderId),
          settingsApi.getSettings().catch(() => ({})),
        ]);

        if (isMounted) {
          setOrder(orderData);
          setAppSettings(settingsData || {});
          if (orderData.status === "PAID" || orderData.status === "COMPLETED") {
            setIsSuccess(true);
          }
          setLoadingOrder(false);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Gagal memuat pesanan:", err);
          toast.error("Pesanan tidak ditemukan");
          setLoadingOrder(false);
        }
      }
    }

    if (orderId) {
      fetchData();
    }

    return () => {
      isMounted = false;
    };
  }, [orderId]);

  // 2. Inisialisasi Pembayaran saat user memilih metode
  const handleSelectPaymentMethod = async (method) => {
    setSelectedMethod(method);
    try {
      setLoadingPayment(true);
      const res = await paymentsApi.createPayment({
        orderId,
        paymentMethod: method,
      });

      setPayment(res);
      toast.success(
        method === "QRIS"
          ? "QRIS Statis siap di-scan!"
          : "Silakan lakukan pembayaran tunai di kasir."
      );
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal menginisialisasi pembayaran");
    } finally {
      setLoadingPayment(false);
    }
  };

  // 3. Polling Status Pembayaran setiap 2 detik jika sedang menunggu bayar
  useEffect(() => {
    if (!selectedMethod || isSuccess) return;

    pollingTimerRef.current = setInterval(async () => {
      try {
        const currentPayment = await paymentsApi.getPaymentByOrderId(orderId);
        if (currentPayment) {
          setPayment(currentPayment);
          if (
            ["PAID", "SETTLEMENT", "SUCCESS"].includes(
              currentPayment.payment_status?.toUpperCase()
            )
          ) {
            setIsSuccess(true);
            clearCart();
            clearCustomerSession();
            clearInterval(pollingTimerRef.current);
          }
        }
      } catch {
        // Polling silent catch
      }
    }, 2000);

    return () => {
      if (pollingTimerRef.current) clearInterval(pollingTimerRef.current);
    };
  }, [selectedMethod, isSuccess, orderId, clearCart, clearCustomerSession]);

  // 4. Countdown 5 detik setelah sukses -> Redirect ke /welcome
  useEffect(() => {
    if (!isSuccess) return;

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
  }, [isSuccess, navigate, clearCart, clearCustomerSession]);

  // 5. Handler Simulasi Kasir Konfirmasi Bayar (untuk kemudahan Testing & Demo)
  const handleSimulateCashierConfirm = async () => {
    if (!payment) return;
    try {
      setSimulating(true);
      toast.loading("Mensimulasikan konfirmasi kasir...", { id: "sim-toast" });

      await paymentsApi.confirmCashPayment(payment.id, payment.amount);

      toast.success("Pembayaran berhasil diverifikasi kasir!", { id: "sim-toast" });
      setIsSuccess(true);
      clearCart();
      clearCustomerSession();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal mensimulasikan pembayaran", {
        id: "sim-toast",
      });
    } finally {
      setSimulating(false);
    }
  };

  if (loadingOrder) {
    return (
      <main className="min-h-screen bg-[#FDFBF7] flex items-center justify-center text-[#2B080B]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-9 animate-spin text-amber-600" />
          <p className="text-sm font-medium">Menyiapkan rincian pembayaran...</p>
        </div>
      </main>
    );
  }

  // ================= TAMPILAN SUKSES PEMBAYARAN =================
  if (isSuccess) {
    return (
      <main className="min-h-screen bg-[#FCCD7F] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-amber-300 text-center flex flex-col items-center gap-4 animate-in zoom-in-95 duration-200">
          <div className="size-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-md animate-bounce">
            <CheckCircle2 className="size-12 stroke-2" />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">
              Pembayaran Berhasil Diverifikasi
            </span>
            <h1 className="text-2xl font-black text-[#2B080B]">
              Terima Kasih, {order?.customer_name}!
            </h1>
            <p className="text-xs text-stone-500">
              Pesanan Anda telah diterima dan langsung masuk ke antrian dapur.
            </p>
          </div>

          {/* Nomor Antrian Harian */}
          <div className="w-full p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col items-center my-2">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
              Nomor Antrian Anda
            </span>
            <span className="text-4xl font-black text-amber-900 mt-1">
              #{order?.queue_number || 1}
            </span>
            <p className="text-[11px] text-stone-500 mt-1">
              Mohon perhatikan nomor antrian pada layar panggilan atau panggilan barista.
            </p>
          </div>

          {/* Rincian Transaksi */}
          <div className="w-full p-3.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs text-stone-600 flex flex-col gap-1.5 text-left">
            <div className="flex justify-between">
              <span>Nomor Pesanan:</span>
              <strong className="font-mono text-stone-800">{order?.order_number}</strong>
            </div>
            <div className="flex justify-between">
              <span>Metode Pembayaran:</span>
              <strong className="text-stone-800">
                {payment?.payment_method === "QRIS" ? "QRIS Statis" : "Tunai di Kasir"}
              </strong>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-1.5 text-stone-900 font-bold">
              <span>Total Dibayar:</span>
              <span className="text-amber-800">{formatRupiah(order?.total_amount)}</span>
            </div>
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
              Selesai Sekarang
            </button>
          </div>
        </div>
      </main>
    );
  }

  // QR Code Image source (URL gambar QRIS Statis dari app_settings atau fallback)
  const staticQrImage =
    payment?.qr_code_url ||
    appSettings.static_qris_image_url ||
    "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=KEDAI-ASOKA-QRIS-STATIS";

  return (
    <main className="min-h-screen bg-[#FDFBF7] text-[#2B080B] flex flex-col pb-16">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-amber-200/60 shadow-xs">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => navigate("/cart")}
            className="flex items-center gap-1.5 p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-[#2B080B] font-semibold text-xs transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
            <span>Kembali ke Keranjang</span>
          </button>

          <span className="font-bold text-sm text-[#2B080B] flex items-center gap-1.5">
            <Receipt className="size-4 text-amber-700" />
            Pembayaran #{order?.order_number}
          </span>
        </div>
      </header>

      {/* Konten Utama */}
      <section className="max-w-xl mx-auto px-4 pt-6 w-full flex flex-col gap-6">
        {/* Ringkasan Tagihan */}
        <div className="p-5 rounded-3xl bg-white border border-amber-200/80 shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-stone-500 border-b border-amber-100 pb-2.5">
            <span>
              Pelanggan: <strong className="text-[#2B080B]">{order?.customer_name}</strong>
            </span>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-[11px] bg-amber-50">
                Antrian #{order?.queue_number || 1}
              </Badge>
              <Badge variant="outline" className="font-mono text-[11px]">
                {order?.items?.length || 0} Menu
              </Badge>
            </div>
          </div>

          <div className="flex items-baseline justify-between pt-1">
            <span className="text-sm font-semibold text-[#2B080B]">Total yang Harus Dibayar</span>
            <span className="text-2xl font-black text-amber-900">
              {formatRupiah(order?.total_amount)}
            </span>
          </div>
        </div>

        {/* Pilihan Metode Pembayaran jika belum memilih */}
        {!selectedMethod ? (
          <div className="flex flex-col gap-4">
            <h2 className="font-bold text-base text-[#2B080B] text-center">
              Pilih Metode Pembayaran
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Opsi QRIS Statis */}
              <button
                type="button"
                onClick={() => handleSelectPaymentMethod("QRIS")}
                className="group p-5 rounded-3xl bg-white border-2 border-amber-200 hover:border-amber-600 hover:shadow-lg transition-all text-left flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="size-12 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <QrCode className="size-7" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-[#2B080B] group-hover:text-amber-800">
                    QRIS Statis Kedai
                  </h3>
                  <p className="text-xs text-stone-500 mt-1">
                    Scan via GoPay, OVO, DANA, BCA, ShopeePay & Mobile Banking
                  </p>
                </div>
                <span className="text-xs font-bold text-amber-700 flex items-center gap-1">
                  Pilih QRIS →
                </span>
              </button>

              {/* Opsi CASH / Kasir */}
              <button
                type="button"
                onClick={() => handleSelectPaymentMethod("CASH")}
                className="group p-5 rounded-3xl bg-white border-2 border-amber-200 hover:border-emerald-600 hover:shadow-lg transition-all text-left flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="size-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Banknote className="size-7" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-[#2B080B] group-hover:text-emerald-800">
                    Tunai di Kasir
                  </h3>
                  <p className="text-xs text-stone-500 mt-1">
                    Bayar langsung uang tunai kepada kasir di meja pembayaran
                  </p>
                </div>
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                  Pilih Tunai →
                </span>
              </button>
            </div>
          </div>
        ) : loadingPayment ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-stone-500">
            <Loader2 className="size-9 animate-spin text-amber-600" />
            <p className="text-sm font-medium">Menyiapkan pembayaran...</p>
          </div>
        ) : selectedMethod === "QRIS" ? (
          // ================= TAMPILAN QRIS STATIS =================
          <div className="p-6 rounded-3xl bg-white border border-amber-200/80 shadow-md flex flex-col items-center text-center gap-4 animate-in fade-in-50 duration-200">
            <div className="flex items-center gap-2">
              <QrCode className="size-5 text-amber-600" />
              <h3 className="font-extrabold text-lg text-[#2B080B]">
                Scan QRIS Kedai Asoka
              </h3>
            </div>

            <p className="text-xs text-stone-500 max-w-sm">
              Buka aplikasi e-wallet atau mobile banking Anda, lalu scan QR Code di bawah dengan nominal tepat:
            </p>

            {/* Display Nominal */}
            <div className="px-5 py-2.5 rounded-2xl bg-amber-50 border border-amber-200">
              <span className="text-xs text-amber-800 font-semibold">Nominal Pembayaran:</span>
              <p className="text-2xl font-black text-amber-950">
                {formatRupiah(order?.total_amount)}
              </p>
            </div>

            {/* Gambar QRIS Statis */}
            <div className="p-4 bg-white rounded-2xl border-2 border-stone-200 shadow-inner flex flex-col items-center gap-2">
              <img
                src={staticQrImage}
                alt="QRIS Statis Kedai Asoka"
                className="size-56 sm:size-64 object-contain rounded-xl"
              />
              <span className="text-[10px] text-stone-400 uppercase tracking-widest font-semibold">
                NMID: ID102003891002 • KEDAI ASOKA
              </span>
            </div>

            {/* Status Menunggu Kasir */}
            <div className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 py-3 rounded-2xl animate-pulse">
              <Clock className="size-4 animate-spin text-amber-600" />
              <span>Menunggu konfirmasi verifikasi dari kasir...</span>
            </div>

            {/* Tombol Simulasi Dev Mode */}
            <button
              onClick={handleSimulateCashierConfirm}
              disabled={simulating}
              className="mt-2 text-xs font-semibold text-amber-800 hover:text-amber-950 hover:underline flex items-center gap-1.5 transition cursor-pointer"
            >
              <Zap className="size-3.5 text-amber-600" />
              <span>⚡ Simulasi Kasir Verifikasi Bayar (Dev Mode)</span>
            </button>
          </div>
        ) : (
          // ================= TAMPILAN TUNAI / CASH =================
          <div className="p-6 rounded-3xl bg-white border border-amber-200/80 shadow-md flex flex-col items-center text-center gap-5 animate-in fade-in-50 duration-200">
            <div className="size-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Banknote className="size-9 stroke-2" />
            </div>

            <div className="flex flex-col gap-1">
              <h3 className="font-extrabold text-lg text-[#2B080B]">
                Pembayaran Tunai di Meja Kasir
              </h3>
              <p className="text-xs text-stone-500 max-w-sm">
                Silakan menuju meja kasir dan sebutkan nama atau nomor pesanan Anda untuk membayar.
              </p>
            </div>

            <div className="w-full p-4 rounded-2xl bg-stone-50 border border-stone-200 text-left flex flex-col gap-2 text-xs">
              <div className="flex justify-between">
                <span>Nama Pelanggan:</span>
                <strong className="text-stone-800">{order?.customer_name}</strong>
              </div>
              <div className="flex justify-between">
                <span>Nomor Pesanan:</span>
                <strong className="font-mono text-stone-800">{order?.order_number}</strong>
              </div>
              <div className="flex justify-between">
                <span>Nomor Antrian:</span>
                <strong className="text-amber-800 text-sm font-black">#{order?.queue_number || 1}</strong>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2 font-bold text-sm">
                <span>Total Tagihan:</span>
                <span className="text-amber-900">{formatRupiah(order?.total_amount)}</span>
              </div>
            </div>

            <div className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 py-3 rounded-2xl animate-pulse">
              <Clock className="size-4 animate-spin text-emerald-600" />
              <span>Menunggu konfirmasi pembayaran dari kasir...</span>
            </div>

            {/* Tombol Simulasi Dev Mode */}
            <button
              onClick={handleSimulateCashierConfirm}
              disabled={simulating}
              className="mt-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950 hover:underline flex items-center gap-1.5 transition cursor-pointer"
            >
              <Zap className="size-3.5 text-emerald-600" />
              <span>⚡ Simulasi Kasir Terima Uang Tunai (Dev Mode)</span>
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
