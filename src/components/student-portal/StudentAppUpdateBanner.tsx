import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { CURRENT_APP_VERSION } from '../../appVersion';
import { rememberReloadTarget, usePortalUpdate } from '../../hooks/usePortalUpdate';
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
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);
  const showDetails = !busy && announcement && announcement.id !== postponed;

  useEffect(() => {
    if (showDetails) dialog.current?.showModal();
  }, [showDetails]);

  useEffect(() => {
    setUpdating(false);
    setFailed(false);
    return () => {
      // A learner may have opened a quiz while the new worker was installing.
      request.current?.abort();
      request.current = null;
    };
  }, [busy, available]);

  if (!available || busy) return null;

  async function reload() {
    if (!available || request.current) return;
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
      await preparePortalReload();
      if (controller.signal.aborted) return;
      rememberReloadTarget(deployed);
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

  const action = (
    <button type="button" className="portal-cta" onClick={reload} disabled={updating}>
      <RefreshCw size={16} className={updating ? 'motion-safe:animate-spin' : ''} />
      {updating ? 'Đang cập nhật…' : failed || retry ? 'Tải lại lần nữa' : 'Tải lại trang'}
    </button>
  );
  const status = (
    <div role="status">
      <strong>Đã có phiên bản {available}</strong>
      <p className="portal-caption">
        {failed
          ? 'Chưa tải được bản mới. Hãy kiểm tra kết nối và thử lại.'
          : retry
            ? 'Bạn vẫn đang dùng ' + CURRENT_APP_VERSION + '. Hãy tải lại để nhận bản mới.'
            : 'Bạn đang dùng ' + CURRENT_APP_VERSION + '. Tải lại trang để cập nhật.'}
      </p>
    </div>
  );

  if (showDetails) {
    return (
      <dialog
        ref={dialog}
        className="portal-update-dialog portal-paper"
        aria-labelledby="update-heading"
        onCancel={event => {
          event.preventDefault();
          if (!announcement.isMandatory && !updating) setPostponed(announcement.id);
        }}
      >
        <h2 id="update-heading">{announcement.title || 'Cập nhật cổng học viên'}</h2>
        {status}
        <p className="whitespace-pre-line">{announcement.changelog}</p>
        <div className="flex flex-wrap items-center gap-4">
          {action}
          {!announcement.isMandatory && (
            <button type="button" disabled={updating} onClick={() => setPostponed(announcement.id)}>
              Để sau
            </button>
          )}
        </div>
      </dialog>
    );
  }

  return (
    <aside className="portal-release" aria-label="Cập nhật cổng học viên">
      <div>
        <Sparkles size={21} aria-hidden="true" />
        {status}
        {action}
      </div>
    </aside>
  );
}
