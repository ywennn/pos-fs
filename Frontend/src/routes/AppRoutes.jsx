
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "../stores/useAuthStore";

import WelcomePage from "../features/Cust/Welcome/WelcomePage";
import CustomerPage from "../features/Cust/Customer/CustomerPage";
import CatalogPage from "../features/Cust/Catalog/CatalogPage";
import DetailProductPage from "../features/Cust/DetailProduct/DetailProduct";
import CartPage from "../features/Cust/Cart/CartPage";
import PaymentPage from "../features/Cust/Payment/PaymentPage";
import LoginPage from "../features/Auth/LoginPage";
import AdminDashboard from "../features/Admin/AdminDashboard";
import CashierDashboard from "../features/Kasir/CashierDashboard";
import CreateProducts from "@/features/Admin/CreateProducts";

function ProtectedRoute({ children, allowedRoles }) {
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/welcome" replace />;
  }

  return children;
}
const ROLE_HOME = {
  ADMIN: "/admin",
  CASHIER: "/pos",
};

function GuestRoute({ children }) {
  const user = useAuthStore((s) => s.user);

  if (user) {
    return <Navigate to={ROLE_HOME[user.role] ?? "/welcome"} replace />;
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

  
      <Route
  path="/login"
  element={
    <GuestRoute>
      <LoginPage />
    </GuestRoute>
  }
/>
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
      <Route
        path="/admin/products"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <CreateProducts />
          </ProtectedRoute>
        }
      />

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
