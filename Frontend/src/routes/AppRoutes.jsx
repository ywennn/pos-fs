
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "../stores/useAuthStore";

import WelcomePage from "../features/Cust/Welcome/WelcomePage";
import CustomerPage from "../features/Cust/Customer/CustomerPage";
import CatalogPage from "../features/Cust/Catalog/CatalogPage";
import DetailProductPage from "../features/Cust/DetailProduct/DetailProduct";
import CartPage from "../features/Cust/Cart/CartPage";
import PaymentPage from "../features/Cust/Payment/PaymentPage";

// Protected Route
function ProtectedRoute({ children, allowedRoles }) {
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/welcome" replace />;
  }

  return children;
}

export default function AppRoutes() {
  return (
    <Routes>

      {/* Welcome */}
      <Route
        path="/welcome"
        element={<WelcomePage />}
      />

      {/* Customer Information */}
      <Route
        path="/customer"
        element={<CustomerPage />}
      />

      {/* Product Catalog */}
      <Route
        path="/catalog"
        element={<CatalogPage />}
      />

      {/* Product Detail */}
      <Route
        path="/products/:productId"
        element={<DetailProductPage />}
      />

      {/* Shopping Cart */}
      <Route
        path="/cart"
        element={<CartPage />}
      />

      {/* QRIS Payment */}
      <Route
        path="/payment/:orderId"
        element={<PaymentPage />}
      />

      {/* ==============================
          CASHIER & ADMIN
          Tambahkan ketika halaman tersedia
      ============================== */}

      {/*
      <Route
        path="/pos"
        element={
          <ProtectedRoute allowedRoles={["CASHIER"]}>
            <CashierDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      */}

      {/* Default Route */}
      <Route
        path="/"
        element={<Navigate to="/welcome" replace />}
      />

      {/* Fallback */}
      <Route
        path="*"
        element={<Navigate to="/welcome" replace />}
      />
    </Routes>
  );
}
