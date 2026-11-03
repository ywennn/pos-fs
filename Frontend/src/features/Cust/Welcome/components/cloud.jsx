import { motion, useAnimationControls } from "motion/react";
import { useEffect } from "react";
import cloud from "../../../../assets/cloud.png";

function CloudOrnaments() {
  // Menggunakan control internal Framer Motion untuk transisi berantai
  const leftControls = useAnimationControls();
  const rightControls = useAnimationControls();

  useEffect(() => {
    leftControls.start({
      x: 0,
      opacity: 0.9,
      transition: { duration: 1.5, ease: [0.22, 1, 0.36, 1] }
    }).then(() => {
      leftControls.start({
        x: [0, 25, 0],
        y: [0, -15, 0],
        transition: {
          x: { duration: 8, repeat: Infinity, ease: "easeInOut" },
          y: { duration: 6, repeat: Infinity, ease: "easeInOut" }
        }
      });
    });

    rightControls.start({
      x: 0,
      opacity: 0.9,
      transition: { duration: 1.5, ease: [0.22, 1, 0.36, 1] }
    }).then(() => {
      rightControls.start({
        x: [0, -25, 0],
        y: [0, -15, 0],
        transition: {
          x: { duration: 8, repeat: Infinity, ease: "easeInOut" },
          y: { duration: 6, repeat: Infinity, ease: "easeInOut" }
        }
      });
    });
  }, [leftControls, rightControls]);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Awan Kiri */}
      <motion.img
        src={cloud}
        alt="Awan Kinton"
        className="absolute w-[150px] md:w-[220px] lg:w-[300px] top-[15%] left-4 md:left-8 lg:left-15"
        initial={{ x: "-100vw", opacity: 0 }}
        animate={leftControls}
        exit={{ 
          x: "-100vw", 
          opacity: 0,
          transition: { duration: 0.8, ease: [0.32, 0, 0.67, 0] } 
        }}
      />

      {/* Awan Kanan */}
      <motion.img
        src={cloud}
        alt="Awan Kinton"
        className="absolute w-[150px] md:w-[220px] lg:w-[300px] top-[15%] right-4 md:right-8 lg:right-15"
        initial={{ x: "100vw", opacity: 0, scaleX: -1 }}
        animate={rightControls}
        exit={{ 
          x: "100vw", 
          opacity: 0,
          scaleX: -1,
          transition: { duration: 0.8, ease: [0.32, 0, 0.67, 0] } 
        }}
      />
    </div>
  );
}

export default CloudOrnaments;
