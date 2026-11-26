import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useCustomerStore = create(
  persist(
    (set) => ({
      name: "",
      orderType: "DINE_IN", // DINE_IN | TAKEAWAY
      billingMode: "DIRECT", // DIRECT (Bayar Langsung) | OPEN_BILL (Bayar Nanti)
      billWho: "SELF", // SELF (Bill Sendiri) | JOIN (Gabung Bill Teman)
      billCode: "",
      activeBill: null,

      setName: (name) => set({ name }),
      setOrderType: (orderType) => set({ orderType }),
      setBillingMode: (billingMode) => set({ billingMode }),
      setBillWho: (billWho) => set({ billWho }),
      setBillCode: (billCode) => set({ billCode }),
      setActiveBill: (activeBill) => set({ activeBill }),

      setCustomerSession: (sessionData) =>
        set((state) => ({ ...state, ...sessionData })),

      clearCustomerSession: () =>
        set({
          name: "",
          orderType: "DINE_IN",
          billingMode: "DIRECT",
          billWho: "SELF",
          billCode: "",
          activeBill: null,
        }),

      // Backward compatibility alias
      clearName: () =>
        set({
          name: "",
          orderType: "DINE_IN",
          billingMode: "DIRECT",
          billWho: "SELF",
          billCode: "",
          activeBill: null,
        }),
    }),
    { name: "customer-storage" }
  )
);
