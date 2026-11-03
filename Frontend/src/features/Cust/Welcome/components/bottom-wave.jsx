
import { motion } from "motion/react";

function BottomWave() {
  return (
    <motion.div
      initial={{ y: 120, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 1, ease: "easeOut" }}
      exit={{ y: "100%", opacity: 0, scale: 1.5, transition: { duration: 0.8, ease: "easeIn" } }}
      className="absolute bottom-0 left-0 w-full h-64 pointer-events-none overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-t from-[#2B080B] via-[#2B080B]/40 to-transparent" />

      <img
        src="src/assets/bottom-wave.png"
        alt=""
        className="absolute bottom-0 left-0 w-full h-full object-cover object-bottom pointer-events-none"
      />
    </motion.div>
  );
}

export default BottomWave;
