import { MediaSubtitleCue } from '../../types';

/**
 * Converts seconds to MM:SS or HH:MM:SS format
 */
export function formatMediaTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Parses time string (00:01:23.450 or 01:23,450 or 01:23 or 83.5) into seconds
 */
export function parseTimestampToSeconds(timestamp: string): number {
  if (!timestamp) return 0;
  const clean = timestamp.trim().replace(',', '.');
  
  // Direct number check
  if (!clean.includes(':')) {
    const num = parseFloat(clean);
    return isNaN(num) ? 0 : num;
  }

  const parts = clean.split(':');
  if (parts.length === 3) {
    const hours = parseFloat(parts[0]) || 0;
    const minutes = parseFloat(parts[1]) || 0;
    const seconds = parseFloat(parts[2]) || 0;
    return hours * 3600 + minutes * 60 + seconds;
  } else if (parts.length === 2) {
    const minutes = parseFloat(parts[0]) || 0;
    const seconds = parseFloat(parts[1]) || 0;
    return minutes * 60 + seconds;
  }
  return 0;
}

/**
 * Parses SRT / VTT / Timestamped text into MediaSubtitleCue array
 */
export function parseSubtitleText(rawText: string): MediaSubtitleCue[] {
  if (!rawText || !rawText.trim()) return [];

  const cues: MediaSubtitleCue[] = [];
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Case 1: Standard VTT / SRT format with "-->"
  if (normalized.includes('-->')) {
    const blocks = normalized.split(/\n\s*\n+/);
    let index = 0;

    for (const block of blocks) {
      const lines = block.trim().split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length === 0) continue;

      let timeLineIndex = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('-->')) {
          timeLineIndex = i;
          break;
        }
      }

      if (timeLineIndex !== -1) {
        const timeLine = lines[timeLineIndex];
        const [startStr, endStr] = timeLine.split('-->').map(s => s.trim().split(' ')[0]);
        const start = parseTimestampToSeconds(startStr);
        const end = parseTimestampToSeconds(endStr) || (start + 3);

        const textLines = lines.slice(timeLineIndex + 1);
        const fullText = textLines.join('\n').replace(/<[^>]*>/g, ''); // strip html tags
        
        // Check if bilingual separated by "||" or " - VI: " or similar
        let text = fullText;
        let translation: string | undefined = undefined;
        
        if (fullText.includes('||')) {
          const [en, vi] = fullText.split('||');
          text = en.trim();
          translation = vi.trim();
        } else if (textLines.length >= 2 && (textLines[1].startsWith('[VI]') || textLines[1].startsWith('VI:') || textLines[1].startsWith('Dịch:'))) {
          text = textLines[0];
          translation = textLines.slice(1).join(' ').replace(/^(\[VI\]|VI:|Dịch:)\s*/i, '').trim();
        }

        if (text) {
          cues.push({
            id: `cue-${index++}`,
            start,
            end: end > start ? end : start + 3,
            text,
            translation
          });
        }
      }
    }
  } else {
    // Case 2: Bracket timestamps format like:
    // [00:12] Hello everyone
    // [00:15 - 00:20] Welcome to lesson 1
    // 01:25: How are you today?
    const lines = normalized.split('\n').map(l => l.trim()).filter(Boolean);
    let index = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const match = line.match(/^\[?(\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?)\]?(?:\s*(?:-|-->|đến)\s*\[?(\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?)\]?)?[:\s-]+(.*)$/);

      if (match) {
        const start = parseTimestampToSeconds(match[1]);
        const endStr = match[2];
        const content = match[3]?.trim();

        if (content) {
          let end = endStr ? parseTimestampToSeconds(endStr) : 0;
          if (!end || end <= start) {
            // Default 3-5 seconds or until next cue
            end = start + 4;
          }

          let text = content;
          let translation: string | undefined = undefined;
          if (content.includes('||')) {
            const [en, vi] = content.split('||');
            text = en.trim();
            translation = vi.trim();
          }

          cues.push({
            id: `cue-${index++}`,
            start,
            end,
            text,
            translation
          });
        }
      }
    }
  }

  // Sort cues by start time
  return cues.sort((a, b) => a.start - b.start);
}

/**
 * Finds the currently active subtitle cue at a given timestamp
 */
export function getActiveCue(cues: MediaSubtitleCue[], currentTime: number): MediaSubtitleCue | null {
  if (!cues || cues.length === 0) return null;
  return cues.find(cue => currentTime >= cue.start && currentTime <= cue.end) || null;
}

/**
 * Converts cues back into standard VTT string format
 */
export function exportToVTT(cues: MediaSubtitleCue[]): string {
  let vtt = 'WEBVTT\n\n';
  cues.forEach((cue, idx) => {
    const startStr = formatVttTimestamp(cue.start);
    const endStr = formatVttTimestamp(cue.end);
    vtt += `${idx + 1}\n${startStr} --> ${endStr}\n${cue.text}${cue.translation ? `\n|| ${cue.translation}` : ''}\n\n`;
  });
  return vtt;
}

function formatVttTimestamp(secs: number): string {
  const hrs = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  const ms = Math.floor((secs % 1) * 1000);
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
}
