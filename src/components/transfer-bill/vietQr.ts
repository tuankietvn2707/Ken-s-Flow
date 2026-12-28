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
