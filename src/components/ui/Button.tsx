import React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';
import { motion } from 'motion/react';
import { soundEffects } from '../../utils/soundEffects';

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-[16px] font-bold tracking-wide transition-all active:translate-y-[3px] disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-sky-500 text-white border-b-4 border-sky-700 hover:bg-sky-400 hover:border-sky-600 active:border-b-0 shadow-sm',
        danger: 'bg-rose-500 text-white border-b-4 border-rose-700 hover:bg-rose-400 hover:border-rose-600 active:border-b-0 shadow-sm',
        success: 'bg-emerald-500 text-white border-b-4 border-emerald-700 hover:bg-emerald-400 hover:border-emerald-600 active:border-b-0 shadow-sm',
        outline: 'border-2 border-slate-200 bg-white text-sky-900 border-b-4 border-b-slate-300 hover:bg-slate-50 hover:border-slate-300 hover:border-b-4 hover:border-b-slate-400 active:border-b-0 shadow-xs',
        secondary: 'bg-sky-100 text-sky-900 border-b-4 border-sky-200 hover:bg-sky-200 hover:border-sky-300 active:border-b-0 shadow-xs',
        ghost: 'hover:bg-sky-50 hover:text-sky-900 text-slate-600 transition-colors',
        link: 'text-sky-600 underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-11 px-5 py-2.5 text-[15px]',
        sm: 'h-9 rounded-[12px] px-3 text-sm',
        lg: 'h-12 rounded-[20px] px-8 text-[15px]',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  isLoading?: boolean;
  loadingText?: string;
  disableSound?: boolean;
}

const getSpinnerClass = (variant: string | null | undefined) => {
  switch (variant) {
    case 'secondary':
      return 'border-slate-300 border-t-slate-600';
    case 'danger':
      return 'border-red-200 border-t-red-600';
    case 'ghost':
    case 'outline':
    case 'link':
      return 'border-slate-200 border-t-slate-500';
    default: // default, success, primary-equivalent
      return 'border-white/40 border-t-white';
  }
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, isLoading = false, loadingText, type = "button", children, disabled, disableSound = false, onClick, ...props }, ref) => {
    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!disableSound) {
        if (variant === 'danger') {
          soundEffects.playDelete();
        } else {
          soundEffects.playClick();
        }
      }
      if (onClick) {
        onClick(e);
      }
    };

    return (
      <motion.button
        type={type}
        disabled={disabled || isLoading}
        className={cn(buttonVariants({ variant, size, className }), isLoading && "pointer-events-none opacity-70")}
        whileTap={undefined}
        onClick={handleClick}
        ref={ref as any}
        {...props as any}
      >
        {isLoading ? (
          <>
            <div className={cn("inline-block h-4 w-4 animate-spin rounded-full border-2 border-solid mr-2 shrink-0", getSpinnerClass(variant))} />
            <span>{loadingText !== undefined ? loadingText : children}</span>
          </>
        ) : (
          children
        )}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';

export { Button, buttonVariants };
