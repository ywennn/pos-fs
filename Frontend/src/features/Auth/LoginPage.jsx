import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { getErrorMessage } from "@/lib/get-error-message";
import { useAuthStore } from "@/stores/useAuthStore";
import CardLogin from "./components/card";

const ROLE_HOME = {
  ADMIN: "/admin",
  CASHIER: "/pos",
};

function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [serverError, setServerError] = useState(null);

  const handleLogin = async (values) => {
    setServerError(null);
    try {
      const user = await login(values);
      navigate(ROLE_HOME[user.role] ?? "/welcome", { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-sand p-4">
      <CardLogin onSubmit={handleLogin} serverError={serverError} />
    </main>
  );
}

export default LoginPage;