import React from 'react';
import { QuizQuestion } from '../../types';
import {
  CheckCircle2,
  Edit3,
  FileText,
  ArrowLeftRight,
  PenTool,
  Mic,
  Headphones,
} from 'lucide-react';
import { storage } from '../../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { detectAudioMimeType } from '../../utils/audioUtils';

export const QUESTION_TYPE_CONFIG: Record<string, {
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bgCard: string;
  borderCard: string;
  badgeBg: string;
  badgeText: string;
  numberBg: string;
  activeBtnBg: string;
  defaultPrompt?: string;
}> = {
  'multiple-choice': {
    label: 'Trắc nghiệm',
    shortLabel: 'Trắc nghiệm',
    icon: CheckCircle2,
    color: 'sky',
    bgCard: 'bg-sky-50/30 border-sky-200/90 hover:border-sky-300',
    borderCard: 'border-sky-200',
    badgeBg: 'bg-sky-100 text-sky-800 border-sky-200',
    badgeText: 'text-sky-800',
    numberBg: 'bg-sky-600 text-white',
    activeBtnBg: 'bg-sky-600 text-white border-sky-600 shadow-xs'
  },
  'fill-blank': {
    label: 'Điền từ',
    shortLabel: 'Điền từ',
    icon: Edit3,
    color: 'emerald',
    bgCard: 'bg-emerald-50/30 border-emerald-200/90 hover:border-emerald-300',
    borderCard: 'border-emerald-200',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    badgeText: 'text-emerald-800',
    numberBg: 'bg-emerald-600 text-white',
    activeBtnBg: 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
  },
  'cloze': {
    label: 'Đoạn văn điền từ',
    shortLabel: 'Đoạn văn',
    icon: FileText,
    color: 'purple',
    bgCard: 'bg-purple-50/30 border-purple-200/90 hover:border-purple-300',
    borderCard: 'border-purple-200',
    badgeBg: 'bg-purple-100 text-purple-800 border-purple-200',
    badgeText: 'text-purple-800',
    numberBg: 'bg-purple-600 text-white',
    activeBtnBg: 'bg-purple-600 text-white border-purple-600 shadow-xs'
  },
  'ordering': {
    label: 'Sắp xếp câu',
    shortLabel: 'Sắp xếp',
    icon: ArrowLeftRight,
    color: 'amber',
    bgCard: 'bg-amber-50/30 border-amber-200/90 hover:border-amber-300',
    borderCard: 'border-amber-200',
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
    badgeText: 'text-amber-800',
    numberBg: 'bg-amber-600 text-white',
    activeBtnBg: 'bg-amber-600 text-white border-amber-600 shadow-xs'
  },
  'essay': {
    label: 'Tự luận',
    shortLabel: 'Tự luận',
    icon: PenTool,
    color: 'teal',
    bgCard: 'bg-teal-50/30 border-teal-200/90 hover:border-teal-300',
    borderCard: 'border-teal-200',
    badgeBg: 'bg-teal-100 text-teal-800 border-teal-200',
    badgeText: 'text-teal-800',
    numberBg: 'bg-teal-600 text-white',
    activeBtnBg: 'bg-teal-600 text-white border-teal-600 shadow-xs'
  },
  'audio': {
    label: 'Ghi âm',
    shortLabel: 'Ghi âm',
    icon: Mic,
    color: 'rose',
    bgCard: 'bg-rose-50/30 border-rose-200/90 hover:border-rose-300',
    borderCard: 'border-rose-200',
    badgeBg: 'bg-rose-100 text-rose-800 border-rose-200',
    badgeText: 'text-rose-800',
    numberBg: 'bg-rose-600 text-white',
    activeBtnBg: 'bg-rose-600 text-white border-rose-600 shadow-xs'
  },
  'listen-fill': {
    label: 'Nghe & Chép chính tả',
    shortLabel: 'Nghe & Chép',
    icon: Headphones,
    color: 'indigo',
    bgCard: 'bg-indigo-50/30 border-indigo-200/90 hover:border-indigo-300',
    borderCard: 'border-indigo-200',
    badgeBg: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    badgeText: 'text-indigo-800',
    numberBg: 'bg-indigo-600 text-white',
    activeBtnBg: 'bg-indigo-600 text-white border-indigo-600 shadow-xs',
    defaultPrompt: 'Lắng nghe và chép lại câu tiếng Anh chính xác:'
  }
};

export const normalizeHomeworkText = (text: string) => {
  return text.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()?"']/g, "").replace(/\s{2,}/g, " ");
};

function getExtFromAudioMime(mimeType: string): string {
  if (mimeType.includes('wav')) return 'wav';
  if (mimeType.includes('ogg')) return 'ogg';
  if (mimeType.includes('webm')) return 'webm';
  return 'mp3';
}

export const ensureQuizAudioData = async (questions: QuizQuestion[]): Promise<QuizQuestion[]> => {
  if (!questions || questions.length === 0) return questions;

  const processSingleQuestion = async (q: QuizQuestion): Promise<QuizQuestion> => {
    const textToPlay = q.correctText || q.questionText;
    let currentAudioData = q.audioData;

    if ((q.type === 'listen-fill' || q.type === 'audio') && textToPlay && !currentAudioData) {
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: textToPlay, gender: 'Female' })
        });
        if (res.ok) {
          const data = await res.json();
          if (data.audioData) {
            currentAudioData = data.audioData;
          }
        }
      } catch (e) {
        console.warn('Could not pre-generate audio for question:', e);
      }
    }

    const isInlineBase64Audio =
      Boolean(currentAudioData) &&
      !currentAudioData!.startsWith('http') &&
      !currentAudioData!.startsWith('blob:') &&
      !currentAudioData!.startsWith('tts_vault:') &&
      !currentAudioData!.startsWith('tts_prompt:');

    if (currentAudioData && (currentAudioData.startsWith('data:audio') || isInlineBase64Audio)) {
      try {
        const detectedMime = detectAudioMimeType(currentAudioData);
        const commaIdx = currentAudioData.indexOf(',');
        const base64String = commaIdx >= 0 ? currentAudioData.slice(commaIdx + 1) : currentAudioData;

        const cleanB64 = base64String.replace(/\s+/g, '');
        const byteCharacters = atob(cleanB64);
        const byteArray = new Uint8Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteArray[i] = byteCharacters.charCodeAt(i);
        }
        const blob = new Blob([byteArray], { type: detectedMime });
        const ext = getExtFromAudioMime(detectedMime);

        const storageRef = ref(storage, `quiz_audio/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`);
        const snapshot = await uploadBytes(storageRef, blob);
        const downloadUrl = await getDownloadURL(snapshot.ref);

        return { ...q, audioData: downloadUrl };
      } catch (uploadError) {
        console.error('Error uploading TTS audio to Storage:', uploadError);
        return { ...q, audioData: currentAudioData };
      }
    }

    return { ...q, audioData: currentAudioData };
  };

  const processedQuestions: QuizQuestion[] = new Array(questions.length);
  const CONCURRENCY = 3;
  for (let i = 0; i < questions.length; i += CONCURRENCY) {
    const batch = questions.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map((q) => processSingleQuestion(q)));
    results.forEach((res, offset) => {
      processedQuestions[i + offset] = res;
    });
  }

  return processedQuestions;
};
