import React from 'react';
import { motion } from 'motion/react';
import { Flower2 } from 'lucide-react';

interface TetTabRibbonProps {
  label?: string;
  onOpenThemeSettings?: () => void;
}

export const TetTabRibbon: React.FC<TetTabRibbonProps> = ({
  label = 'Tết Đinh Mùi 2027 · Khai Xuân Đón Lộc',
  onOpenThemeSettings,
}) => {
  return (
    <motion.button
      type="button"
      onClick={onOpenThemeSettings}
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ y: -1 }}
      className="tet-theme-ribbon inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#fff3cf] via-[#fffae8] to-[#ffecc0] border border-[#e7ae5e] text-[#9b2116] text-xs font-black shadow-xs mb-1 cursor-pointer transition-all hover:shadow-sm"
    >
      <Flower2 className="w-3.5 h-3.5 text-[#c32b19] shrink-0" />
      <span>{label}</span>
    </motion.button>
  );
};

export default React.memo(TetTabRibbon);
