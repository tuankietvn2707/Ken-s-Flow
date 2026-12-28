import { toPng } from 'html-to-image';
import html2canvas from 'html2canvas';
import fonts from './fonts.css?inline';

export async function exportReceipt(element: HTMLElement): Promise<string> {
  await document.fonts.ready;
  await Promise.all(Array.from(element.querySelectorAll('img'), (image) => image.decode()));
  // Keep large batches within mobile canvas limits.
  const pixelRatio = Math.min(
    2.5,
    16000 / element.offsetHeight,
    Math.sqrt(15_000_000 / (element.offsetWidth * element.offsetHeight))
  );
  try {
    return await toPng(element, {
      pixelRatio,
      fontEmbedCSS: fonts,
      includeQueryParams: true,
      filter: (node) =>
        !(node instanceof HTMLElement && node.hasAttribute('data-html2canvas-ignore')),
    });
  } catch {
    const canvas = await html2canvas(element, {
      scale: pixelRatio,
      useCORS: true,
      logging: false,
      onclone: (_, clone) => {
        const parent = clone.closest<HTMLElement>('.receipt-scale');
        if (parent) parent.style.transform = 'none';
      },
    });
    return canvas.toDataURL('image/png');
  }
}
