import React, { useEffect, useRef, useState } from 'react';
import { Clock3, Flag, ArrowRight, X, Check, BookmarkCheck } from 'lucide-react';
import {
  attempt,
  answered,
  clockAt,
  criteria,
  manual,
  modes,
  sectionsFor,
  skills,
  updateAttempt,
} from '../../../lib/assessment';
import type { QuizQuestion } from '../../../types';
import type { DuolingoQuizProps } from '../DuolingoQuiz';
import { playTextToSpeech, cancelCurrentAudio } from '../../../utils/audioUtils';
import { MultipleChoiceQuestion } from './MultipleChoiceQuestion';
import { FillBlankQuestion } from './FillBlankQuestion';
import { ClozeQuestion } from './ClozeQuestion';
import { OrderingQuestion } from './OrderingQuestion';
import { EssayQuestion } from './EssayQuestion';
import { AudioQuestion } from './AudioQuestion';

function Response({
  q,
  value,
  change,
}: {
  q: QuizQuestion;
  value: string | number;
  change: (value: string | number) => void;
}) {
  const [blank, setBlank] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const refs = useRef<HTMLDivElement[]>([]);
  useEffect(() => () => cancelCurrentAudio(), []);
  const input = { value: String(value ?? ''), onChange: change };
  switch (q.type) {
    case 'essay':
      return <EssayQuestion {...input} />;
    case 'audio':
      return (
        <>
          <p className="mb-2 text-sm">Hãy dừng và nghe lại bản ghi trước khi chuyển câu hoặc hết giờ.</p>
          <AudioQuestion {...input} />
        </>
      );
    case 'fill-blank':
      return <FillBlankQuestion question={q} {...input} />;
    case 'cloze':
      return (
        <ClozeQuestion
          question={q}
          {...input}
          selectedBlankIndex={blank}
          setSelectedBlankIndex={setBlank}
        />
      );
    case 'ordering':
    case 'listen-fill':
      return (
        <OrderingQuestion
          type={q.type}
          question={q}
          {...input}
          isPlaying={playing}
          setIsPlaying={setPlaying}
          visualizerRefs={refs}
          playAudio={(rate, state, data) =>
            playTextToSpeech(q.correctText || '', rate, q.audioData, state, data)
          }
        />
      );
    default:
      return (
        <MultipleChoiceQuestion
          question={q}
          selectedOpt={Number(value ?? -1)}
          checkedState={answered(q, value) ? 'selected' : 'idle'}
          onOptionSelect={change}
        />
      );
  }
}
const secondary =
  'inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 font-bold text-sm border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40';
const primary =
  'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold text-white bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50';
