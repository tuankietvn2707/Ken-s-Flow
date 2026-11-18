export interface DraftUnitItem {
  title: string;
  description?: string;
  subUnits?: { title: string; description?: string }[];
}

export interface UploadedBookFile {
  name: string;
  type: string;
  size: number;
  data: string;
}

export const COLOR_OPTIONS = [
  { name: 'Sky Blue', color: '#0284c7' },
  { name: 'Emerald Green', color: '#059669' },
  { name: 'Purple Violet', color: '#7c3aed' },
  { name: 'Amber Gold', color: '#d97706' },
  { name: 'Rose Red', color: '#e11d48' },
  { name: 'Teal Ocean', color: '#0d9488' },
  { name: 'Indigo Night', color: '#4f46e5' },
  { name: 'Cyan Modern', color: '#0891b2' },
];

export const INITIAL_CUSTOM_UNITS: DraftUnitItem[] = [
  {
    title: 'Unit 1: Getting Started',
    description: 'Khởi động & làm quen cấu trúc bài học',
    subUnits: [
      { title: '1.1 Vocabulary & Warm-up', description: 'Từ vựng trọng tâm' },
      { title: '1.2 Grammar Point & Structures', description: 'Ngữ pháp cơ bản' },
      { title: '1.3 Speaking & Practice', description: 'Thực hành giao tiếp' },
    ],
  },
  {
    title: 'Unit 2: Daily Life & Routines',
    description: 'Thói quen hằng ngày và sinh hoạt',
    subUnits: [
      { title: '2.1 Vocabulary: Daily actions', description: 'Từ vựng sinh hoạt' },
      { title: '2.2 Grammar: Present Simple', description: 'Thì hiện tại đơn' },
    ],
  },
  {
    title: 'Unit 3: Communication & Skills',
    description: 'Kỹ năng phản xạ và bài tập ứng dụng',
    subUnits: [
      { title: '3.1 Listening & Comprehension', description: 'Luyện nghe hiểu' },
      { title: '3.2 Review & Mini-Test', description: 'Kiểm tra tiến độ' },
    ],
  },
];

export function buildGeneratedUnits(count: number): DraftUnitItem[] {
  return Array.from({ length: count }, (_, i) => {
    const num = i + 1;
    return {
      title: `Unit ${num}: Bài học ${num}`,
      description: `Chủ đề và kiến thức trọng tâm Unit ${num}`,
      subUnits: [
        { title: `${num}.1 Vocabulary & Warm-up`, description: 'Từ vựng & khởi động' },
        { title: `${num}.2 Grammar Point`, description: 'Ngữ pháp & mẫu câu' },
        { title: `${num}.3 Practice & Application`, description: 'Thực hành giao tiếp' },
        { title: `${num}.4 Review & Checkpoint`, description: 'Tổng kết bài học' },
      ],
    };
  });
}

export function buildFallbackScannedUnits(cleanTitleGuess: string): DraftUnitItem[] {
  return Array.from({ length: 8 }, (_, i) => {
    const num = i + 1;
    return {
      title: `Unit ${num}: ${cleanTitleGuess || 'Bài học'} - Phần ${num}`,
      description: `Nội dung trọng tâm và kỹ năng bài học ${num}`,
      subUnits: [
        { title: `${num}.1 Vocabulary & Warm-up`, description: 'Từ vựng và khái niệm mở đầu' },
        { title: `${num}.2 Grammar & Key Structures`, description: 'Ngữ pháp và mẫu câu trọng tâm' },
        { title: `${num}.3 Practice & Exercises`, description: 'Thực hành và bài tập củng cố' },
        { title: `${num}.4 Review & Checkpoint`, description: 'Tổng kết & kiểm tra tiến độ' },
      ],
    };
  });
}

export function parsePastedUnitsLines(pasteUnitsText: string): DraftUnitItem[] {
  const lines = pasteUnitsText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  return lines.map((line, idx) => {
    const num = idx + 1;
    let title = line;
    let desc = '';

    if (line.includes(':')) {
      const [t, d] = line.split(':');
      title = t.trim();
      desc = d?.trim() || '';
    } else if (line.includes(' - ')) {
      const [t, d] = line.split(' - ');
      title = t.trim();
      desc = d?.trim() || '';
    }

    if (!title.match(/^(Unit|Chương|Bài|Module)\s*\d+/i)) {
      title = `Unit ${num}: ${title}`;
    }

    return {
      title,
      description: desc,
      subUnits: [
        { title: `${num}.1 Vocabulary & Warm-up`, description: 'Từ vựng khởi động' },
        { title: `${num}.2 Grammar & Practice`, description: 'Ngữ pháp & bài tập' },
        { title: `${num}.3 Review & Test`, description: 'Tổng kết & kiểm tra' },
      ],
    };
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
