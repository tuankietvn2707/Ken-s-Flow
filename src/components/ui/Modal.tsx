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
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl';
}

const maxWidthClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
  '5xl': 'max-w-5xl',
};

const panelVariants: any = {
  hidden: {
    opacity: 0,
    scale: 0.95,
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
      stiffness: 400,
      damping: 30,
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
  maxWidth = 'md',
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-hidden">
          <motion.div
            initial={{ opacity: 0, backdropFilter: 'blur(0px)', WebkitBackdropFilter: 'blur(0px)' } as any}
            animate={{ opacity: 1, backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)' } as any}
            exit={{ opacity: 0, backdropFilter: 'blur(0px)', WebkitBackdropFilter: 'blur(0px)' } as any}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-slate-950/40"
            onClick={onClose}
          />
          <motion.div
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className={cn(
              "bg-white rounded-[32px] w-full flex flex-col border border-slate-100 relative max-h-[90vh] shadow-[0_24px_64px_rgba(15,23,42,0.12)] ring-1 ring-slate-100 z-10",
              maxWidthClasses[maxWidth],
              className
            )}
          >
            {(title || description) && (
              <div className="px-8 py-6 border-b border-sky-100/50 flex justify-between items-start bg-gradient-to-b from-white/60 to-transparent rounded-t-[32px]">
                <div>
                  {title && <h2 className="text-[22px] font-extrabold text-sky-950 tracking-tight">{title}</h2>}
                  {description && <p className="text-[15px] font-medium text-sky-700/70 mt-1.5">{description}</p>}
                </div>
                <button
                  ref={closeButtonRef}
                  onClick={onClose}
                  className="p-2 -mr-2 -mt-2 text-sky-400 hover:text-sky-600 hover:bg-white border border-transparent hover:border-sky-100 hover:shadow-sm rounded-2xl transition-all duration-300"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
            {!title && !description && (
              <button
                ref={closeButtonRef}
                onClick={onClose}
                className="absolute top-6 right-6 p-2 text-sky-400 hover:text-sky-600 hover:bg-white border border-transparent hover:border-sky-100 hover:shadow-sm rounded-2xl transition-all duration-300 z-10"
              >
                <X className="w-5 h-5" />
              </button>
            )}
            
            <div className="px-8 py-6 overflow-y-auto min-h-0 bg-transparent flex-1">
              {children}
            </div>

            {footer && (
              <div className="px-8 py-5 border-t border-sky-100/50 flex justify-end gap-3 rounded-b-[32px] bg-white/80 backdrop-blur-xl">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (!mounted) return null;
  return createPortal(modalContent, document.body);
}
