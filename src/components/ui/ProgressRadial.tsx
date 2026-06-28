import React from 'react';
import { motion } from 'motion/react';

interface ProgressRadialProps {
  progress: number; // 0 to 100
  size?: number;
  strokeWidth?: number;
  color?: string;
  backgroundColor?: string;
  children?: React.ReactNode;
  showPercent?: boolean;
}

export function ProgressRadial({ 
  progress, 
  size = 120, 
  strokeWidth = 10,
  color = 'stroke-sky-500',
  backgroundColor = 'stroke-sky-100',
  children,
  showPercent = false
}: ProgressRadialProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const [displayValue, setDisplayValue] = React.useState(0);
  const prevProgressRef = React.useRef(0);

  React.useEffect(() => {
    if (!showPercent || children) return;

    let startTimestamp: number | null = null;
    const duration = 1500; // 1.5s
    const delay = 200; // 0.2s delay
    const startValue = prevProgressRef.current;
    const endValue = progress;

    let delayTimeout = setTimeout(() => {
      let animationFrameId: number;
      const step = (timestamp: number) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const elapsed = timestamp - startTimestamp;
        const progressFraction = Math.min(elapsed / duration, 1);
        
        // Quadratic easeOut: f(t) = t * (2 - t)
        const easeProgress = progressFraction * (2 - progressFraction);
        
        const currentValue = Math.round(startValue + easeProgress * (endValue - startValue));
        setDisplayValue(currentValue);

        if (progressFraction < 1) {
          animationFrameId = requestAnimationFrame(step);
        } else {
          prevProgressRef.current = endValue;
        }
      };
      animationFrameId = requestAnimationFrame(step);
      
      return () => {
        cancelAnimationFrame(animationFrameId);
      };
    }, delay);

    return () => {
      clearTimeout(delayTimeout);
    };
  }, [progress, showPercent, children]);

  let textSizeClass = 'text-2xl';
  if (size < 80) {
    textSizeClass = 'text-sm';
  } else if (size < 120) {
    textSizeClass = 'text-lg';
  }

  const textColorClass = color.replace(/stroke-/g, 'text-');

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background Circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
          className={backgroundColor}
        />
        {/* Progress Circle */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          className={color}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: Math.max(0, strokeDashoffset) }}
          transition={{ duration: 1.5, ease: "easeOut", delay: 0.2 }}
          style={{ strokeDasharray: circumference }}
        />
      </svg>
      {/* Content */}
      <div className="absolute inset-0 flex items-center justify-center">
        {children ? (
          children
        ) : showPercent ? (
          <span className={`${textSizeClass} ${textColorClass} font-bold`}>
            {displayValue}%
          </span>
        ) : null}
      </div>
    </div>
  );
}
