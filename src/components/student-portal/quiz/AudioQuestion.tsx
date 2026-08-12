import React from 'react';
import { AudioRecorder } from '../AudioRecorder';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export const AudioQuestion: React.FC<Props> = ({ value, onChange }) => {
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Thu âm bài phát âm trực tiếp</p>
        <AudioRecorder
          onAudioSave={onChange}
          savedAudioBase64={value}
          onClearAudio={() => onChange('')}
        />
      </div>
    </div>
  );
};
