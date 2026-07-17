import React from 'react';
import { User } from 'lucide-react';
export const DefaultAvatar = ({ gender }: { gender?: string }) => {
  const isFemale = gender === 'Nữ';
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full bg-[#e9ebee] overflow-hidden" preserveAspectRatio="xMidYMid meet">
      <path d="M50 55c-15.5 0-28 12.5-28 28v17h56V83c0-15.5-12.5-28-28-28z" fill="#ffffff" />
      <path d="M50 51c11 0 20-9 20-20S61 11 50 11 30 20 30 31s9 20 20 20z" fill="#ffffff" />
      {isFemale && (
        <path d="M50 10C35 10 24 22 24 36c0 10 5 18 12 23-2-5-2-10-2-15 0-10 7-18 16-18s16 8 16 18c0 5 0 10-2 15 7-5 12-13 12-23 0-14-11-26-26-26z" fill="#ffffff" />
      )}
    </svg>
  );
};

