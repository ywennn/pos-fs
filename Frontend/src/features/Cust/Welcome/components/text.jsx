import { motion } from "motion/react";

const container = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.2,
    },
  },
  // Efek transisi keluar untuk kontainer teks
  exit: {
    transition: {
      staggerChildren: 0.05, // Elemen dalam teks ikut keluar berurutan dengan cepat
      staggerDirection: -1,  // Menghilang dari bawah (tombol duluan) ke atas
    }
  }
};

const item = {
  hidden: {
    opacity: 0,
    y: 35,
    filter: "blur(8px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
    },
  },
  // EXIT ANIMATION: Teks bergeser ke atas (-35), memudar, dan ngeblur kembali
  exit: {
    opacity: 0,
    y: -35,
    filter: "blur(8px)",
    transition: {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

function Text({ onStart }) {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      exit="exit" // Menghubungkan trigger exit AnimatePresence ke anak-anaknya
      className="flex flex-col items-center justify-center h-full space-y-4 md:space-y-5 lg:space-y-6 px-4"
    >
      <motion.h1
        variants={item}
        className="font-heading text-3xl md:text-5xl lg:text-6xl font-bold text-[#2B080B] text-center"
      >
        SUGENG RAWUH
      </motion.h1>

      <motion.h2
        variants={item}
        className="font-heading text-xl md:text-3xl lg:text-4xl font-bold tracking-[0.2em] text-[#2B080B] text-center"
      >
        KEDAI ASOKA
      </motion.h2>

      <motion.p
        variants={item}
        className="font-body w-[85%] md:w-[60%] lg:w-[40%] text-[11px] md:text-xs text-center leading-relaxed text-[#2B080B]"
      >
        Nikmati kehangatan dalam setiap sajian. Perpaduan cita rasa,
        kenyamanan, dan keindahan budaya dalam satu pengalaman.
      </motion.p>

      {/* Button */}
      <motion.button
        type="button"
        variants={item}
        onClick={onStart} 
        whileHover={{
          scale: 1.06,
          filter: "drop-shadow(0px 0px 10px rgba(197,138,50,0.5))",
        }}
        whileTap={{ scale: 0.95 }}
        className="relative flex items-center justify-center w-[200px] h-[60px] md:w-[240px] md:h-[70px] lg:w-[260px] lg:h-[75px] cursor-pointer bg-transparent border-none mt-2"
      >
        <img
          src="/src/assets/button-frame.svg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none"
        />

        <span className="relative z-10 text-xs md:text-sm font-bold uppercase tracking-[2px] text-[#FCCD7F]">
          Mulai Pesan
        </span>   
      </motion.button>
    </motion.div>
  );
}

export default Text;
