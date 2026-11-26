import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/useAuthStore";
import { ordersApi, paymentsApi, billsApi } from "@/api";
import { toast } from "sonner";
import {
  LogOut,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Banknote,
  QrCode,
  ShoppingBag,
  ChevronRight,
  Loader2,
  Coffee,
  Receipt,
  ArrowLeft,
  CreditCard,
  AlertCircle,
  UtensilsCrossed,
  Layers,
  Merge,
} from "lucide-react";

const fmt = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
});

const STATUS_CONFIG = {
  PENDING: {
    label: "Menunggu",
    color: "bg-amber-100 text-amber-800 border-amber-300",
    icon: Clock,
  },
  PAID: {
    label: "Terbayar",
    color: "bg-emerald-100 text-emerald-800 border-emerald-300",
    icon: CheckCircle2,
  },
  PROCESSING: {
    label: "Diproses",
    color: "bg-blue-100 text-blue-800 border-blue-300",
    icon: Coffee,
  },
  COMPLETED: {
    label: "Selesai",
    color: "bg-stone-100 text-stone-600 border-stone-300",
    icon: CheckCircle2,
  },
  CANCELLED: {
    label: "Dibatalkan",
    color: "bg-red-100 text-red-700 border-red-300",
    icon: XCircle,
  },
};

const PAYMENT_STATUS_CONFIG = {
  PENDING: { label: "Menunggu Bayar", color: "text-amber-600" },
  PENDING_CONFIRMATION: { label: "Menunggu Konfirmasi Kasir", color: "text-orange-600" },
  PAID: { label: "Lunas", color: "text-emerald-600" },
  EXPIRED: { label: "Kedaluwarsa", color: "text-red-600" },
  FAILED: { label: "Gagal", color: "text-red-600" },
};

