import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { authApi } from "../api";

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,

      login: async ({ email, password }) => {
        const res = await authApi.login({ email, password });
        const user = res.data?.user ?? null;
        if (!user) throw new Error("Respons login tidak valid");
        set({ user });
        return user;
      },

      logout: async () => {
        try {
          await authApi.logout();
        } finally {
          set({ user: null });
        }
      },

      clearSession: () => set({ user: null }),
    }),
    {
      name: "auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user }), 
    }
  )
);

export const selectIsAuthenticated = (state) => Boolean(state.user);