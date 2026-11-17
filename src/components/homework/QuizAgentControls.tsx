import type { QuizAgentMode } from '../../types/quizGeneration';
import type { QuizGenerationProgress } from '../../services/quizGenerationService';

interface Props {
  mode: QuizAgentMode;
  onModeChange: (mode: QuizAgentMode) => void;
  busy: boolean;
  readingFile: boolean;
  progress: QuizGenerationProgress | null;
  notes: string[];
  onCancel: () => void;
}

export function QuizAgentControls({ mode, onModeChange, busy, readingFile, progress, notes, onCancel }: Props) {
  return (
    <div className="space-y-2 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 font-bold text-indigo-950">
          <input type="checkbox" checked={mode === 'reviewed'} disabled={busy || readingFile}
            onChange={event => onModeChange(event.target.checked ? 'reviewed' : 'quick')} />
          Agent hỗ trợ soạn và rà soát
        </label>
        {busy && <button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-600">Dừng tạo</button>}
      </div>
      <p className="leading-relaxed text-indigo-800/80">
        {mode === 'reviewed' ? 'Agent soạn câu hỏi, sau đó agent rà soát đối chiếu đề và đáp án với nguồn. Chế độ này cần thêm thời gian và lượt gọi AI.' : 'Chế độ nhanh: soạn câu hỏi và kiểm tra cấu trúc. Giáo viên tự rà soát nội dung.'}
      </p>
      <p className="text-slate-500">PDF, Word (.docx), TXT hoặc ảnh • Tối đa 2 MB/file • Tạo tối đa 50 câu, chia từng nhóm nhỏ.</p>
      <div aria-live="polite" role="status" className="space-y-1 text-slate-600">
        {readingFile && <p>Đang đọc file nguồn…</p>}
        {progress && <p className="font-semibold">Đã tạo {progress.completed}/{progress.total} câu{busy && progress.completed < progress.total ? (mode === 'reviewed' ? ' — đang soạn và rà soát nhóm tiếp theo…' : ' — đang soạn nhóm tiếp theo…') : ''}</p>}
        {notes.map((note, index) => <p key={`${index}-${note}`}>{note}</p>)}
      </div>
    </div>
  );
}
