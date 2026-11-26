import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router-dom";
import { useCustomerStore } from "@/stores/useCustomer";
import { billsApi } from "@/api";
import { toast } from "sonner";
import {
  UtensilsCrossed,
  ShoppingBag,
  CreditCard,
  FileText,
  User,
  Users,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Sparkles,
} from "lucide-react";

const CustomerPage = () => {
  const navigate = useNavigate();
  const setCustomerSession = useCustomerStore((s) => s.setCustomerSession);

  // Form State
  const [name, setNameInput] = useState("");
  const [orderType, setOrderType] = useState("DINE_IN"); // DINE_IN | TAKEAWAY
  const [billingMode, setBillingMode] = useState("DIRECT"); // DIRECT | OPEN_BILL
  const [billWho, setBillWho] = useState("SELF"); // SELF | JOIN
  const [billCodeInput, setBillCodeInput] = useState("");

  // Verification state for joining existing bill
  const [checkingBill, setCheckingBill] = useState(false);
  const [verifiedBill, setVerifiedBill] = useState(null);

  // Handler verify bill code
  const handleVerifyBill = async () => {
    const code = billCodeInput.trim().toUpperCase();
    if (!code) {
      toast.error("Masukkan kode bill teman terlebih dahulu");
      return;
    }

    try {
      setCheckingBill(true);
      const bill = await billsApi.getBillByCode(code);
      if (bill.status !== "OPEN") {
        toast.error("Bill tersebut sudah selesai atau tidak aktif");
        setVerifiedBill(null);
        return;
      }
      setVerifiedBill(bill);
      toast.success(`Ditemukan! Bill milik: ${bill.customer_name}`);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Kode bill tidak ditemukan");
      setVerifiedBill(null);
    } finally {
      setCheckingBill(false);
    }
  };

  const handleStartOrder = (e) => {
    e?.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      toast.error("Silakan masukkan nama Anda");
      return;
    }

    if (orderType === "DINE_IN" && billWho === "JOIN" && !verifiedBill) {
      toast.error("Silakan verifikasi kode bill teman terlebih dahulu");
      return;
    }

    // Simpan ke customer session store
    setCustomerSession({
      name: cleanName,
      orderType,
      billingMode: orderType === "TAKEAWAY" ? "DIRECT" : billingMode,
      billWho: orderType === "TAKEAWAY" ? "SELF" : billWho,
      billCode: orderType === "DINE_IN" && billWho === "JOIN" ? verifiedBill.bill_code : "",
      activeBill: verifiedBill,
    });

    navigate("/catalog");
  };

  return (
    <main className="w-full min-h-screen bg-[#FDFBF7] text-[#2B080B] flex flex-col items-center justify-center p-4 sm:p-6 py-12 relative overflow-x-hidden">
      {/* Decorative Background Glow */}
      <div className="absolute -top-24 -left-24 size-96 rounded-full bg-amber-200/40 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 size-96 rounded-full bg-orange-200/40 blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-xl bg-white rounded-3xl shadow-xl border border-amber-200/80 p-6 sm:p-8 flex flex-col gap-6 relative z-10"
      >
        {/* Header */}
        <div className="text-center flex flex-col items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold tracking-wide uppercase">
            <Sparkles className="size-3.5 text-amber-600" />
            Pemesanan Mandiri (Self-Order)
          </span>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#2B080B]">
            Selamat Datang di Kedai Asoka
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">
            Lengkapi detail pemesanan Anda sebelum memilih hidangan favorit.
          </p>
        </div>

        <form onSubmit={handleStartOrder} className="flex flex-col gap-5">
          {/* 1. INPUT NAMA */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs sm:text-sm font-bold text-stone-800 flex items-center gap-1.5">
              <User className="size-4 text-amber-600" />
              Nama Anda <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Contoh: Dimas / Sarah"
              className="w-full px-4 py-3 rounded-2xl border-2 border-stone-200 focus:border-amber-600 focus:ring-4 focus:ring-amber-500/10 outline-none text-sm font-medium transition"
            />
          </div>

          {/* 2. PILIH TIPE PESANAN (Dine-in vs Takeaway) */}
          <div className="flex flex-col gap-2">
            <label className="text-xs sm:text-sm font-bold text-stone-800">
              Tipe Pesanan
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setOrderType("DINE_IN");
                }}
                className={`p-3.5 rounded-2xl border-2 flex items-center justify-center gap-2.5 font-bold text-sm transition-all cursor-pointer ${
                  orderType === "DINE_IN"
                    ? "border-amber-600 bg-amber-50 text-amber-950 shadow-sm"
                    : "border-stone-200 bg-stone-50/50 text-stone-600 hover:border-stone-300"
                }`}
              >
                <UtensilsCrossed className="size-4 text-amber-600" />
                Makan di Tempat (Dine-in)
              </button>

              <button
                type="button"
                onClick={() => {
                  setOrderType("TAKEAWAY");
                }}
                className={`p-3.5 rounded-2xl border-2 flex items-center justify-center gap-2.5 font-bold text-sm transition-all cursor-pointer ${
                  orderType === "TAKEAWAY"
                    ? "border-amber-600 bg-amber-50 text-amber-950 shadow-sm"
                    : "border-stone-200 bg-stone-50/50 text-stone-600 hover:border-stone-300"
                }`}
              >
                <ShoppingBag className="size-4 text-amber-600" />
                Bawa Pulang (Takeaway)
              </button>
            </div>
          </div>

          {/* KHUSUS DINE-IN: PILIHAN BILLING */}
          <AnimatePresence>
            {orderType === "DINE_IN" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex flex-col gap-5 pt-2 border-t border-dashed border-stone-200"
              >
                {/* Keputusan 1: Kapan Bayar? */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs sm:text-sm font-bold text-stone-800">
                      Waktu Pembayaran
                    </label>
                    <span className="text-[11px] text-stone-400">Pilih salah satu</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setBillingMode("DIRECT")}
                      className={`p-3.5 rounded-2xl border-2 text-left flex flex-col justify-between gap-1 transition-all cursor-pointer ${
                        billingMode === "DIRECT"
                          ? "border-amber-600 bg-amber-50 text-amber-950 shadow-sm"
                          : "border-stone-200 bg-stone-50/50 text-stone-600 hover:border-stone-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm flex items-center gap-1.5">
                          <CreditCard className="size-4 text-amber-600" />
                          Bayar Langsung
                        </span>
                        {billingMode === "DIRECT" && (
                          <CheckCircle2 className="size-4 text-amber-600" />
                        )}
                      </div>
                      <p className="text-[11px] text-stone-500">
                        Bayar di muka via QRIS / Kasir sebelum pesanan diproses.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBillingMode("OPEN_BILL")}
                      className={`p-3.5 rounded-2xl border-2 text-left flex flex-col justify-between gap-1 transition-all cursor-pointer ${
                        billingMode === "OPEN_BILL"
                          ? "border-amber-600 bg-amber-50 text-amber-950 shadow-sm"
                          : "border-stone-200 bg-stone-50/50 text-stone-600 hover:border-stone-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm flex items-center gap-1.5">
                          <FileText className="size-4 text-amber-600" />
                          Open Bill (Nanti)
                        </span>
                        {billingMode === "OPEN_BILL" && (
                          <CheckCircle2 className="size-4 text-amber-600" />
                        )}
                      </div>
                      <p className="text-[11px] text-stone-500">
                        Pesan & santap dulu, bayar di kasir saat mau pulang.
                      </p>
                    </button>
                  </div>
                </div>

                {/* Keputusan 2: Bill Siapa? */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs sm:text-sm font-bold text-stone-800">
                      Pengaturan Tagihan (Bill)
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setBillWho("SELF");
                        setVerifiedBill(null);
                        setBillCodeInput("");
                      }}
                      className={`p-3 rounded-2xl border-2 text-center font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        billWho === "SELF"
                          ? "border-amber-600 bg-amber-50 text-amber-950 shadow-sm"
                          : "border-stone-200 bg-stone-50/50 text-stone-600 hover:border-stone-300"
                      }`}
                    >
                      <User className="size-4 text-amber-600" />
                      Bill Sendiri
                    </button>

                    <button
                      type="button"
                      onClick={() => setBillWho("JOIN")}
                      className={`p-3 rounded-2xl border-2 text-center font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        billWho === "JOIN"
                          ? "border-amber-600 bg-amber-50 text-amber-950 shadow-sm"
                          : "border-stone-200 bg-stone-50/50 text-stone-600 hover:border-stone-300"
                      }`}
                    >
                      <Users className="size-4 text-amber-600" />
                      Gabung Bill Teman
                    </button>
                  </div>

                  {/* Input Kode Bill Teman jika pilih Gabung */}
                  {billWho === "JOIN" && (
                    <div className="mt-2 p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 flex flex-col gap-2.5">
                      <p className="text-xs font-semibold text-amber-950">
                        Masukkan 4 Karakter Kode Bill Teman Anda (misal: BILL-A3X):
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={billCodeInput}
                          onChange={(e) => setBillCodeInput(e.target.value.toUpperCase())}
                          placeholder="BILL-XXXX"
                          className="flex-1 px-3 py-2 rounded-xl bg-white border border-amber-300 font-mono font-bold text-sm text-center uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-amber-600"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyBill}
                          disabled={checkingBill || !billCodeInput.trim()}
                          className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs transition disabled:opacity-50 flex items-center gap-1.5"
                        >
                          {checkingBill ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            "Cek Kode"
                          )}
                        </button>
                      </div>

                      {verifiedBill && (
                        <div className="p-2.5 rounded-xl bg-emerald-100/80 border border-emerald-300 text-emerald-900 text-xs flex items-center gap-2">
                          <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                          <span>
                            Terhubung ke: <strong>{verifiedBill.customer_name}</strong> ({verifiedBill.bill_code})
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!name.trim() || (orderType === "DINE_IN" && billWho === "JOIN" && !verifiedBill)}
            className="w-full mt-2 py-3.5 px-6 bg-[#2B080B] hover:bg-[#3C0A0D] text-white font-bold text-sm sm:text-base rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>Mulai Pilih Menu</span>
            <ArrowRight className="size-4" />
          </button>
        </form>
      </motion.div>
    </main>
  );
};

export default CustomerPage;
