import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl' | 'full';
}

const maxWidthClasses = {
  sm: 'max-w-xl',
  md: 'max-w-2xl',
  lg: 'max-w-3xl',
  xl: 'max-w-4xl',
  '2xl': 'max-w-5xl',
  '3xl': 'max-w-6xl',
  '4xl': 'max-w-7xl',
  '5xl': 'max-w-[92rem]',
  '6xl': 'max-w-[102rem]',
  '7xl': 'max-w-[112rem]',
  full: 'max-w-[96vw]',
};

const panelVariants: any = {
  hidden: {
    opacity: 0,
    scale: 0.96,
    y: 16,
    transition: {
      duration: 0.2,
      ease: 'easeIn',
    },
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 380,
      damping: 28,
    },
  },
};

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  className,
  maxWidth = '4xl',
}: ModalProps) {
  const closeButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const previousActiveElementRef = React.useRef<HTMLElement | null>(null);

  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Escape key handler
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Focus trap / restore
  React.useEffect(() => {
    if (isOpen) {
      previousActiveElementRef.current = document.activeElement as HTMLElement;
      const focusTimeout = setTimeout(() => {
        closeButtonRef.current?.focus();
      }, 50);
      return () => {
        clearTimeout(focusTimeout);
        previousActiveElementRef.current?.focus();
      };
    }
  }, [isOpen]);

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="modal-portal-wrapper"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 md:p-6 overflow-hidden"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1.0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{
              duration: 0.25,
              ease: [0.16, 1, 0.3, 1],
            }}
            className={cn(
              "bg-white rounded-[32px] w-full flex flex-col border border-slate-200/90 relative max-h-[92vh] shadow-[0_28px_80px_rgba(15,23,42,0.22)] ring-1 ring-slate-900/5 z-10 overflow-hidden",
              maxWidthClasses[maxWidth],
              className
            )}
          >
            {(title || description) && (
              <div className="px-6 sm:px-8 py-5 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-50/90 via-white to-sky-50/40 rounded-t-[32px] shrink-0">
                <div className="min-w-0 pr-4">
                  {title && (
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight truncate">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="text-xs sm:text-sm font-medium text-slate-500 mt-1 truncate">
                      {description}
                    </p>
                  )}
                </div>
                <button
                  ref={closeButtonRef}
                  onClick={onClose}
                  className="p-2.5 -mr-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 border border-transparent hover:border-slate-200 hover:shadow-xs rounded-2xl transition-all duration-200 cursor-pointer shrink-0"
                  aria-label="Đóng cửa sổ"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
            {!title && !description && (
              <button
                ref={closeButtonRef}
                onClick={onClose}
                className="absolute top-5 right-5 p-2.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 border border-transparent hover:border-slate-200 hover:shadow-xs rounded-2xl transition-all duration-200 z-10 cursor-pointer"
                aria-label="Đóng cửa sổ"
              >
                <X className="w-5 h-5" />
              </button>
            )}
            
            <div className="px-6 sm:px-8 py-6 overflow-y-auto min-h-0 bg-transparent flex-1 custom-scrollbar">
              {children}
            </div>

            {footer && (
              <div className="px-6 sm:px-8 py-4 border-t border-slate-100 flex justify-end gap-3 rounded-b-[32px] bg-slate-50/80 backdrop-blur-xl shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (!mounted) return null;
  return createPortal(modalContent, document.body);
}
