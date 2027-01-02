import React from 'react';

/**
 * Utility & Custom Vector Avatar Components cho Danh tính Ẩn danh Thú cưng
 * Thiết kế riêng đồng bộ với phong cách hiện đại của TutorFlow
 * TutorFlow v1.25.7
 */

export interface CuteAnimal {
  id: string;
  name: string;
  title: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  avatarBg: string;
  avatarBorder: string;
  iconType: string;
}

// Danh sách các con thú dễ thương với color scheme pastel cao cấp
export const CUTE_ANIMALS: CuteAnimal[] = [
  {
    id: 'cat',
    name: 'Bé Mèo Con',
    title: 'Bé Mèo Chăm Chỉ',
    badgeBg: 'bg-amber-50/90',
    badgeText: 'text-amber-900',
    badgeBorder: 'border-amber-200/80',
    avatarBg: 'from-amber-100 to-amber-200',
    avatarBorder: 'border-amber-300',
    iconType: 'cat',
  },
  {
    id: 'puppy',
    name: 'Chú Cún Con',
    title: 'Chú Cún Năng Động',
    badgeBg: 'bg-orange-50/90',
    badgeText: 'text-orange-900',
    badgeBorder: 'border-orange-200/80',
    avatarBg: 'from-orange-100 to-amber-200',
    avatarBorder: 'border-orange-300',
    iconType: 'puppy',
  },
  {
    id: 'bunny',
    name: 'Bé Thỏ Trắng',
    title: 'Bé Thỏ Dễ Thương',
    badgeBg: 'bg-pink-50/90',
    badgeText: 'text-pink-900',
    badgeBorder: 'border-pink-200/80',
    avatarBg: 'from-pink-100 to-rose-200',
    avatarBorder: 'border-pink-300',
    iconType: 'bunny',
  },
  {
    id: 'panda',
    name: 'Bé Gấu Trúc',
    title: 'Gấu Trúc Tròn Tròn',
    badgeBg: 'bg-slate-100/90',
    badgeText: 'text-slate-900',
    badgeBorder: 'border-slate-300/80',
    avatarBg: 'from-slate-100 to-slate-200',
    avatarBorder: 'border-slate-300',
    iconType: 'panda',
  },
  {
    id: 'fox',
    name: 'Bé Cáo Nhỏ',
    title: 'Bé Cáo Thông Thái',
    badgeBg: 'bg-orange-50/90',
    badgeText: 'text-orange-950',
    badgeBorder: 'border-orange-200/80',
    avatarBg: 'from-orange-200 to-amber-200',
    avatarBorder: 'border-orange-400',
    iconType: 'fox',
  },
  {
    id: 'koala',
    name: 'Bé Gấu Koala',
    title: 'Gấu Koala Đáng Yêu',
    badgeBg: 'bg-teal-50/90',
    badgeText: 'text-teal-900',
    badgeBorder: 'border-teal-200/80',
    avatarBg: 'from-teal-100 to-emerald-200',
    avatarBorder: 'border-teal-300',
    iconType: 'koala',
  },
  {
    id: 'penguin',
    name: 'Chim Cánh Cụt',
    title: 'Cánh Cụt Siêng Năng',
    badgeBg: 'bg-sky-50/90',
    badgeText: 'text-sky-900',
    badgeBorder: 'border-sky-200/80',
    avatarBg: 'from-sky-100 to-blue-200',
    avatarBorder: 'border-sky-300',
    iconType: 'penguin',
  },
  {
    id: 'unicorn',
    name: 'Bé Kỳ Lân',
    title: 'Kỳ Lân Tinh Nghịch',
    badgeBg: 'bg-purple-50/90',
    badgeText: 'text-purple-900',
    badgeBorder: 'border-purple-200/80',
    avatarBg: 'from-purple-100 to-fuchsia-200',
    avatarBorder: 'border-purple-300',
    iconType: 'unicorn',
  },
  {
    id: 'bear',
    name: 'Bé Gấu Nâu',
    title: 'Gấu Nâu Ấm Áp',
    badgeBg: 'bg-amber-50/90',
    badgeText: 'text-amber-950',
    badgeBorder: 'border-amber-300/80',
    avatarBg: 'from-amber-200 to-yellow-300',
    avatarBorder: 'border-amber-400',
    iconType: 'bear',
  },
  {
    id: 'lion',
    name: 'Sư Tử Nhí',
    title: 'Sư Tử Nhí Tự Tin',
    badgeBg: 'bg-yellow-50/90',
    badgeText: 'text-yellow-950',
    badgeBorder: 'border-yellow-300/80',
    avatarBg: 'from-yellow-100 to-amber-200',
    avatarBorder: 'border-yellow-400',
    iconType: 'lion',
  },
  {
    id: 'otter',
    name: 'Bé Rái Cá',
    title: 'Rái Cá Vui Vẻ',
    badgeBg: 'bg-cyan-50/90',
    badgeText: 'text-cyan-900',
    badgeBorder: 'border-cyan-200/80',
    avatarBg: 'from-cyan-100 to-teal-200',
    avatarBorder: 'border-cyan-300',
    iconType: 'otter',
  },
  {
    id: 'dino',
    name: 'Khủng Long Xanh',
    title: 'Khủng Long Dễ Thương',
    badgeBg: 'bg-emerald-50/90',
    badgeText: 'text-emerald-900',
    badgeBorder: 'border-emerald-200/80',
    avatarBg: 'from-emerald-100 to-teal-200',
    avatarBorder: 'border-emerald-300',
    iconType: 'dino',
  },
];

