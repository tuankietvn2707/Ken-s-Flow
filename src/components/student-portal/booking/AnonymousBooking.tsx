import { Lock } from 'lucide-react';

export function AnonymousBooking() {
  return (
    <div className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2 py-2 text-center text-xs font-bold text-slate-600">
      <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Đăng ký bởi [ẩn danh]</span>
    </div>
  );
}
