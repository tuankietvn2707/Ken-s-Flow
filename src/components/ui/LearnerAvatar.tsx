import React from 'react';
import { Star, Heart } from 'lucide-react';
import { portraitFor, type Learner } from '../../lib/learnerAvatars';

export function LearnerAvatar({student}: {student: Learner}) {
  const {index, name, frame} = portraitFor(student);
  // The atlas contains six equal columns and rows. Inset slightly to avoid seams at fractional zoom.
  const pos = (cell: number) => ((cell * 209 + 2) / (1254 - 205)) * 100 + '%';
  return <span role="img" aria-label={'Ảnh đại diện ' + name} className="block w-full h-full shrink-0 relative"
    style={{
      borderRadius: 'inherit',
      boxShadow: frame ? 'inset 0 0 0 2px ' + (frame === 1 ? '#fbbf24' : '#fb7185') : undefined,
      backgroundImage: 'url(/images/learner-avatars-v1.webp)',
      backgroundRepeat: 'no-repeat',
      backgroundSize: '611.70732% 611.70732%',
      backgroundPosition: pos(index % 6) + ' ' + pos(Math.floor(index / 6)),
    }}>
    {frame > 0 && <span className={'absolute bottom-[6%] right-[6%] w-[30%] aspect-square rounded-full border border-white text-white grid place-items-center ' +
      (frame === 1 ? 'bg-amber-500' : 'bg-rose-500')}>
      {frame === 1 ? <Star className="w-[70%] h-[70%] fill-white"/> : <Heart className="w-[70%] h-[70%] fill-white"/>}
    </span>}
  </span>;
}