/**
 * Hàm băm chuỗi xác định (Deterministic Hash) để cùng 1 ID luôn nhận cùng 1 con thú
 */
export function getCuteAnimal(seed: string): CuteAnimal {
  if (!seed) return CUTE_ANIMALS[0];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % CUTE_ANIMALS.length;
  return CUTE_ANIMALS[index];
}

/**
 * Component SVG Avatar vẽ thủ công chuyên nghiệp, tỉ mỉ cho từng con thú cưng
 */
export const CuteAnimalSvgIcon: React.FC<{ type: string; className?: string }> = ({
  type,
  className = 'w-5 h-5',
}) => {
  switch (type) {
    case 'cat':
      return (
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <circle cx="18" cy="19" r="14" fill="#FDE68A" />
          {/* Tai mèo */}
          <path d="M7 11L11 4L16 10L7 11Z" fill="#F59E0B" />
          <path d="M9 9.5L11.5 5.5L14.5 9L9 9.5Z" fill="#F472B6" />
          <path d="M29 11L25 4L20 10L29 11Z" fill="#F59E0B" />
          <path d="M27 9.5L24.5 5.5L21.5 9L27 9.5Z" fill="#F472B6" />
          {/* Mắt */}
          <circle cx="12.5" cy="18" r="2" fill="#1E293B" />
          <circle cx="13.2" cy="17.3" r="0.7" fill="#FFFFFF" />
          <circle cx="23.5" cy="18" r="2" fill="#1E293B" />
          <circle cx="24.2" cy="17.3" r="0.7" fill="#FFFFFF" />
          {/* Má hồng */}
          <ellipse cx="9.5" cy="21.5" rx="2" ry="1.2" fill="#FDA4AF" opacity="0.8" />
          <ellipse cx="26.5" cy="21.5" rx="2" ry="1.2" fill="#FDA4AF" opacity="0.8" />
          {/* Mũi & miệng */}
          <polygon points="18,21 16.5,19.5 19.5,19.5" fill="#EF4444" />
          <path d="M16 22C16.8 23 17.5 23 18 22C18.5 23 19.2 23 20 22" stroke="#475569" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );

    case 'puppy':
      return (
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <circle cx="18" cy="19" r="14" fill="#FED7AA" />
          {/* Tai cún rũ */}
          <path d="M5 12C3.5 16 4 23 7 24C9 24.5 10 20 9 15C8.5 12.5 6.5 10 5 12Z" fill="#EA580C" />
          <path d="M31 12C32.5 16 32 23 29 24C27 24.5 26 20 27 15C27.5 12.5 29.5 10 31 12Z" fill="#EA580C" />
          {/* Đốm mắt */}
          <ellipse cx="12" cy="17" rx="3.5" ry="4" fill="#FDBA74" />
          {/* Mắt */}
          <circle cx="12" cy="17" r="1.8" fill="#1E293B" />
          <circle cx="12.6" cy="16.4" r="0.6" fill="#FFFFFF" />
          <circle cx="24" cy="17" r="1.8" fill="#1E293B" />
          <circle cx="24.6" cy="16.4" r="0.6" fill="#FFFFFF" />
          {/* Mũi */}
          <ellipse cx="18" cy="20.5" rx="2.5" ry="1.8" fill="#1E293B" />
          {/* Miệng & Lưỡi */}
          <path d="M16 23C17 24 19 24 20 23" stroke="#475569" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M17 23.5C17 26 19 26 19 23.5" fill="#F43F5E" />
        </svg>
      );

    case 'bunny':
      return (
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Tai thỏ dài */}
          <path d="M11 16C9 10 9 2 13 2C16 2 15 10 14 16Z" fill="#FCE7F3" stroke="#F472B6" strokeWidth="0.8" />
          <path d="M11.5 13C10.5 8 11 4 13 4C14.5 4 14 9 13.5 13Z" fill="#F472B6" />
          <path d="M25 16C27 10 27 2 23 2C20 2 21 10 22 16Z" fill="#FCE7F3" stroke="#F472B6" strokeWidth="0.8" />
          <path d="M24.5 13C25.5 8 25 4 23 4C21.5 4 22 9 22.5 13Z" fill="#F472B6" />
          {/* Đầu thỏ */}
          <circle cx="18" cy="21" r="13" fill="#FFF1F2" />
          {/* Mắt to tròn */}
          <circle cx="12.5" cy="20" r="2.2" fill="#BE185D" />
          <circle cx="13.2" cy="19.2" r="0.8" fill="#FFFFFF" />
          <circle cx="23.5" cy="20" r="2.2" fill="#BE185D" />
          <circle cx="24.2" cy="19.2" r="0.8" fill="#FFFFFF" />
          {/* Má hồng */}
          <ellipse cx="9" cy="23.5" rx="2" ry="1.3" fill="#FDA4AF" />
          <ellipse cx="27" cy="23.5" rx="2" ry="1.3" fill="#FDA4AF" />
          {/* Mũi hồng */}
          <polygon points="18,23 16.8,21.8 19.2,21.8" fill="#EC4899" />
          <path d="M16.5 24.5C17.2 25.3 18 25.3 18 24.5C18 25.3 18.8 25.3 19.5 24.5" stroke="#475569" strokeWidth="1" strokeLinecap="round" />
        </svg>
      );

    case 'panda':
      return (
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Tai gấu trúc */}
          <circle cx="9" cy="9" r="4.5" fill="#1E293B" />
          <circle cx="27" cy="9" r="4.5" fill="#1E293B" />
          {/* Đầu gấu trúc */}
          <circle cx="18" cy="19" r="13.5" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" />
          {/* Quầng thâm mắt đặc trưng */}
          <ellipse cx="12.5" cy="18" rx="3.8" ry="4.5" transform="rotate(-15 12.5 18)" fill="#1E293B" />
          <ellipse cx="23.5" cy="18" rx="3.8" ry="4.5" transform="rotate(15 23.5 18)" fill="#1E293B" />
          {/* Con ngươi */}
          <circle cx="13" cy="17.5" r="1.5" fill="#FFFFFF" />
          <circle cx="13.3" cy="17.2" r="0.8" fill="#0F172A" />
          <circle cx="23" cy="17.5" r="1.5" fill="#FFFFFF" />
          <circle cx="22.7" cy="17.2" r="0.8" fill="#0F172A" />
          {/* Mũi & Miệng */}
          <ellipse cx="18" cy="22" rx="2" ry="1.4" fill="#0F172A" />
          <path d="M16.5 24.5C17.3 25.5 18.7 25.5 19.5 24.5" stroke="#334155" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );

    case 'fox':
      return (
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Tai cáo nhọn */}
          <path d="M6 14L10 3L17 11L6 14Z" fill="#C2410C" />
          <path d="M8 12L10.5 5L15 10L8 12Z" fill="#1E293B" />
          <path d="M30 14L26 3L19 11L30 14Z" fill="#C2410C" />
          <path d="M28 12L25.5 5L21 10L28 12Z" fill="#1E293B" />
          {/* Mặt cáo cam */}
          <circle cx="18" cy="20" r="13" fill="#EA580C" />
          {/* Má trắng hình cánh hoa */}
          <path d="M8 20C8 26 14 29 18 31C22 29 28 26 28 20C28 16 23 21 18 21C13 21 8 16 8 20Z" fill="#FFF7ED" />
          {/* Mắt cáo sắc sảo */}
          <ellipse cx="13" cy="18" rx="2" ry="1.4" transform="rotate(-10 13 18)" fill="#1E293B" />
          <ellipse cx="23" cy="18" rx="2" ry="1.4" transform="rotate(10 23 18)" fill="#1E293B" />
          {/* Mũi đen */}
          <circle cx="18" cy="25.5" r="1.6" fill="#1E293B" />
        </svg>
      );

    case 'koala':
      return (
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Tai tròn có lông */}
          <circle cx="8" cy="12" r="5.5" fill="#94A3B8" />
          <circle cx="8" cy="12" r="3.2" fill="#E2E8F0" />
          <circle cx="28" cy="12" r="5.5" fill="#94A3B8" />
          <circle cx="28" cy="12" r="3.2" fill="#E2E8F0" />
          {/* Đầu koala */}
          <circle cx="18" cy="20" r="12.5" fill="#CBD5E1" />
          {/* Mắt */}
          <circle cx="12" cy="18" r="1.8" fill="#1E293B" />
          <circle cx="12.6" cy="17.4" r="0.6" fill="#FFFFFF" />
          <circle cx="24" cy="18" r="1.8" fill="#1E293B" />
          <circle cx="24.6" cy="17.4" r="0.6" fill="#FFFFFF" />
          {/* Mũi to hình oval đứng đặc trưng */}
          <rect x="15.5" cy="18" width="5" height="7.5" rx="2.5" fill="#1E293B" />
          {/* Má hồng */}
          <circle cx="10" cy="23" r="1.5" fill="#FDA4AF" opacity="0.7" />
          <circle cx="26" cy="23" r="1.5" fill="#FDA4AF" opacity="0.7" />
        </svg>
      );

    case 'penguin':
      return (
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Đầu cánh cụt xanh tím than */}
          <circle cx="18" cy="19" r="13.5" fill="#0F172A" />
          {/* Bụng / mặt trắng */}
          <path d="M18 10C13 10 10 15 10 22C10 28 13.5 31 18 31C22.5 31 26 28 26 22C26 15 23 10 18 10Z" fill="#F8FAFC" />
          {/* Mắt */}
          <circle cx="14" cy="18" r="1.8" fill="#0F172A" />
          <circle cx="14.5" cy="17.4" r="0.6" fill="#FFFFFF" />
          <circle cx="22" cy="18" r="1.8" fill="#0F172A" />
          <circle cx="22.5" cy="17.4" r="0.6" fill="#FFFFFF" />
          {/* Mỏ vàng cam */}
          <polygon points="18,23 15,20.5 21,20.5" fill="#F59E0B" />
          {/* Má hồng */}
          <circle cx="11.5" cy="22" r="1.2" fill="#F472B6" />
          <circle cx="24.5" cy="22" r="1.2" fill="#F472B6" />
        </svg>
      );

    case 'unicorn':
      return (
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Sừng kỳ lân vàng sáng */}
          <polygon points="18,2 15,12 21,12" fill="#FBBF24" stroke="#F59E0B" strokeWidth="0.8" />
          {/* Bờm cầu vồng */}
          <path d="M10 8C7 11 8 16 11 18" stroke="#C084FC" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M26 8C29 11 28 16 25 18" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
          {/* Tai */}
          <path d="M11 12L13 6L16 11L11 12Z" fill="#F3E8FF" />
          <path d="M25 12L23 6L20 11L25 12Z" fill="#F3E8FF" />
          {/* Mặt */}
          <circle cx="18" cy="20" r="12" fill="#FAF5FF" stroke="#E9D5FF" strokeWidth="1" />
          {/* Mắt nhắm dễ thương có mi cong */}
          <path d="M12 20C13 22 15 22 16 20" stroke="#7E22CE" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <path d="M20 20C21 22 23 22 24 20" stroke="#7E22CE" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          {/* Mũi sao */}
          <circle cx="16.5" cy="24.5" r="0.8" fill="#EC4899" />
          <circle cx="19.5" cy="24.5" r="0.8" fill="#EC4899" />
          {/* Má hồng pastel */}
          <ellipse cx="11.5" cy="23.5" rx="2" ry="1.2" fill="#F472B6" opacity="0.6" />
          <ellipse cx="24.5" cy="23.5" rx="2" ry="1.2" fill="#F472B6" opacity="0.6" />
        </svg>
      );

    case 'dino':
    default:
      return (
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Gai lưng khủng long */}
          <polygon points="12,7 15,3 17,8" fill="#059669" />
          <polygon points="18,7 21,3 23,8" fill="#059669" />
          {/* Đầu khủng long xanh */}
          <circle cx="18" cy="19" r="13" fill="#34D399" />
          <ellipse cx="18" cy="22" rx="10" ry="7" fill="#6EE7B7" />
          {/* Mắt to tròn */}
          <circle cx="13" cy="16" r="2.2" fill="#064E3B" />
          <circle cx="13.7" cy="15.3" r="0.8" fill="#FFFFFF" />
          <circle cx="23" cy="16" r="2.2" fill="#064E3B" />
          <circle cx="23.7" cy="15.3" r="0.8" fill="#FFFFFF" />
          {/* Lỗ mũi */}
          <circle cx="16" cy="22" r="1" fill="#047857" />
          <circle cx="20" cy="22" r="1" fill="#047857" />
          {/* Nụ cười */}
          <path d="M15 25C16.5 26.5 19.5 26.5 21 25" stroke="#047857" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
  }
};

