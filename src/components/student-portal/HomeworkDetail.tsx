import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ClassSession } from '../../types';
import { needsDetail, type DetailKind, type portalLoader } from '../../lib/portalHomework';

export const HomeworkContext = createContext<ReturnType<typeof portalLoader> | null>(null);

export function HomeworkDetail({cls, kind, children}: {
  cls: ClassSession;
  kind: DetailKind;
  children: (full: ClassSession) => React.ReactNode;
}) {
  const load = useContext(HomeworkContext);
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<{source: ClassSession; kind: DetailKind; full?: ClassSession}>();
  useEffect(() => {
    if (!load || !needsDetail(cls, kind)) return;
    let active = true;
    load(cls, kind).then(
      full => { if (active) setResult({source: cls, kind, full}); },
      () => { if (active) setResult({source: cls, kind}); }
    );
    return () => { active = false; };
  }, [cls, kind, load, attempt]);

  if (!needsDetail(cls, kind)) return <>{children(cls)}</>;
  if (result?.source !== cls || result.kind !== kind)
    return <p role="status" className="text-sm text-slate-600">Đang tải nội dung…</p>;
  if (result.full) return <>{children(result.full)}</>;
  return <p role="alert" className="text-sm text-amber-800">
    Chưa tải đủ nội dung. Bài đã lưu vẫn được giữ nguyên.{' '}
    <button type="button" className="font-bold underline" onClick={() => {
      setResult(undefined);
      retry(n => n + 1);
    }}>Thử lại</button>
  </p>;
}
