// Some embedded browsers only keep the session until the next navigation.
export function isEmbeddedBrowser(ua: string) {
  return /Zalo|FBAN|FBAV|FB_IAB|FB4A|FBIOS|Messenger|Instagram|;\s*wv\b/i.test(ua);
}

export function portalBrowserHelp(ua: string) {
  return isEmbeddedBrowser(ua)
    ? 'Bạn đang mở trong ứng dụng. Hãy sao chép liên kết gốc trong tin nhắn của giáo viên rồi dán vào Safari hoặc Chrome.'
    : 'Hãy mở lại liên kết gốc trong tin nhắn của giáo viên bằng Safari hoặc Chrome.';
}

export function updateAction(ua: string, busy: boolean, attempted: boolean) {
  if (busy) return 'hidden';
  return attempted || isEmbeddedBrowser(ua) ? 'continue' : 'offer';
}

export const RETRY_KEY = 'tutorflow_student_reload_target';

export function rememberReloadTarget(version: string) {
  try {
    if (sessionStorage.getItem(RETRY_KEY) === version) return false;
    sessionStorage.setItem(RETRY_KEY, version);
    return sessionStorage.getItem(RETRY_KEY) === version;
  } catch {
    return false;
  }
}