export default function CashierDashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  // Tab State: 'PENDING' | 'OPEN_BILLS' | 'PAID' | 'ALL'
  const [activeTab, setActiveTab] = useState("PENDING");

  // Orders State
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);

  // Open Bills State
  const [bills, setBills] = useState([]);
  const [selectedBill, setSelectedBill] = useState(null);
  const [mergeSelectedIds, setMergeSelectedIds] = useState([]);
  const [merging, setMerging] = useState(false);

  // Loading & Action States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [amountTendered, setAmountTendered] = useState("");
  const [detailLoading, setDetailLoading] = useState(false);

  const prevOrderCountRef = useRef(0);

  // ─── Fetch Orders & Bills ───
  const fetchData = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        else setRefreshing(true);

        if (activeTab === "OPEN_BILLS") {
          const billsData = await billsApi.getAllBills({ status: "OPEN" });
          setBills(billsData);
        } else {
          const statusFilter = activeTab === "ALL" ? undefined : activeTab;
          const data = await ordersApi.getAllOrders({ status: statusFilter, limit: 50 });
          setOrders(data);

          if (silent && data.length > prevOrderCountRef.current) {
            const diff = data.length - prevOrderCountRef.current;
            toast.info(`${diff} pesanan baru masuk!`, { icon: "🔔" });
          }
          prevOrderCountRef.current = data.length;
        }
      } catch (err) {
        if (!silent) toast.error("Gagal memuat data kasir");
        console.error(err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeTab]
  );

  useEffect(() => {
    let isCancelled = false;

    async function loadInitial() {
      try {
        if (activeTab === "OPEN_BILLS") {
          const billsData = await billsApi.getAllBills({ status: "OPEN" });
          if (!isCancelled) setBills(billsData);
        } else {
          const statusFilter = activeTab === "ALL" ? undefined : activeTab;
          const data = await ordersApi.getAllOrders({ status: statusFilter, limit: 50 });
          if (!isCancelled) {
            setOrders(data);
            prevOrderCountRef.current = data.length;
          }
        }
      } catch (err) {
        if (!isCancelled) {
          toast.error("Gagal memuat data kasir");
          console.error(err);
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }

    loadInitial();

    return () => {
      isCancelled = true;
    };
  }, [activeTab]);

  // Auto-refresh setiap 5 detik
  useEffect(() => {
    const timer = setInterval(() => {
      fetchData(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [fetchData]);

  // ─── Select Order & Fetch Payment ───
  const handleSelectOrder = useCallback(async (order) => {
    setSelectedOrder(order);
    setSelectedPayment(null);
    setSelectedBill(null);
    setAmountTendered("");
    setDetailLoading(true);

    try {
      const fullOrder = await ordersApi.getOrderById(order.id);
      setSelectedOrder(fullOrder);

      const payment = await paymentsApi.getPaymentByOrderId(order.id);
      setSelectedPayment(payment);
    } catch {
      // Payment belum ada
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // ─── Select Bill ───
  const handleSelectBill = useCallback(async (bill) => {
    setSelectedBill(bill);
    setSelectedOrder(null);
    setSelectedPayment(null);
    setAmountTendered("");
    setDetailLoading(true);

    try {
      const fullBill = await billsApi.getBillById(bill.id);
      setSelectedBill(fullBill);
    } catch (err) {
      console.error(err);
      toast.error("Gagal memuat detail bill");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // ─── Konfirmasi Pembayaran (Cash atau QRIS) ───
  const handleConfirmPayment = async () => {
    if (!selectedPayment) return;

    const isCash = selectedPayment.payment_method === "CASH";
    const tendered = isCash && amountTendered ? Number(amountTendered) : Number(selectedPayment.amount);

    if (isCash && tendered < Number(selectedPayment.amount)) {
      toast.error("Uang yang diterima kurang dari total tagihan!");
      return;
    }

    try {
      setConfirming(true);
      await paymentsApi.confirmCashPayment(selectedPayment.id, tendered);

      const change = isCash ? tendered - Number(selectedPayment.amount) : 0;
      toast.success(
        isCash && change > 0
          ? `Pembayaran Tunai Lunas! Kembalian: ${fmt.format(change)}`
          : `Pembayaran ${selectedPayment.payment_method} Berhasil Dikonfirmasi!`
      );

      setSelectedPayment((prev) => ({ ...prev, payment_status: "PAID" }));
      setSelectedOrder((prev) => ({ ...prev, status: "PAID" }));
      fetchData(true);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal mengkonfirmasi pembayaran");
    } finally {
      setConfirming(false);
    }
  };

  // ─── Tutup Bill / Bayar Bill (Open Bill) ───
  const handleCloseBill = async (billId) => {
    try {
      setConfirming(true);
      await billsApi.closeBill(billId, { status: "PAID" });
      toast.success("Bill berhasil ditutup dan ditandai LUNAS!");
      setSelectedBill(null);
      fetchData(true);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal menutup bill");
    } finally {
      setConfirming(false);
    }
  };

  // ─── Gabungkan Bill (Merge Bill) ───
  const handleMergeBills = async () => {
    if (mergeSelectedIds.length < 2) {
      toast.error("Pilih minimal 2 bill untuk digabungkan!");
      return;
    }

    const [targetId, ...sourceIds] = mergeSelectedIds;

    try {
      setMerging(true);
      await billsApi.mergeBills({
        targetBillId: targetId,
        sourceBillIds: sourceIds,
      });

      toast.success("Bill berhasil digabungkan!");
      setMergeSelectedIds([]);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal menggabungkan bill");
    } finally {
      setMerging(false);
    }
  };

  // ─── Update Order Status ───
  const handleUpdateStatus = async (status) => {
    if (!selectedOrder) return;
    try {
      const updated = await ordersApi.updateOrderStatus(selectedOrder.id, status);
      toast.success(`Status pesanan diubah ke "${STATUS_CONFIG[status]?.label || status}"`);
      setSelectedOrder(updated);
      fetchData(true);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Gagal memperbarui status");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  // Quick amount buttons untuk kasir
  const quickAmounts = selectedPayment
    ? [
        Number(selectedPayment.amount),
        Math.ceil(Number(selectedPayment.amount) / 10000) * 10000,
        Math.ceil(Number(selectedPayment.amount) / 50000) * 50000,
        100000,
      ].filter((v, i, arr) => arr.indexOf(v) === i && v >= Number(selectedPayment.amount))
    : [];

  return (
    <main className="h-screen flex flex-col bg-stone-100 overflow-hidden font-sans">
      {/* ═══════════ TOP BAR KASIR ═══════════ */}
      <header className="bg-white border-b border-stone-200 px-5 py-3 flex items-center justify-between shrink-0 shadow-xs z-10">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-2xl bg-amber-600 text-white flex items-center justify-center font-bold">
            KA
          </div>
          <div>
            <h1 className="text-base font-extrabold text-stone-900 leading-tight">
              POS Kasir — Kedai Asoka
            </h1>
            <p className="text-xs text-stone-500">
              Kasir: <strong>{user?.name || "Kasir"}</strong> • Shift Aktif
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchData()}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition cursor-pointer"
          >
            <LogOut className="size-3.5" />
            Keluar
          </button>
        </div>
      </header>

      {/* ═══════════ MAIN WORKSPACE ═══════════ */}
      <div className="flex flex-1 overflow-hidden">
        {/* ─── LEFT PANEL: LIST ORDERS / BILLS ─── */}
        <aside className="w-[430px] bg-white border-r border-stone-200 flex flex-col shrink-0">
          {/* Tabs Navigasi Kasir */}
          <div className="flex border-b border-stone-200 shrink-0 bg-stone-50/50">
            {[
              { key: "PENDING", label: "Menunggu Bayar", icon: Clock },
              { key: "OPEN_BILLS", label: "Open Bills", icon: Layers },
              { key: "PAID", label: "Lunas / Dapur", icon: CheckCircle2 },
              { key: "ALL", label: "Semua", icon: ShoppingBag },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => {
                  setActiveTab(key);
                  setSelectedOrder(null);
                  setSelectedBill(null);
                  setSelectedPayment(null);
                }}
                className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 text-xs font-bold border-b-2 transition cursor-pointer ${
                  activeTab === key
                    ? "border-amber-600 text-amber-900 bg-amber-50/60"
                    : "border-transparent text-stone-500 hover:text-stone-800 hover:bg-stone-50"
                }`}
              >
                <Icon className="size-4" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* LIST KONTEN TAB */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center h-48">
                <Loader2 className="size-7 animate-spin text-amber-600" />
              </div>
            ) : activeTab === "OPEN_BILLS" ? (
              // ─── TAMPILAN TAB OPEN BILLS ───
              bills.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-stone-400 gap-2">
                  <Layers className="size-9 opacity-40" />
                  <p className="text-xs">Tidak ada Open Bill yang aktif</p>
                </div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {bills.map((bill) => {
                    const isSelected = selectedBill?.id === bill.id;
                    const isChecked = mergeSelectedIds.includes(bill.id);

                    return (
                      <div
                        key={bill.id}
                        className={`w-full px-4 py-3.5 flex items-center gap-3 transition hover:bg-amber-50/50 ${
                          isSelected ? "bg-amber-50 border-l-4 border-amber-600" : "border-l-4 border-transparent"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setMergeSelectedIds([...mergeSelectedIds, bill.id]);
                            } else {
                              setMergeSelectedIds(mergeSelectedIds.filter((id) => id !== bill.id));
                            }
                          }}
                          className="size-4 accent-amber-600 rounded cursor-pointer"
                          title="Pilih untuk Merge Bill"
                        />

                        <button
                          onClick={() => handleSelectBill(bill)}
                          className="flex-1 text-left min-w-0 cursor-pointer"
                        >
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="font-mono font-black text-xs text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded">
                              {bill.bill_code}
                            </span>
                            <span className="font-bold text-sm text-stone-900 truncate">
                              {bill.customer_name}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-stone-500">
                            <span>{bill.total_orders || 0} Pesanan</span>
                            <span>•</span>
                            <span>
                              {new Date(bill.opened_at).toLocaleTimeString("id-ID", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        </button>

                        <div className="text-right shrink-0">
                          <p className="font-extrabold text-sm text-stone-900">
                            {fmt.format(Number(bill.current_total || bill.total_amount || 0))}
                          </p>
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-full">
                            Aktif
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Tombol Merge Bar */}
                  {mergeSelectedIds.length >= 2 && (
                    <div className="sticky bottom-0 bg-white border-t border-amber-200 p-3 shadow-lg">
                      <button
                        onClick={handleMergeBills}
                        disabled={merging}
                        className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Merge className="size-4" />
                        <span>Gabungkan ({mergeSelectedIds.length}) Bill Terpilih</span>
                      </button>
                    </div>
                  )}
                </div>
              )
            ) : (
              // ─── TAMPILAN TAB ORDERS (Pending / Paid / All) ───
              orders.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-stone-400 gap-2">
                  <Receipt className="size-9 opacity-40" />
                  <p className="text-xs">Tidak ada pesanan</p>
                </div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {orders.map((order) => {
                    const sc = STATUS_CONFIG[order.status] || STATUS_CONFIG.PENDING;
                    const isSelected = selectedOrder?.id === order.id;

                    return (
                      <button
                        key={order.id}
                        onClick={() => handleSelectOrder(order)}
                        className={`w-full text-left px-4 py-3.5 flex items-center gap-3 transition hover:bg-amber-50/50 cursor-pointer ${
                          isSelected
                            ? "bg-amber-50 border-l-4 border-amber-600"
                            : "border-l-4 border-transparent"
                        }`}
                      >
                        {/* Queue Badge */}
                        <div className="size-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-black text-xs shrink-0">
                          #{order.queue_number || 1}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="font-bold text-sm text-stone-900 truncate">
                              {order.customer_name || "Pelanggan"}
                            </span>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${sc.color}`}>
                              {sc.label}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-stone-500">
                            <span className="font-mono text-[11px] text-stone-400">
                              {order.order_number}
                            </span>
                            {order.bill_code && (
                              <>
                                <span>•</span>
                                <span className="font-mono font-bold text-amber-800">
                                  {order.bill_code}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="font-extrabold text-sm text-stone-900">
                            {fmt.format(Number(order.total_amount))}
                          </p>
                          <p className="text-[10px] text-stone-400">
                            {new Date(order.created_at).toLocaleTimeString("id-ID", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>

                        <ChevronRight className="size-4 text-stone-300 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )
            )}
          </div>
        </aside>

        {/* ─── RIGHT PANEL: DETAIL ORDER / BILL WORKSPACE ─── */}
        <section className="flex-1 flex flex-col overflow-hidden bg-stone-50">
          {!selectedOrder && !selectedBill ? (
            <div className="flex-1 flex flex-col items-center justify-center text-stone-400 gap-3">
              <ArrowLeft className="size-10 opacity-30" />
              <p className="text-base font-bold text-stone-600">Pilih Pesanan atau Open Bill</p>
              <p className="text-xs text-stone-400">
                Klik salah satu antrian di sebelah kiri untuk melihat rincian & konfirmasi pembayaran.
              </p>
            </div>
          ) : detailLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="size-8 animate-spin text-amber-600" />
            </div>
          ) : selectedBill ? (
            // ================= DETAIL OPEN BILL =================
            <div className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto w-full flex flex-col gap-5">
              {/* Header Bill */}
              <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-xs flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-sm text-amber-900 bg-amber-100 px-2 py-0.5 rounded-lg">
                      {selectedBill.bill_code}
                    </span>
                    <h2 className="text-xl font-black text-stone-900">
                      Bill: {selectedBill.customer_name}
                    </h2>
                  </div>
                  <p className="text-xs text-stone-500 mt-1">
                    Dibuka pada: {new Date(selectedBill.opened_at).toLocaleString("id-ID")}
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-xs text-stone-500">Total Akumulasi</span>
                  <p className="text-2xl font-black text-amber-900">
                    {fmt.format(Number(selectedBill.total_amount || 0))}
                  </p>
                </div>
              </div>

              {/* Daftar Order di Dalam Bill Ini */}
              <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-xs flex flex-col gap-4">
                <h3 className="font-bold text-sm text-stone-900 flex items-center gap-2">
                  <Layers className="size-4 text-amber-600" />
                  Rincian Pesanan ({selectedBill.orders?.length || 0})
                </h3>

                <div className="divide-y divide-stone-100">
                  {(selectedBill.orders || []).map((ord) => (
                    <div key={ord.id} className="py-3 flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-stone-800">
                          #{ord.order_number} ({ord.customer_name})
                        </span>
                        <span className="font-bold text-xs text-stone-900">
                          {fmt.format(Number(ord.total_amount))}
                        </span>
                      </div>
                      <div className="text-xs text-stone-500 pl-2 border-l-2 border-amber-200 flex flex-col gap-1">
                        {(ord.items || []).map((it) => (
                          <div key={it.id} className="flex justify-between">
                            <span>
                              {it.quantity}× {it.product_name}
                            </span>
                            <span>{fmt.format(Number(it.subtotal))}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tombol Tutup / Bayar Bill */}
              <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-xs flex items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-sm text-stone-900">Selesaikan & Lunas Bill</h4>
                  <p className="text-xs text-stone-500">
                    Klik tombol di samping jika tamu telah menyelesaikan pembayaran di kasir.
                  </p>
                </div>

                <button
                  onClick={() => handleCloseBill(selectedBill.id)}
                  disabled={confirming}
                  className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {confirming ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                  <span>Tandai Lunas & Tutup Bill</span>
                </button>
              </div>
            </div>
          ) : (
            // ================= DETAIL ORDER BIASA =================
            <div className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto w-full flex flex-col gap-5">
              {/* Header Order */}
              <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-xs flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-xl bg-amber-600 text-white font-black text-xs">
                      Antrian #{selectedOrder.queue_number || 1}
                    </span>
                    <h2 className="text-lg font-black text-stone-900">
                      {selectedOrder.customer_name || "Pelanggan"}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5 text-xs text-stone-500">
                    <span className="font-mono text-stone-600 font-bold">
                      {selectedOrder.order_number}
                    </span>
                    <span>•</span>
                    <span>
                      {selectedOrder.order_type === "DINE_IN" ? "🍽️ Dine-in" : "🥤 Takeaway"}
                    </span>
                    {selectedOrder.bill_code && (
                      <>
                        <span>•</span>
                        <span className="font-mono font-bold text-amber-800">
                          Bill: {selectedOrder.bill_code}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {(() => {
                  const sc = STATUS_CONFIG[selectedOrder.status] || STATUS_CONFIG.PENDING;
                  return (
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border ${sc.color}`}>
                      {sc.label}
                    </span>
                  );
                })()}
              </div>

              {/* Rincian Menu Pesanan */}
              <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-xs flex flex-col gap-3">
                <h3 className="font-bold text-xs text-stone-900 uppercase tracking-wider flex items-center gap-1.5">
                  <UtensilsCrossed className="size-4 text-amber-600" />
                  Menu yang Dipesan
                </h3>

                <div className="divide-y divide-stone-100">
                  {(selectedOrder.items || []).map((item) => (
                    <div key={item.id} className="py-2.5 flex justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-xs text-stone-900">
                          {item.quantity}× {item.product_name}
                        </p>
                        {item.options && item.options.length > 0 && (
                          <p className="text-[11px] text-stone-400 mt-0.5">
                            {item.options.filter((o) => o.id).map((o) => o.option_value_name).join(", ")}
                          </p>
                        )}
                        {item.notes && (
                          <p className="text-[11px] text-amber-800 italic mt-0.5">
                            📝 {item.notes}
                          </p>
                        )}
                      </div>
                      <span className="font-bold text-xs text-stone-900">
                        {fmt.format(Number(item.subtotal))}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-stone-200 pt-3 flex justify-between items-baseline font-bold">
                  <span className="text-xs text-stone-600">Total Tagihan</span>
                  <span className="text-xl font-black text-amber-900">
                    {fmt.format(Number(selectedOrder.total_amount))}
                  </span>
                </div>
              </div>

              {/* Box Pembayaran & Konfirmasi Kasir */}
              <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-xs flex flex-col gap-4">
                <h3 className="font-bold text-xs text-stone-900 uppercase tracking-wider flex items-center gap-1.5">
                  <CreditCard className="size-4 text-amber-600" />
                  Status & Konfirmasi Pembayaran
                </h3>

                {selectedPayment ? (
                  <div className="flex flex-col gap-4">
                    <div className="grid grid-cols-2 gap-3 text-xs bg-stone-50 p-3.5 rounded-2xl border border-stone-200">
                      <div>
                        <span className="text-stone-500">Metode Bayar:</span>
                        <p className="font-bold text-stone-900 mt-0.5 flex items-center gap-1">
                          {selectedPayment.payment_method === "QRIS" ? (
                            <QrCode className="size-3.5 text-purple-600" />
                          ) : (
                            <Banknote className="size-3.5 text-emerald-600" />
                          )}
                          {selectedPayment.payment_method === "QRIS" ? "QRIS Statis Kedai" : "Uang Tunai (Cash)"}
                        </p>
                      </div>
                      <div>
                        <span className="text-stone-500">Status Pembayaran:</span>
                        <p className={`font-bold mt-0.5 ${PAYMENT_STATUS_CONFIG[selectedPayment.payment_status]?.color}`}>
                          {PAYMENT_STATUS_CONFIG[selectedPayment.payment_status]?.label || selectedPayment.payment_status}
                        </p>
                      </div>
                    </div>

                    {/* Jika Menunggu Konfirmasi (Baik Cash maupun QRIS Statis) */}
                    {["PENDING", "PENDING_CONFIRMATION"].includes(selectedPayment.payment_status) && (
                      <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 flex flex-col gap-3">
                        <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                          <AlertCircle className="size-4 text-amber-600 shrink-0" />
                          <span>
                            {selectedPayment.payment_method === "QRIS"
                              ? "Periksa bukti transfer QRIS pelanggan lalu konfirmasi:"
                              : "Hitung uang tunai yang diserahkan pelanggan:"}
                          </span>
                        </div>

                        {/* Jika Tunai: Kalkulator Uang Pas & Kembalian */}
                        {selectedPayment.payment_method === "CASH" && (
                          <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap gap-1.5">
                              {quickAmounts.map((val) => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => setAmountTendered(String(val))}
                                  className={`px-2.5 py-1 text-xs rounded-lg border font-bold transition cursor-pointer ${
                                    amountTendered === String(val)
                                      ? "bg-amber-600 text-white border-amber-600"
                                      : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
                                  }`}
                                >
                                  {fmt.format(val)}
                                </button>
                              ))}
                            </div>

                            <input
                              type="number"
                              value={amountTendered}
                              onChange={(e) => setAmountTendered(e.target.value)}
                              placeholder={`Nominal diterima (min. ${fmt.format(Number(selectedPayment.amount))})`}
                              className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-amber-500"
                            />

                            {amountTendered && Number(amountTendered) >= Number(selectedPayment.amount) && (
                              <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-900 font-bold text-xs flex justify-between">
                                <span>Kembalian Uang Tunai:</span>
                                <span>{fmt.format(Number(amountTendered) - Number(selectedPayment.amount))}</span>
                              </div>
                            )}
                          </div>
                        )}

                        <button
                          onClick={handleConfirmPayment}
                          disabled={confirming}
                          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          {confirming ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                          <span>
                            {selectedPayment.payment_method === "QRIS"
                              ? "✅ Verifikasi QRIS Lunas"
                              : "✅ Konfirmasi Uang Diterima (LUNAS)"}
                          </span>
                        </button>
                      </div>
                    )}

                    {selectedPayment.payment_status === "PAID" && (
                      <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
                        <CheckCircle2 className="size-4 text-emerald-600" />
                        <span>Pembayaran sudah lunas diverifikasi.</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-stone-400 text-center py-4">
                    Belum ada sesi pembayaran dibuat untuk pesanan ini.
                  </p>
                )}
              </div>

              {/* Status Pesanan Dapur */}
              {selectedOrder.status !== "COMPLETED" && selectedOrder.status !== "CANCELLED" && (
                <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-xs flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-stone-900 uppercase">Update Status Dapur</h4>
                    <p className="text-xs text-stone-500">Ubah progress racikan menu ini:</p>
                  </div>
                  <div className="flex gap-2">
                    {selectedOrder.status === "PAID" && (
                      <button
                        onClick={() => handleUpdateStatus("PROCESSING")}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Coffee className="size-3.5" />
                        <span>Mulai Buat</span>
                      </button>
                    )}
                    {(selectedOrder.status === "PAID" || selectedOrder.status === "PROCESSING") && (
                      <button
                        onClick={() => handleUpdateStatus("COMPLETED")}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="size-3.5" />
                        <span>Pesanan Siap / Selesai</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
