import { formatVND } from '../../types';

export const removeAccents = (str: string): string => {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim();
};

export const getVietQrBin = (id: string, getVietQrBankId: (id: string) => string): string => {
  const raw = (id || '').trim().toLowerCase();
  if (/^\d{6}$/.test(raw)) return raw;
  const binMap: Record<string, string> = {
    icb: '970415', vietinbank: '970415', vtb: '970415',
    vcb: '970436', vietcombank: '970436',
    bidv: '970418',
    vba: '970405', agribank: '970405',
    ocb: '970448',
    mb: '970422', mbbank: '970422',
    tcb: '970407', techcombank: '970407',
    acb: '970416',
    vpb: '970432', vpbank: '970432',
    tpb: '970423', tpbank: '970423',
    stb: '970403', sacombank: '970403',
    hdb: '970437', hdbank: '970437',
    vccb: '970454', vietcapitalbank: '970454',
    scb: '970429',
    vib: '970441',
    shb: '970443',
    eib: '970431', eximbank: '970431',
    msb: '970426',
    seab: '970440', seabank: '970440',
    lpb: '970449', lpbank: '970449',
    klb: '970452', kienlongbank: '970452',
    abb: '970425', abbank: '970425',
    nab: '970428', namabank: '970428',
    ncb: '970419',
    pvcb: '970412', pvcombank: '970412',
    bab: '970409', bacabank: '970409',
  };
  const code = getVietQrBankId(id).toLowerCase();
  return binMap[raw] || binMap[code] || '';
};

interface FetchVietQrParams {
  bankId: string;
  accountNo: string;
  accountName: string;
  qrTemplate: string;
  amountDue: number;
  transferNote: string;
  getVietQrBankId: (id: string) => string;
}

export const fetchCompleteVietQrDataUrl = async ({
  bankId,
  accountNo,
  accountName,
  qrTemplate,
  amountDue,
  transferNote,
  getVietQrBankId,
}: FetchVietQrParams): Promise<string | null> => {
  if (!bankId || !accountNo) return null;

  const acqId = getVietQrBin(bankId, getVietQrBankId);
  const vietQrBank = getVietQrBankId(bankId);
  const timestamp = Date.now();
  const directUrl = `https://img.vietqr.io/image/${vietQrBank}-${accountNo}-${qrTemplate}.png?amount=${amountDue}&addInfo=${encodeURIComponent(transferNote)}&accountName=${encodeURIComponent(accountName)}&t=${timestamp}`;

  if (acqId) {
    try {
      const genRes = await fetch('https://api.vietqr.io/v2/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountNo: accountNo.trim(),
          accountName: (accountName || 'CHU TAI KHOAN').trim().toUpperCase(),
          acqId,
          amount: amountDue > 0 ? amountDue : 0,
          addInfo: transferNote,
          format: 'text',
          template: qrTemplate || 'compact2',
        }),
      });
      if (genRes.ok) {
        const genJson = await genRes.json();
        if (genJson?.code === '00' && genJson?.data?.qrDataURL) {
          return genJson.data.qrDataURL as string;
        }
      }
    } catch (err) {
      console.warn('[VietQR] Direct v2/generate failed, trying backend proxy:', err);
    }
  }

  try {
    const proxyRes = await fetch(`/api/vietqr-data-url?url=${encodeURIComponent(directUrl)}`);
    if (proxyRes.ok) {
      const proxyJson = await proxyRes.json();
      if (proxyJson?.dataUrl) {
        return proxyJson.dataUrl as string;
      }
    }
  } catch (err) {
    console.warn('[VietQR] Backend proxy failed:', err);
  }

  return directUrl;
};

