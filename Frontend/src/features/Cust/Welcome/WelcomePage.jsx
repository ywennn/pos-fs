
import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router-dom";
import Text from "./components/text";
import CloudOrnaments from "./components/cloud";
import BottomWave from "./components/bottom-wave";
import "./WelcomePage.css";

function WelcomePage() {
  const navigate = useNavigate();
  const [isActive, setIsActive] = useState(true);

  const handleStart = () => {
    setIsActive(false);
  };

  return (
    <main className="w-full h-screen relative overflow-hidden bg-[#FCCD7F]">
      <AnimatePresence
        mode="wait"
        onExitComplete={() => navigate("/customer")}
      >
        {isActive && (
          <motion.section
            key="welcome"
            className="relative flex items-center justify-center h-full space-y-6"
            initial={{ opacity: 1 }}
            exit={{
              opacity: 0,
              scale: 0.95,
              transition: {
                duration: 0.8,
                ease: "easeInOut",
              },
            }}
          >
            <CloudOrnaments />
            <Text onStart={handleStart} />
            <BottomWave />
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}

export default WelcomePage;
