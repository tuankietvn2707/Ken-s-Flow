import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

export default function AuraCursor() {
  const [isVisible, setIsVisible] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  // Mouse position values
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  // Ultra-smooth, lazy fluid physics - very relaxed and lag-free
  const glowSpringConfig1 = { damping: 45, stiffness: 45, mass: 1.5 };
  const glowX1 = useSpring(cursorX, glowSpringConfig1);
  const glowY1 = useSpring(cursorY, glowSpringConfig1);

  const glowSpringConfig2 = { damping: 55, stiffness: 35, mass: 2.5 };
  const glowX2 = useSpring(cursorX, glowSpringConfig2);
  const glowY2 = useSpring(cursorY, glowSpringConfig2);

  useEffect(() => {
    const moveCursor = (e: MouseEvent) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      if (!isVisible) setIsVisible(true);

      const target = e.target as HTMLElement;
      const isClickable = 
        target.tagName.toLowerCase() === 'button' ||
        target.tagName.toLowerCase() === 'a' ||
        target.closest('button') !== null ||
        target.closest('a') !== null ||
        window.getComputedStyle(target).cursor === 'pointer';
        
      setIsHovering(!!isClickable);
    };

    const handleMouseLeave = () => setIsVisible(false);
    const handleMouseEnter = () => setIsVisible(true);

    window.addEventListener('mousemove', moveCursor);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      window.removeEventListener('mousemove', moveCursor);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [cursorX, cursorY, isVisible]);

  // Disable on touch devices
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  if (isTouchDevice) return null;

  return (
    <>
      <motion.div
        className="fixed top-0 left-0 rounded-full pointer-events-none z-[-1] w-[400px] h-[400px] bg-sky-200/30 blur-[90px]"
        style={{
          x: glowX1,
          y: glowY1,
          translateX: '-50%',
          translateY: '-50%',
          willChange: 'transform',
        }}
        animate={{
          opacity: isVisible ? (isHovering ? 0.4 : 0.2) : 0,
          scale: isHovering ? 1.1 : 1,
        }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      />
      
      <motion.div
        className="fixed top-0 left-0 rounded-full pointer-events-none z-[-1] w-[600px] h-[600px] bg-indigo-200/20 blur-[120px]"
        style={{
          x: glowX2,
          y: glowY2,
          translateX: '-40%',
          translateY: '-60%',
          willChange: 'transform',
        }}
        animate={{
          opacity: isVisible ? (isHovering ? 0.3 : 0.15) : 0,
          scale: isHovering ? 1.05 : 1,
        }}
        transition={{ duration: 1.8, ease: "easeOut" }}
      />
    </>
  );
}

