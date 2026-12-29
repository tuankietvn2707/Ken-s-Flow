import React, { createContext, useContext } from 'react';
import { Users } from 'lucide-react';
import type { ThemeSharing } from '../../hooks/usePortalTheme';
import { themeNames } from '../../utils/portalTheme';
import type { ThemeSettings } from '../../types/theme';

export const ThemeSharingContext = createContext<ThemeSharing | null>(null);

export function PortalThemeSwitch({
  theme,
  compact = false,
}: {
  theme: ThemeSettings['activeThemeId'];
  compact?: boolean;
}) {
  const sharing = useContext(ThemeSharingContext);
  if (!sharing) return null;
  const { enabled, status, toggle, retry } = sharing;
  const label = {
    ready: 'Đồng bộ với học viên',
    loading: 'Đang kiểm tra…',
    offline: 'Chờ kết nối',
    saving: 'Đang đồng bộ…',
    error: 'Thử lại đồng bộ',
  }[status];
  const button = (
    <button
      type="button"
      role={status === 'error' ? 'button' : 'switch'}
      aria-checked={status === 'error' ? undefined : enabled}
      onClick={status === 'error' ? retry : toggle}
      disabled={status !== 'ready' && status !== 'error'}
      title={
        enabled
          ? 'Tắt để học viên dùng lại giao diện cá nhân'
          : 'Áp dụng ' + themeNames[theme] + ' cho toàn bộ học viên'
      }
      className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-extrabold cursor-pointer disabled:cursor-wait transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
        enabled
          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
      }`}
    >
      <Users size={15} aria-hidden="true" />
      {label}
      {status !== 'error' && (
        <span
          aria-hidden="true"
          className={`relative w-8 h-4 rounded-full shrink-0 ${enabled ? 'bg-emerald-700' : 'bg-slate-400'}`}
        >
          <span
            className={`absolute top-0.5 left-0.5 size-3 rounded-full bg-white shadow-sm transition-transform ${enabled ? 'translate-x-4' : ''}`}
          />
        </span>
      )}
    </button>
  );
  if (compact) return button;
  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
      <div className="flex flex-wrap gap-2 justify-between items-center">
        <h4 className="font-black text-emerald-950 text-sm">Cổng học viên</h4>
        {button}
      </div>
      <p className="mt-2 text-xs font-semibold leading-relaxed text-emerald-950" role="status">
        {status === 'error' ? (
          'Chưa đọc được cài đặt. Hãy kiểm tra kết nối và thử lại.'
        ) : status !== 'ready' ? (
          'Đang chờ máy chủ xác nhận trạng thái đồng bộ.'
        ) : enabled ? (
          <>
            Tất cả học viên đang dùng <b>{themeNames[theme]}</b>. Khi bạn đổi chủ đề, cổng học viên sẽ tự
            cập nhật. Tắt đồng bộ để khôi phục giao diện cá nhân.
          </>
        ) : (
          <>
            Bật để áp dụng <b>{themeNames[theme]}</b> và các thay đổi tiếp theo cho tất cả học viên.
          </>
        )}
      </p>
    </section>
  );
}
