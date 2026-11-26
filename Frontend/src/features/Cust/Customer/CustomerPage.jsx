import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCustomerStore } from "@/stores/useCustomer";
import { toast } from "sonner";
import { ordersApi } from "@/api";
import { motion } from "motion/react";

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import SearchCustomer from "./components/SearchCustomer";

const CustomerPage = () => {
  const navigate = useNavigate();
  const setCustomerSession = useCustomerStore((s) => s.setCustomerSession);

  const [name, setName] = useState("");
  const [listName, setListName] = useState([]);

  useEffect(() => {
    async function fetchNames() {
      try {
        const res = await ordersApi.getCustomerSuggestions(name);
        setListName(res || []);
      } catch (err) {
        console.warn("Gagal mengambil nama:", err);
      }
    }
    fetchNames();
  }, [name]);

  const handleStartOrder = (e) => {
    e?.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      toast.error("Silakan masukkan nama Anda");
      return;
    }

    setCustomerSession({ name: cleanName });
    navigate("/catalog");
  };

  // Variasi animasi gambar garis
  const drawLine = {
    hidden: { pathLength: 0, opacity: 0 },
    visible: {
      pathLength: 1,
      opacity: 1,
      transition: { pathLength: { duration: 1, ease: "easeInOut" }, opacity: { duration: 0.2 } },
    },
  };

  return (
    <main className="w-full min-h-screen bg-[#FDFBF7] text-[#2B080B] flex items-center justify-center p-4 relative overflow-hidden">
      
      <div
        className="relative w-full max-w-md p-4 "
      >
        {/* Card Utama di Dalam Bingkai */}
        <Card className="backdrop-blur-sm relative z-10">
          <CardHeader className="flex items-center justify-center pb-2 pt-6">
            <CardTitle className="text-xl font-heading text-center text-[#2B080B]">
              Silakan Masukkan Nama Anda
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pb-2">
            <form onSubmit={handleStartOrder}>
              <SearchCustomer
                value={name}
                names={listName}
                onChange={setName}
                onSelectName={setName}
              />
            </form>
          </CardContent>
          <CardFooter className="pt-3 pb-6">
            <motion.div whileTap={{ scale: 0.97 }} className="w-full">
              <Button
                className="w-full h-11 text-base font-semibold tracking-wider uppercase rounded-xl bg-[#2B080B] text-[#FCCD7F] hover:bg-[#3C0A0D] border border-[#C58A32]/40 shadow-md transition-colors"
                onClick={handleStartOrder}
              >
                Lanjutkan
              </Button>
            </motion.div>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
};

export default CustomerPage;