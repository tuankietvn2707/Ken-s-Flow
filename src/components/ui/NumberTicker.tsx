import React, { useEffect, useState } from "react";
import { useSpring, useTransform, motion } from "motion/react";

interface NumberTickerProps {
  value: number;
  className?: string;
  isCurrency?: boolean;
}

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

export function NumberTicker({ value, className = "", isCurrency = false }: NumberTickerProps) {
  const [hasRendered, setHasRendered] = useState(false);
  const springValue = useSpring(0, { damping: 30, stiffness: 60, mass: 1 });

  useEffect(() => {
    setHasRendered(true);
  }, []);

  useEffect(() => {
    if (hasRendered) {
      springValue.set(value);
    }
  }, [value, hasRendered, springValue]);

  const displayValue = useTransform(springValue, (current) => {
    if (!isCurrency) {
      return Math.round(current).toString();
    }
    return vndFormatter.format(current);
  });

  return <motion.span className={className}>{displayValue}</motion.span>;
}