export const dataUrlToBlob = (dataUrl: string): Blob => {
  const parts = dataUrl.split(',');
  const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
  const bstr = atob(parts[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
};

const loadImageSafe = (src: string): Promise<HTMLImageElement | null> => {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
};

const drawRoundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

export interface RenderReceiptCanvasOptions {
  qrSrc: string | null;
  isCustom: boolean;
  categoryLabel: string;
  amountDue: number;
  payerName: string;
  transferNote: string;
  col1Label: string;
  col1Value: string;
  col2Label: string;
  col2Value: string;
  accountName: string;
  accountNo: string;
}

export const renderReceiptCanvasPng = async (
  opts: RenderReceiptCanvasOptions
): Promise<string> => {
  if (document.fonts) {
    try {
      await document.fonts.ready;
    } catch {}
  }

  const qrImg = opts.qrSrc ? await loadImageSafe(opts.qrSrc) : null;

  const W = 760;
  const H = 376;
  const SCALE = 3;

  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot initialize 2D canvas context');

  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = 'alphabetic';

  const fontSans = '"Nunito", "Inter", system-ui, -apple-system, sans-serif';
  const fontMono = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

  ctx.save();
  drawRoundRect(ctx, 0, 0, W, H, 32);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(480, 0, 280, H);

  drawRoundRect(ctx, 32, 30, 52, 52, 16);
  ctx.fillStyle = '#ecfdf5';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#a7f3d0';
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(58, 44);
  ctx.lineTo(68, 50);
  ctx.lineTo(48, 50);
  ctx.closePath();
  ctx.stroke();
  for (const px of [51, 55.6, 60.4, 65]) {
    ctx.beginPath();
    ctx.moveTo(px, 53);
    ctx.lineTo(px, 62);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(47, 65.5);
  ctx.lineTo(69, 65.5);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#0f172a';
  ctx.font = `900 23px ${fontSans}`;
  ctx.fillText('BANK TRANSFER', 98, 51);
  ctx.fillText('RECEIPT', 98, 76);

  ctx.fillStyle = '#94a3b8';
  ctx.font = `800 11px ${fontSans}`;
  ctx.fillText(`${opts.categoryLabel.toUpperCase()}  •  TUTORFLOW`, 98, 95);

  ctx.fillStyle = '#94a3b8';
  ctx.font = `700 11px ${fontMono}`;
  ctx.fillText('SỐ TIỀN CẦN CHUYỂN / AMOUNT DUE', 32, 132);

  const amountText = formatVND(opts.amountDue);
  ctx.fillStyle = '#10b981';
  ctx.font = `900 36px ${fontMono}`;
  ctx.fillText(amountText, 32, 172);
  const amountWidth = ctx.measureText(amountText).width;

  const upperPayer = (opts.payerName || 'HỌC VIÊN').toUpperCase();
  ctx.font = `900 12px ${fontSans}`;
  const payerTextWidth = ctx.measureText(upperPayer).width;
  const badgeX = 32 + amountWidth + 14;
  const badgeY = 146;
  const badgeW = Math.min(payerTextWidth + 28, 448 - badgeX);
  const badgeH = 28;

  drawRoundRect(ctx, badgeX, badgeY, badgeW, badgeH, 14);
  ctx.fillStyle = '#ecfdf5';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#a7f3d0';
  ctx.stroke();

  ctx.fillStyle = '#059669';
  ctx.textAlign = 'center';
  ctx.fillText(upperPayer, badgeX + badgeW / 2, badgeY + 18.5);
  ctx.textAlign = 'left';

  const memoX = 32;
  const memoY = 194;
  const memoW = 416;
  const memoH = 150;
  drawRoundRect(ctx, memoX, memoY, memoW, memoH, 16);
  ctx.fillStyle = '#fffbeb';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#fde68a';
  ctx.stroke();

  ctx.fillStyle = '#d97706';
  ctx.font = `900 11px ${fontMono}`;
  ctx.fillText('NỘI DUNG CHUYỂN KHOẢN (MEMO)', memoX + 16, memoY + 26);

  ctx.fillStyle = '#0f172a';
  ctx.font = `700 20px ${fontMono}`;
  ctx.fillText(opts.transferNote, memoX + 16, memoY + 54);

  ctx.save();
  ctx.beginPath();
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = '#fcd34d';
  ctx.lineWidth = 1;
  ctx.moveTo(memoX + 16, memoY + 74);
  ctx.lineTo(memoX + memoW - 16, memoY + 74);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#d97706';
  ctx.font = `900 10px ${fontMono}`;
  ctx.fillText(opts.col1Label, memoX + 16, memoY + 98);
  ctx.fillText(opts.col2Label, memoX + 220, memoY + 98);

  ctx.fillStyle = '#0f172a';
  ctx.font = `900 18px ${fontSans}`;
  ctx.fillText(opts.col1Value, memoX + 16, memoY + 125);
  ctx.font = `900 18px ${fontMono}`;
  ctx.fillText(opts.col2Value, memoX + 220, memoY + 125);

  ctx.save();
  ctx.beginPath();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.moveTo(480, 20);
  ctx.lineTo(480, H - 20);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(480, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(480, H, 14, 0, Math.PI * 2);
  ctx.fill();

  const rightCenterX = 620;
  const qrTitleText = 'QUÉT MÃ VIETQR';
  ctx.font = `900 12px ${fontSans}`;
  const qrTitleW = ctx.measureText(qrTitleText).width;
  const qrHeaderStartX = rightCenterX - (qrTitleW + 20) / 2;

  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(qrHeaderStartX, 24, 5, 5);
  ctx.strokeRect(qrHeaderStartX + 7, 24, 5, 5);
  ctx.strokeRect(qrHeaderStartX, 31, 5, 5);
  ctx.fillStyle = '#059669';
  ctx.fillRect(qrHeaderStartX + 7, 31, 5, 5);

  ctx.fillStyle = '#1e293b';
  ctx.textAlign = 'left';
  ctx.fillText(qrTitleText, qrHeaderStartX + 19, 34.5);

  const qrBoxX = 510;
  const qrBoxY = 48;
  const qrBoxSize = 220;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.07)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  drawRoundRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  drawRoundRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 24);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  if (qrImg && qrImg.width > 0 && qrImg.height > 0) {
    const pad = 10;
    const availW = qrBoxSize - pad * 2;
    const availH = qrBoxSize - pad * 2;
    const imgRatio = qrImg.width / qrImg.height;
    let drawW = availW;
    let drawH = availH;
    if (imgRatio > 1) {
      drawH = availW / imgRatio;
    } else {
      drawW = availH * imgRatio;
    }
    const drawX = qrBoxX + (qrBoxSize - drawW) / 2;
    const drawY = qrBoxY + (qrBoxSize - drawH) / 2;

    ctx.save();
    drawRoundRect(ctx, qrBoxX + 6, qrBoxY + 6, qrBoxSize - 12, qrBoxSize - 12, 18);
    ctx.clip();
    ctx.drawImage(qrImg, drawX, drawY, drawW, drawH);
    ctx.restore();
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.font = `600 12px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.fillText('Chưa cấu hình VietQR', rightCenterX, qrBoxY + qrBoxSize / 2);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = `700 11px ${fontMono}`;
  ctx.fillText('TÀI KHOẢN THỤ HƯỞNG', rightCenterX, 292);

  ctx.fillStyle = '#0f172a';
  ctx.font = `900 15px ${fontSans}`;
  ctx.fillText((opts.accountName || 'CHỦ TÀI KHOẢN').toUpperCase(), rightCenterX, 315);

  if (opts.accountNo) {
    ctx.font = `900 14px ${fontMono}`;
    const accW = ctx.measureText(opts.accountNo).width;
    const pillW = accW + 36;
    const pillH = 30;
    const pillX = rightCenterX - pillW / 2;
    const pillY = 327;

    drawRoundRect(ctx, pillX, pillY, pillW, pillH, 15);
    ctx.fillStyle = '#ecfdf5';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#a7f3d0';
    ctx.stroke();

    ctx.fillStyle = '#059669';
    ctx.fillText(opts.accountNo, rightCenterX, pillY + 20);
  }

  drawRoundRect(ctx, 0.5, 0.5, W - 1, H - 1, 32);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.restore();

  return canvas.toDataURL('image/png');
};
