import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { Volume2, VolumeX, Play, Pause, Upload, RotateCcw, Check, Music, Sparkles, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { soundEffects, SoundEventKey, SoundConfig } from '../utils/soundEffects';

interface Props {
  onClose: () => void;
}

interface SoundItemDef {
  key: SoundEventKey;
  label: string;
  description: string;
  icon: string;
  color: string;
}

const SOUND_ITEMS: SoundItemDef[] = [
  {
    key: 'click',
    label: 'Button Click Sound',
    description: 'Plays when clicking buttons throughout the application',
    icon: '🔘',
    color: 'bg-sky-100 border-sky-300 text-sky-700',
  },
  {
    key: 'quizComplete',
    label: 'Quiz Completion Sound',
    description: 'Plays upon submitting assignments or finishing quiz attempts',
    icon: '🏆',
    color: 'bg-amber-100 border-amber-300 text-amber-700',
  },
  {
    key: 'correct',
    label: 'Correct Answer Sound',
    description: 'Plays when selecting the correct answer in quizzes',
    icon: '🎉',
    color: 'bg-emerald-100 border-emerald-300 text-emerald-700',
  },
  {
    key: 'wrong',
    label: 'Wrong Answer Sound',
    description: 'Plays when selecting an incorrect answer in quizzes',
    icon: '💥',
    color: 'bg-rose-100 border-rose-300 text-rose-700',
  },
  {
    key: 'success',
    label: 'Action Success Sound',
    description: 'Plays when saving data, adding new records or completing actions',
    icon: '✨',
    color: 'bg-purple-100 border-purple-300 text-purple-700',
  },
  {
    key: 'delete',
    label: 'Deletion Sound',
    description: 'Plays when deleting students, lessons or assignments',
    icon: '🗑️',
    color: 'bg-slate-100 border-slate-300 text-slate-700',
  },
];

export function SoundSettingsModal({ onClose }: Props) {
  const initialConfig = soundEffects.getConfig();
  const [enabled, setEnabled] = useState<boolean>(initialConfig.enabled);
  const [volume, setVolume] = useState<number>(Math.round(initialConfig.volume * 100));
  const [customSounds, setCustomSounds] = useState<Partial<Record<SoundEventKey, string>>>(
    initialConfig.customSounds || {}
  );
  const [fileNames, setFileNames] = useState<Record<string, string>>({});
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Handle preview sound
  const handlePreview = (key: SoundEventKey) => {
    // Stop currently playing preview if any
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }

    if (playingKey === key) {
      setPlayingKey(null);
      return;
    }

    setPlayingKey(key);

    const customUrl = customSounds[key];
    if (customUrl) {
      const audio = soundEffects.previewAudioDataUrl(customUrl, volume / 100);
      if (audio) {
        activeAudioRef.current = audio;
        audio.onended = () => setPlayingKey(null);
      } else {
        setPlayingKey(null);
      }
    } else {
      // Play default synthesizer effect
      switch (key) {
        case 'click':
          soundEffects.playClick();
          break;
        case 'quizComplete':
          soundEffects.playQuizComplete();
          break;
        case 'correct':
          soundEffects.playCorrect();
          break;
        case 'wrong':
          soundEffects.playWrong();
          break;
        case 'success':
          soundEffects.playSuccess();
          break;
        case 'delete':
          soundEffects.playDelete();
          break;
      }
      setTimeout(() => setPlayingKey(null), 800);
    }
  };

  // Handle file upload
  const handleFileUpload = (key: SoundEventKey, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      alert('Audio file too large! Please choose a file smaller than 8MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setCustomSounds((prev) => ({ ...prev, [key]: result }));
        setFileNames((prev) => ({ ...prev, [key]: file.name }));
        // Play short preview of newly uploaded file
        soundEffects.previewAudioDataUrl(result, volume / 100);
      }
    };
    reader.readAsDataURL(file);
  };

  // Reset sound item to default
  const handleResetItem = (key: SoundEventKey) => {
    setCustomSounds((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    setFileNames((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  // Save all settings
  const handleSave = () => {
    soundEffects.saveConfig({
      enabled,
      volume: volume / 100,
      customSounds,
    });

    setSavedSuccess(true);
    soundEffects.playSuccess();

    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1200);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-2xl bg-white rounded-[32px] border-4 border-slate-200 border-b-[10px] border-b-slate-300 shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-indigo-500 via-sky-500 to-teal-500 text-white border-b-4 border-indigo-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md border-2 border-white/30 flex items-center justify-center text-2xl shadow-inner">
              🎵
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Custom Sound Settings
              </h2>
              <p className="text-xs sm:text-sm font-bold text-sky-100">
                Upload custom audio files for button clicks & assignment sound effects
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-10 h-10 rounded-2xl bg-white/20 hover:bg-white/30 text-white flex items-center justify-center border-2 border-white/30 transition-all cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[70vh] overflow-y-auto">
          
          {/* Master Enable & Volume Control Block */}
          <div className="p-5 bg-slate-50 border-2 border-slate-200 border-b-4 border-b-slate-300 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
            
            {/* Toggle Enable */}
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  const next = !enabled;
                  setEnabled(next);
                  if (next) soundEffects.playClick();
                }}
                className={`w-12 h-12 rounded-2xl border-2 border-b-4 flex items-center justify-center text-white transition-all cursor-pointer ${
                  enabled
                    ? 'bg-emerald-500 border-emerald-600 border-b-emerald-700'
                    : 'bg-slate-400 border-slate-500 border-b-slate-600'
                }`}
              >
                {enabled ? <Volume2 className="w-6 h-6" /> : <VolumeX className="w-6 h-6" />}
              </button>

              <div>
                <span className="text-base font-black text-slate-800">Sound Effects</span>
                <p className="text-xs font-bold text-slate-500">
                  {enabled ? 'All sound effects ENABLED' : 'App sound effects DISABLED'}
                </p>
              </div>
            </div>

            {/* Volume Slider */}
            {enabled && (
              <div className="flex items-center gap-3 w-full sm:w-64 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                <Volume2 className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <span className="text-xs font-black text-slate-700 min-w-[36px] text-right">
                  {volume}%
                </span>
              </div>
            )}

          </div>

          {/* Sound Items List */}
          <div className="space-y-4">
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Sound Effects List</span>
            </h3>

            <div className="space-y-3">
              {SOUND_ITEMS.map((item) => {
                const hasCustom = Boolean(customSounds[item.key]);
                const isPlaying = playingKey === item.key;
                const fileName = fileNames[item.key];

                return (
                  <div
                    key={item.key}
                    className={`p-4 rounded-2xl border-2 border-b-4 transition-all ${
                      hasCustom
                        ? 'bg-amber-50/60 border-amber-300 border-b-amber-400'
                        : 'bg-white border-slate-200 border-b-slate-300'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      
                      {/* Left Item Info */}
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl border-2 border-b-4 flex items-center justify-center text-xl flex-shrink-0 shadow-sm ${item.color}`}>
                          {item.icon}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-slate-800">{item.label}</span>
                            {hasCustom ? (
                              <span className="px-2 py-0.5 text-[10px] font-black uppercase bg-amber-200 text-amber-900 rounded-full border border-amber-300">
                                Custom File
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-slate-100 text-slate-500 rounded-full">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-slate-500 mt-0.5">{item.description}</p>
                          {fileName && (
                            <p className="text-[11px] font-bold text-amber-700 mt-1 truncate max-w-xs">
                              📄 {fileName}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Right Action Buttons */}
                      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                        
                        {/* Test Listen / Preview */}
                        <button
                          type="button"
                          onClick={() => handlePreview(item.key)}
                          className={`px-3 py-2 rounded-xl font-black text-xs border-2 border-b-4 transition-all cursor-pointer flex items-center gap-1.5 active:translate-y-0.5 ${
                            isPlaying
                              ? 'bg-rose-500 text-white border-rose-600 border-b-rose-700'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200 border-b-indigo-300 hover:bg-indigo-100'
                          }`}
                          title="Preview sound"
                        >
                          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                          <span>{isPlaying ? 'Stop' : 'Preview'}</span>
                        </button>

                        {/* Custom Audio Upload Button */}
                        <label className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 border-2 border-emerald-300 border-b-4 border-b-emerald-400 hover:bg-emerald-100 font-black text-xs transition-all cursor-pointer flex items-center gap-1.5 active:translate-y-0.5">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload File</span>
                          <input
                            type="file"
                            accept="audio/mp3,audio/wav,audio/ogg,audio/m4a,audio/*"
                            onChange={(e) => handleFileUpload(item.key, e)}
                            className="hidden"
                          />
                        </label>

                        {/* Reset to Default Button */}
                        {hasCustom && (
                          <button
                            type="button"
                            onClick={() => handleResetItem(item.key)}
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border-2 border-slate-300 border-b-4 border-b-slate-400 transition-all cursor-pointer"
                            title="Reset to default sound"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}

                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-50 border-t-2 border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs font-bold text-slate-500">
            Supports `.mp3`, `.wav`, `.ogg`, `.m4a` audio formats.
          </p>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-3 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-black text-sm border-2 border-slate-300 border-b-4 border-b-slate-400 transition-all cursor-pointer active:translate-y-0.5"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={savedSuccess}
              className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm border-2 border-emerald-600 border-b-4 border-b-emerald-700 shadow-lg transition-all cursor-pointer flex items-center gap-2 active:translate-y-0.5 disabled:opacity-80"
            >
              {savedSuccess ? (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Saved Successfully!</span>
                </>
              ) : (
                <>
                  <Check className="w-5 h-5" />
                  <span>SAVE SOUND SETTINGS</span>
                </>
              )}
            </button>
          </div>
        </div>

      </motion.div>
    </div>,
    document.body
  );
}
