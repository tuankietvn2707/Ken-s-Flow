// Dynamic Favicon & Tab Title Helper for Teaching Materials / 3D Flipbooks

export function updateBookDocumentMeta(bookTitle?: string, subject?: string, coverColor?: string) {
  if (typeof document === 'undefined') return;

  if (bookTitle) {
    // 1. Update Browser Tab Title
    const subjectPrefix = subject ? `[${subject}] ` : '';
    document.title = `${subjectPrefix}${bookTitle} • Sách Lật 3D | TutorFlow`;

    // 2. Generate and update Dynamic Book SVG Favicon
    try {
      const color = coverColor || '#0284c7';
      const initial = (bookTitle || 'B').trim().charAt(0).toUpperCase();
      
      const svgFavicon = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
          <defs>
            <linearGradient id="bookGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="${color}" />
              <stop offset="100%" stop-color="#0f172a" />
            </linearGradient>
            <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity="0.3" />
            </filter>
          </defs>
          <rect width="64" height="64" rx="16" fill="url(#bookGrad)" />
          <path d="M12 16 C12 14 14 12 16 12 L48 12 C50 12 52 14 52 16 L52 48 C52 50 50 52 48 52 L16 52 C14 52 12 50 12 48 Z" fill="#ffffff" fill-opacity="0.15" />
          <path d="M16 16 L32 20 L48 16 L48 48 L32 51 L16 48 Z" fill="#ffffff" fill-opacity="0.9" filter="url(#shadow)" />
          <line x1="32" y1="20" x2="32" y2="51" stroke="${color}" stroke-width="2" stroke-linecap="round" />
          <text x="32" y="40" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="900" text-anchor="middle" fill="${color}">${initial}</text>
        </svg>
      `.trim();

      const encodedSvg = `data:image/svg+xml;utf8,${encodeURIComponent(svgFavicon)}`;

      // Update or create favicon link tag
      let iconLink = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
      if (!iconLink) {
        iconLink = document.createElement('link');
        iconLink.rel = 'icon';
        document.head.appendChild(iconLink);
      }
      iconLink.type = 'image/svg+xml';
      iconLink.href = encodedSvg;

      // Update Apple Touch Icon
      let appleIconLink = document.querySelector<HTMLLinkElement>("link[rel='apple-touch-icon']");
      if (appleIconLink) {
        appleIconLink.href = encodedSvg;
      }
    } catch (err) {
      console.warn('Could not update dynamic favicon:', err);
    }
  } else {
    // Restore default app title and favicon
    document.title = 'TutorFlow - Nền tảng quản lý dạy học thông minh & Sách Lật 3D';
    const iconLink = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (iconLink) {
      iconLink.type = 'image/svg+xml';
      iconLink.href = '/icon.svg';
    }
    const appleIconLink = document.querySelector<HTMLLinkElement>("link[rel='apple-touch-icon']");
    if (appleIconLink) {
      appleIconLink.href = '/apple-touch-icon.png';
    }
  }
}