/**
 * Avatar Box hoàn chỉnh với nền gradient nhẹ và viền tròn tinh tế
 */
export const CuteAnimalAvatar: React.FC<{
  animal: CuteAnimal;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ animal, size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'w-7 h-7 p-1',
    md: 'w-8 h-8 p-1.5',
    lg: 'w-10 h-10 p-2',
  }[size];

  return (
    <div
      className={`rounded-xl bg-gradient-to-br ${animal.avatarBg} border ${animal.avatarBorder} flex items-center justify-center shrink-0 shadow-xs select-none transition-transform hover:scale-105 ${sizeClasses} ${className}`}
    >
      <CuteAnimalSvgIcon type={animal.iconType} className="w-full h-full" />
    </div>
  );
};

/**
 * Lấy nhãn thông tin hiển thị cho học viên
 */
export function getMaskedStudentLabel(
  slot: { id?: string; bookedBy?: string; studentName?: string; animalId?: string },
  currentStudentId?: string,
  currentStudentName?: string
): {
  isMe: boolean;
  displayName: string;
  shortTag: string;
  animal: CuteAnimal;
} {
  const isMe =
    Boolean(slot.bookedBy && currentStudentId && slot.bookedBy === currentStudentId) ||
    Boolean(
      slot.studentName &&
        currentStudentName &&
        slot.studentName.trim().toLowerCase() === currentStudentName.trim().toLowerCase()
    );

  const seed = slot.bookedBy || slot.studentName || slot.id || 'anonymous_student';
  const animal = (!slot.bookedBy && slot.animalId && CUTE_ANIMALS.find(a => a.id === slot.animalId))
    || getCuteAnimal(seed);

  if (isMe) {
    return {
      isMe: true,
      displayName: `Lịch của bạn (${currentStudentName || 'Bạn'})`,
      shortTag: 'Lịch của bạn',
      animal,
    };
  }

  return {
    isMe: false,
    displayName: animal.name,
    shortTag: animal.name,
    animal,
  };
}
