import React from 'react';
import { MascotOwlOnly } from './MascotOwlOnly';
import { MascotDolphin } from './MascotDolphin';
import { MascotParrot } from './MascotParrot';

export type MascotSpecies = 'owl' | 'dolphin' | 'parrot';
export type MascotState = 'idle' | 'excited' | 'thinking' | 'victory';

interface MascotOwlProps {
  species?: MascotSpecies;
  state?: MascotState;
  className?: string;
  size?: number;
}

export const MascotOwl: React.FC<MascotOwlProps> = ({
  species = 'owl',
  state = 'idle',
  className = '',
  size = 140, // Increased default size slightly (was 120)
}) => {
  return (
    <div className={`relative select-none ${className}`}>
      {species === 'dolphin' && (
        <MascotDolphin state={state} size={size} />
      )}
      {species === 'parrot' && (
        <MascotParrot state={state} size={size} />
      )}
      {species === 'owl' && (
        <MascotOwlOnly state={state} size={size} />
      )}
    </div>
  );
};
