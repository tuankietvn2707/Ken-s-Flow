import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { updateAction, portalBrowserHelp, rememberReloadTarget } from '../../utils/portalBrowser';
import { usePortalUpdate } from '../../hooks/usePortalUpdate';
import { preparePortalReload, readDeployment } from '../../utils/portalVersion';

interface Props {
  tutorId: string;
  busy: boolean;
}

export function StudentAppUpdateBanner({ tutorId, busy }: Props) {
  const { available, retry, announcement } = usePortalUpdate(tutorId);
  const [postponed, setPostponed] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [failed, setFailed] = useState(false);
  const action = updateAction(navigator.userAgent, busy, failed || retry);
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    setUpdating(false);
    setFailed(false);
    return () => {
      // A learner may have opened a quiz while the new worker was installing.
      request.current?.abort();
      request.current = null;
    };
  }, [busy, available]);

  if (!available || action === 'hidden' || postponed === available) return null;
  const keepSession = action === 'continue';

  async function reload() {
    if (!available || keepSession || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setUpdating(true);
    setFailed(false);
    const timeout = window.setTimeout(() => {
      controller.abort();
      if (request.current === controller) {
        request.current = null;
        setUpdating(false);
        setFailed(true);
      }
    }, 25000);
    try {
      const deployed = await readDeployment(controller.signal);
      if (controller.signal.aborted) return;
      if (deployed !== available) {
        setPostponed(available);
        return;
      }
      await preparePortalReload();
      if (controller.signal.aborted) return;
      if (!rememberReloadTarget(deployed)) {
        setFailed(true);
        return;
      }
      window.location.reload();
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setUpdating(false);
      }
    }
  }

  return (
    <aside className="portal-release" aria-label="Cập nhật cổng học viên">
      <div>
        <Sparkles size={21} aria-hidden="true" />
        <div role="status">
          <strong>{announcement?.title || 'Đã có phiên bản ' + available}</strong>
          <p className="portal-caption">
            {failed || retry
              ? 'Chưa cập nhật được. Bạn có thể tiếp tục học. ' + portalBrowserHelp(navigator.userAgent)
              : keepSession
                ? 'Bạn có thể tiếp tục học và mở lại liên kết gốc sau để nhận bản mới.'
                : announcement?.isMandatory
                  ? 'Giáo viên khuyến nghị cập nhật ngay khi bạn đã lưu bài.'
                  : 'Bạn có thể cập nhật sau khi học xong.'}
          </p>
          {announcement?.changelog && (
            <details>
              <summary>Nội dung cập nhật</summary>
              <p className="whitespace-pre-line">{announcement.changelog}</p>
            </details>
          )}
        </div>
        {!keepSession && (
          <button type="button" className="portal-cta" onClick={reload} disabled={updating}>
            <RefreshCw size={16} className={updating ? 'motion-safe:animate-spin' : ''} />
            {updating ? 'Đang cập nhật…' : 'Cập nhật'}
          </button>
        )}
        <button type="button" className="min-h-11 font-bold" disabled={updating}
          onClick={() => setPostponed(available)}>
          {keepSession ? 'Đóng' : 'Để sau'}
        </button>
      </div>
    </aside>
  );
}