export function TimedQuiz({
  cls,
  quizAnswers: a,
  setQuizAnswers: set,
  autoSaveStatus,
  submittingAnswer: busy,
  handleSubmitQuiz: submit,
  onClose,
  fileError,
}: DuolingoQuizProps) {
  const config = cls.assessment!,
    exam = config.mode === 'exam',
    meta = attempt(a);
  const parts = sectionsFor(cls.homeworkQuiz || [], config);
  const [now, tick] = useState(Date.now);
  const [cursor, move] = useState({ part: 0, index: 0 });
  const sent = useRef(false);
  const storageKey =
    'tf_clock_' +
    cls.studentId +
    '_' +
    cls.id +
    '_' +
    config.version +
    '_' +
    (cls.assessment?.retake || 0);
  const [cached, remember] = useState(() => {
    try {
      return Number(localStorage.getItem(storageKey)) || 0;
    } catch {
      return 0;
    }
  });
  const started = meta.startedAt && cached ? Math.min(meta.startedAt, cached) : meta.startedAt || cached;
  const { index, seconds } = clockAt(
    parts.map((p) => p.minutes),
    started || now,
    now,
  );
  const part = parts[index];
  const position = index === cursor.part ? cursor.index : 0;
  const q = part?.questions[position];
  const flags = meta.flags || [];
  const done = part?.questions.filter((item) => answered(item, a[item.id])).length || 0;
  const final = index === parts.length - 1;
  const jump = (i: number) => {
    move({ part: index, index: i });
    document.getElementById('timed-body')?.scrollTo(0, 0);
  };
  const start = (time: number) => {
    if (!cls.id.startsWith('preview-')) {
      try {
        localStorage.setItem(storageKey, String(time));
      } catch {}
    }
    remember(time);
    tick(Date.now());
    set((prev) => updateAttempt(prev, { startedAt: time }));
  };
  useEffect(() => {
    if (cached && started === cached && cached !== meta.startedAt)
      set((prev) => updateAttempt(prev, { startedAt: cached }));
  }, [cached, meta.startedAt, set, started]);
  useEffect(() => {
    if (!started) return;
    const id = setInterval(() => tick(Date.now()), 500);
    const sync = () => tick(Date.now());
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [started]);
  useEffect(() => {
    if (started && seconds === 0 && !busy && !sent.current) {
      sent.current = true;
      submit(cls, false);
    }
  }, [started, seconds, busy, submit, cls]);
  useEffect(() => {
    document.getElementById('timed-body')?.scrollTo(0, 0);
  }, [index]);
  const finish = () => {
    const remaining = part.questions.length - done;
    const marked = part.questions.filter((item) => flags.includes(item.id)).length;
    if (
      !window.confirm(
        'Còn ' +
          remaining +
          ' câu chưa hoàn thành và ' +
          marked +
          ' câu đánh dấu trong phần này. ' +
          (final ? 'Xác nhận nộp bài?' : 'Sang phần tiếp theo? Bạn không thể quay lại phần này.'),
      )
    )
      return;
    const live = clockAt(
      parts.map((p) => p.minutes),
      started,
      Date.now(),
    );
    if (live.index !== index || !live.seconds) {
      tick(Date.now());
      return;
    }
    if (final) {
      submit(cls, false);
      return;
    }
    start(Date.now() - parts.slice(0, index + 1).reduce((sum, p) => sum + p.minutes * 60000, 0));
  };
  const title = exam
    ? 'Phần ' + (index + 1) + ' / ' + parts.length + ' · ' + skills[part?.skill!]
    : 'Kiểm tra';
  const clock =
    String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  return (
    <div
      role="dialog"
      aria-label={modes[config.mode]}
      id="timed-body"
      className="fixed inset-0 z-[200] overflow-y-auto bg-slate-50 text-slate-800"
    >
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-wider text-indigo-700">
              {started ? title : modes[config.mode]}
            </p>
            <h1 className="truncate font-extrabold">{cls.topic}</h1>
          </div>
          {started > 0 && (
            <div
              role="timer"
              className={
                'flex items-center gap-2 rounded-xl px-3 py-2 font-mono font-bold ' +
                (seconds < 60 ? 'bg-rose-100 text-rose-800' : 'bg-indigo-50 text-indigo-800')
              }
            >
              <Clock3 size={17} />
              {clock}
            </div>
          )}
          <button className={secondary} disabled={busy} onClick={onClose} aria-label="Đóng">
            <X size={17} />
          </button>
        </div>
      </header>
      {fileError && (
        <p role="alert" className="mx-auto max-w-4xl p-3 text-rose-700">
          {fileError}
        </p>
      )}
      {!q ? (
        <p className="p-8 text-center">Phần thi thiếu câu hỏi. Hãy liên hệ giáo viên.</p>
      ) : !started ? (
        <section className="mx-auto mt-8 max-w-xl space-y-5 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
          <Clock3 className="text-indigo-600" size={36} />
          <h2 className="text-2xl font-black">Sẵn sàng làm bài?</h2>
          {parts.map((p, i) => (
            <div className="flex justify-between rounded-xl bg-slate-50 p-3 font-bold" key={p.id}>
              <span>
                {exam ? i + 1 + '. ' + skills[p.skill!] : 'Kiểm tra'} · {p.questions.length} câu
              </span>
              <span>{p.minutes} phút</span>
            </div>
          ))}
          <p>
            Thang điểm {config.scale}. Bạn có thể đánh dấu và quay lại câu hỏi{' '}
            {exam ? 'trong từng phần' : ''}. {exam ? 'Hết giờ sẽ chuyển phần và khóa phần trước. ' : ''}
            Đáp án hiện sau khi nộp.
          </p>
          <p className="text-sm text-slate-600">
            Thời gian vẫn chạy khi thoát. Giữ trang mở để tự nộp khi hết giờ. Hãy kiểm tra kết nối mạng
            và lưu bản ghi trước khi chuyển câu.
          </p>
          <button className={primary} onClick={() => start(Date.now())}>
            Bắt đầu làm bài <ArrowRight size={17} />
          </button>
        </section>
      ) : !seconds ? (
        <div className="p-10 text-center">
          <h2 className="mb-4 font-bold">Hết giờ · {busy ? 'Đang nộp bài…' : 'Chờ xác nhận nộp bài'}</h2>
          <button className={primary} disabled={busy} onClick={() => submit(cls, false)}>
            Thử nộp lại
          </button>
        </div>
      ) : (
        <div className="mx-auto grid max-w-6xl items-start gap-5 p-3 sm:p-6 lg:grid-cols-[1fr_17rem]">
          <aside className="rounded-2xl border border-slate-200 bg-white p-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1">
            <div className="flex justify-between text-sm font-bold">
              <span>
                Đã làm {done}/{part.questions.length}
              </span>
              <span className={autoSaveStatus === 'error' ? 'text-rose-700' : 'text-slate-500'}>
                {
                  { saving: 'Đang lưu…', saved: 'Đã lưu', idle: '', error: 'Lỗi lưu nháp' }[
                    autoSaveStatus
                  ]
                }
              </span>
            </div>
            <div className="my-3 flex max-h-40 flex-wrap gap-2 overflow-auto p-1 lg:max-h-[45vh]">
              {part.questions.map((item, i) => (
                <button
                  disabled={busy}
                  aria-label={'Câu ' + (i + 1)}
                  key={item.id}
                  onClick={() => jump(i)}
                  className={
                    'relative h-9 w-9 rounded-lg text-sm font-bold ' +
                    (i === position
                      ? 'bg-indigo-700 text-white'
                      : answered(item, a[item.id])
                        ? 'bg-teal-100 text-teal-900'
                        : 'bg-slate-100')
                  }
                >
                  {i + 1}
                  {flags.includes(item.id) && (
                    <Flag size={14} className="absolute -right-1 -top-1 fill-amber-400 text-amber-600" />
                  )}
                </button>
              ))}
            </div>
            <button disabled={busy} onClick={finish} className={primary + ' w-full'}>
              {final ? 'Nộp bài' : 'Kết thúc phần'} <Check size={16} />
            </button>
          </aside>
          <main className="min-w-0 space-y-4">
            {(part.passage || part.audioUrl) && (
              <section
                key={part.id}
                className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-5"
              >
                {part.audioUrl && (
                  <audio controls preload="metadata" className="w-full" src={part.audioUrl} />
                )}
                <p className="max-h-64 overflow-auto whitespace-pre-wrap leading-7">{part.passage}</p>
              </section>
            )}
            <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-center justify-between">
                <strong className="text-indigo-700">Câu {position + 1}</strong>
                <button
                  disabled={busy}
                  className={secondary}
                  onClick={() =>
                    set((prev) =>
                      updateAttempt(prev, {
                        flags: flags.includes(q.id)
                          ? flags.filter((id) => id !== q.id)
                          : [...flags, q.id],
                      }),
                    )
                  }
                >
                  {flags.includes(q.id) ? (
                    <>
                      <BookmarkCheck size={16} />
                      Bỏ đánh dấu
                    </>
                  ) : (
                    <>
                      <Flag size={16} />
                      Đánh dấu
                    </>
                  )}
                </button>
              </div>
              <h2 className="whitespace-pre-wrap text-xl font-extrabold">
                {q.type === 'ordering'
                  ? 'Sắp xếp các từ thành câu đúng'
                  : q.type === 'cloze'
                    ? 'Điền từ vào đoạn văn'
                    : q.questionText}
              </h2>
              {exam && manual(q) && (
                <p className="text-sm font-bold text-indigo-700">Tiêu chí · {criteria(q).join(' · ')}</p>
              )}
              <div inert={busy} key={q.id}>
                <Response
                  q={q}
                  value={a[q.id]}
                  change={(v) => {
                    const live = clockAt(
                      parts.map((p) => p.minutes),
                      started,
                      Date.now(),
                    );
                    if (live.seconds && live.index === index) set((prev) => ({ ...prev, [q.id]: v }));
                  }}
                />
              </div>
              <div className="flex justify-between">
                <button
                  className={secondary}
                  disabled={busy || !position}
                  onClick={() => jump(position - 1)}
                >
                  Câu trước
                </button>
                {position + 1 < part.questions.length ? (
                  <button className={primary} disabled={busy} onClick={() => jump(position + 1)}>
                    Câu tiếp <ArrowRight size={16} />
                  </button>
                ) : (
                  <button className={primary} disabled={busy} onClick={finish}>
                    {final ? 'Nộp bài' : 'Kết thúc phần'}
                  </button>
                )}
              </div>
            </section>
          </main>
        </div>
      )}
    </div>
  );
}
