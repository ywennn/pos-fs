import { motion } from "motion/react";

export default function JavaneseFrame({ children, className = "" }) {
  const drawLine = {
    hidden: { pathLength: 0, opacity: 0 },
    visible: {
      pathLength: 1,
      opacity: 1,
      transition: {
        pathLength: { duration: 1.2, ease: "easeInOut" },
        opacity: { duration: 0.3 },
      },
    },
  };

  return (
    <div className={`relative p-5 sm:p-7 ${className}`}>
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        xmlns="http://www.w3.org/2000/svg"
      >
        <motion.rect
          x="12"
          y="12"
          width="calc(100% - 24px)"
          height="calc(100% - 24px)"
          rx="18"
          fill="none"
          stroke="#C58A32"
          strokeWidth="1.2"
          strokeDasharray="4 2"
          initial="hidden"
          animate="visible"
          variants={drawLine}
          className="opacity-70"
        />

        <motion.rect
          x="16"
          y="16"
          width="calc(100% - 32px)"
          height="calc(100% - 32px)"
          rx="14"
          fill="none"
          stroke="#2B080B"
          strokeWidth="1.5"
          initial="hidden"
          animate="visible"
          variants={drawLine}
          className="opacity-80"
        />

        <motion.path
          d="M 6 36 L 6 16 A 10 10 0 0 1 16 6 L 36 6 M 6 6 L 12 12 M 16 2 L 2 16"
          fill="none"
          stroke="#C58A32"
          strokeWidth="2"
          strokeLinecap="round"
          initial="hidden"
          animate="visible"
          variants={drawLine}
        />
        <motion.circle
          cx="6"
          cy="6"
          r="2.5"
          fill="#C58A32"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.8 }}
        />

        {/* ===== SUDUT KANAN ATAS (TOP-RIGHT) ===== */}
        <motion.path
          d="M calc(100% - 36px) 6 L calc(100% - 16px) 6 A 10 10 0 0 1 calc(100% - 6px) 16 L calc(100% - 6px) 36 M calc(100% - 6px) 6 L calc(100% - 12px) 12 M calc(100% - 16px) 2 L calc(100% - 2px) 16"
          fill="none"
          stroke="#C58A32"
          strokeWidth="2"
          strokeLinecap="round"
          initial="hidden"
          animate="visible"
          variants={drawLine}
        />
        <motion.circle
          cx="calc(100% - 6px)"
          cy="6"
          r="2.5"
          fill="#C58A32"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.8 }}
        />

        <motion.path
          d="M 6 calc(100% - 36px) L 6 calc(100% - 16px) A 10 10 0 0 0 16 calc(100% - 6px) L 36 calc(100% - 6px) M 6 calc(100% - 6px) L 12 calc(100% - 12px) M 2 calc(100% - 16px) L 16 calc(100% - 2px)"
          fill="none"
          stroke="#C58A32"
          strokeWidth="2"
          strokeLinecap="round"
          initial="hidden"
          animate="visible"
          variants={drawLine}
        />
        <motion.circle
          cx="6"
          cy="calc(100% - 6px)"
          r="2.5"
          fill="#C58A32"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.8 }}
        />

        <motion.path
          d="M calc(100% - 36px) calc(100% - 6px) L calc(100% - 16px) calc(100% - 6px) A 10 10 0 0 0 calc(100% - 6px) calc(100% - 16px) L calc(100% - 6px) calc(100% - 36px) M calc(100% - 6px) calc(100% - 6px) L calc(100% - 12px) calc(100% - 12px) M calc(100% - 16px) calc(100% - 2px) L calc(100% - 2px) calc(100% - 16px)"
          fill="none"
          stroke="#C58A32"
          strokeWidth="2"
          strokeLinecap="round"
          initial="hidden"
          animate="visible"
          variants={drawLine}
        />
        <motion.circle
          cx="calc(100% - 6px)"
          cy="calc(100% - 6px)"
          r="2.5"
          fill="#C58A32"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.8 }}
        />
      </svg>

      <div className="relative z-10">{children}</div>
    </div>
  );
}