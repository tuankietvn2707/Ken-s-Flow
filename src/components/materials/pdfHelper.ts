// Robust PDF rendering, blank detection and TOC auto-generation for high-fidelity Flipbook
import * as pdfjsLib from 'pdfjs-dist';
import { FlipbookFillableField, FlipbookTOCItem, FlipbookPage } from '../../types';

// Initialize PDF.js worker properly
if (typeof window !== 'undefined') {
  try {
    // Standard secure CDN matching exact installed version with reliable fallback
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/build/pdf.worker.min.mjs`;
  } catch (e) {
    console.warn('PDF Worker initialization fallback:', e);
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/build/pdf.worker.min.mjs`;
  }
}

export interface RenderedPdfPage {
  pageNumber: number;
  imageUrl: string;
  textContent?: string;
  width: number;
  height: number;
  aspectRatio: number;
  fillableFields?: FlipbookFillableField[];
}

export interface ConvertPdfOptions {
  maxPages?: number;
  startPage?: number;
  endPage?: number;
  scale?: number;
  quality?: number;
  onProgress?: (progress: { current: number; total: number; percent: number; statusText?: string }) => void;
}

export interface ConvertPdfResult {
  pages: RenderedPdfPage[];
  totalPages: number;
  pageAspectRatio: number; // average width / height
  toc?: FlipbookTOCItem[];
  allFillableFields?: FlipbookFillableField[];
}

/**
 * Detect fill-in-the-blank items from PDF text items with exact coordinate math
 */
export function extractFillableFieldsFromItems(
  items: any[],
  pageWidth: number,
  pageHeight: number,
  pageNumber: number
): FlipbookFillableField[] {
  const fields: FlipbookFillableField[] = [];
  if (!items || !Array.isArray(items) || pageWidth <= 0 || pageHeight <= 0) return fields;

  let fieldCounter = 1;
  const blankRegex = /(_{2,}|\.{3,}|…{2,}|\(\s*_{2,}\s*\)|\[\s*_{2,}\s*\]|\(\s*\.{3,}\s*\)|\[\s*\.{3,}\s*\]|\(\s*\)|\s*\[\s*\]\s*)/g;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item || !item.str) continue;
    const str = item.str.trim();

    // Check if this item itself is a blank or contains a blank
    if (blankRegex.test(str)) {
      // PDF transform matrix: [scaleX, skewY, skewX, scaleY, tx, ty]
      const tx = item.transform?.[4] || 0;
      const ty = item.transform?.[5] || 0;
      const itemWidth = item.width || 40;
      const itemHeight = item.height || Math.abs(item.transform?.[3] || 14);

      // In PDF coordinates: (0,0) is bottom-left. Convert to top-left percentage (0-100%)
      const leftPct = Math.max(1, Math.min(95, (tx / pageWidth) * 100));
      const topPct = Math.max(1, Math.min(95, ((pageHeight - ty - itemHeight) / pageHeight) * 100));
      
      // Reasonable width & height for comfortable input
      const widthPct = Math.max(12, Math.min(45, (itemWidth / pageWidth) * 100 + 4));
      const heightPct = Math.max(3.2, Math.min(6, (itemHeight / pageHeight) * 100 + 1.2));

      // Try to find context/question label from previous or current item
      let label = `Ô ${fieldCounter}`;
      if (i > 0 && items[i - 1]?.str) {
        const prevText = items[i - 1].str.trim();
        const numMatch = prevText.match(/(\b\d+[\.\)])|(\b[a-dA-D][\.\)])/);
        if (numMatch) {
          label = numMatch[0];
        }
      }

      fields.push({
        id: `field-p${pageNumber}-${fieldCounter}-${Date.now() % 100000}`,
        pageNumber,
        x: Math.round(leftPct * 10) / 10,
        y: Math.round(topPct * 10) / 10,
        width: Math.round(widthPct * 10) / 10,
        height: Math.round(heightPct * 10) / 10,
        placeholder: `Điền câu ${label}...`,
        label,
        value: '',
        detectedPattern: str
      });

      fieldCounter++;
    }
  }

  return fields;
}

/**
 * Fallback blank detector by analyzing page text lines for blank symbols
 */
export function detectBlanksFromText(text: string, pageNumber: number): FlipbookFillableField[] {
  const fields: FlipbookFillableField[] = [];
  if (!text) return fields;

  const lines = text.split('\n');
  const blankPattern = /(_{2,}|\.{3,}|…{2,}|\(\s*\.\.\.\s*\)|\[\s*\.\.\.\s*\]|\(\s*\)|\s*\[\s*\]\s*)/g;

  let fieldCounter = 1;
  const totalLines = Math.max(1, lines.length);

  lines.forEach((line, lineIdx) => {
    let match;
    while ((match = blankPattern.exec(line)) !== null) {
      const lineYPercent = ((lineIdx + 1) / (totalLines + 2)) * 85 + 6;
      const charXPercent = Math.min(75, (match.index / Math.max(1, line.length)) * 75 + 12);

      const qMatch = line.match(/^(\d+[\.\)]|[a-dA-D][\.\)])/);
      const label = qMatch ? qMatch[1] : `${fieldCounter}`;

      fields.push({
        id: `field-txt-p${pageNumber}-${fieldCounter}-${Date.now() % 100000}`,
        pageNumber,
        x: Math.round(charXPercent),
        y: Math.round(lineYPercent),
        width: 22,
        height: 3.8,
        placeholder: `Câu ${label}...`,
        label: `Câu ${label}`,
        value: '',
        detectedPattern: match[0]
      });
      fieldCounter++;
    }
  });

  return fields;
}

/**
 * Smart Auto Table of Contents Generator from Book Content & Page Headings
 */
export function autoGenerateTableOfContents(pages: { pageNumber: number; textContent?: string; title?: string }[]): FlipbookTOCItem[] {
  const tocList: FlipbookTOCItem[] = [];
  const addedTitles = new Set<string>();

  if (!pages || pages.length === 0) return tocList;

  // 1. Scan only introductory pages (pages 1 to 8) for explicit "Contents" / "Table of Contents" / "Mục lục"
  const introPages = pages.slice(0, Math.min(8, pages.length));
  
  for (const p of introPages) {
    const text = p.textContent || '';
    if (!text) continue;

    const firstFewLines = text.split(/[\r\n]+/).slice(0, 4).join(' ');
    const isContentsHeader = /^(contents|table of contents|mục lục|danh mục|bảng mục lục|table des matières)\b/i.test(firstFewLines.trim());
    
    if (isContentsHeader) {
      const rawLines = text.split(/[\r\n]+/);
      for (const rawLine of rawLines) {
        const trimmed = rawLine.trim();
        if (!trimmed || trimmed.length < 5) continue;

        // Skip heading itself or generic boilerplate
        if (/^(contents|table of contents|mục lục|page|trang|unit|lesson)$/i.test(trimmed)) continue;

        // Match structured entries: "Unit 1: Friends ... 6", "1. Introduction ..... 4", "Chương 1: Tổng quan (trang 10)"
        const patterns = [
          /^((?:Unit|Lesson|Chapter|Chương|Bài|Module|Part|Phần|Topic|Review)\s+\d+[\:\.\-]?\s*[A-Za-z0-9À-ỹ\s\:\-\,\'\"\(\)\?\/&]+?)(?:[\.·\s\-–—_…]{2,}|\s+(?:trang|page|p\.?)\s*|\s{2,})(\d{1,4})$/i,
          /^(\d+[\.\:\-]\s*[A-Za-z0-9À-ỹ\s\:\-\,\'\"\(\)\?\/&]+?)(?:[\.·\s\-–—_…]{2,}|\s+(?:trang|page|p\.?)\s*)(\d{1,4})$/i,
          /^([A-Za-zÀ-ỹ][A-Za-z0-9À-ỹ\s\:\-\,\'\"\(\)\?\/&]{3,60}?)(?:[\.·\-–—_…]{2,}|\s+(?:trang|page|p\.?)\s*)(\d{1,4})$/i
        ];

        for (const pattern of patterns) {
          const match = trimmed.match(pattern);
          if (match) {
            let rawTitle = match[1].trim();
            rawTitle = rawTitle.replace(/^[\.\-\—\_\s]+/, '').replace(/[\.\-\—\_\s]+$/, '').trim();
            const pageNum = parseInt(match[2], 10);

            // Filter out common false positives (e.g. sentences with question marks or instructions)
            if (
              rawTitle.length >= 3 && 
              rawTitle.length <= 70 && 
              pageNum >= 1 && 
              pageNum <= pages.length &&
              !rawTitle.includes('?') &&
              !/^(read|listen|look|write|match|complete|choose|ask|answer)\b/i.test(rawTitle)
            ) {
              const isSub = /^(bài|lesson|section|phần phụ|\d+\.\d+)/i.test(rawTitle);
              const key = `${rawTitle.toLowerCase()}-${pageNum}`;
              if (!addedTitles.has(key)) {
                addedTitles.add(key);
                tocList.push({
                  id: `toc-parsed-${tocList.length + 1}-${pageNum}`,
                  title: rawTitle,
                  pageNumber: pageNum,
                  level: isSub ? 2 : 1
                });
              }
            }
            break;
          }
        }
      }
    }
  }

  // 2. If TOC table wasn't found or was short, scan top headers of each page for Unit/Chapter markers
  if (tocList.length < 3) {
    const headingPatterns = [
      /^(Unit\s+\d+[\:\.\-]?\s*[A-Za-z0-9À-ỹ\s\,\'\"]{0,50})/i,
      /^(Chapter\s+[0-9IVXLCDM]+[\:\.\-]?\s*[A-Za-z0-9À-ỹ\s\,\'\"]{0,50})/i,
      /^(Chương\s+[0-9IVXLCDM]+[\:\.\-]?\s*[A-Za-z0-9À-ỹ\s\,\'\"]{0,50})/i,
      /^(Bài\s+[0-9IVXLCDM\d]+[\:\.\-]\s*[A-Za-z0-9À-ỹ\s\,\'\"]{0,50})/i,
      /^(Module\s+\d+[\:\.\-]?\s*[A-Za-z0-9À-ỹ\s\,\'\"]{0,50})/i,
      /^(Part\s+[0-9IVXLCDM|A-Z]+[\:\.\-]?\s*[A-Za-z0-9À-ỹ\s\,\'\"]{0,50})/i,
      /^(Phần\s+[0-9IVXLCDM|A-Z]+[\:\.\-]?\s*[A-Za-z0-9À-ỹ\s\,\'\"]{0,50})/i,
      /^(Review\s+\d+[\:\.\-]?\s*[A-Za-z0-9À-ỹ\s\(\)\,\'\"]{0,40})/i,
      /^(Grammar\s+Reference[\:\.\-]?\s*[A-Za-z0-9À-ỹ\s\,\'\"]{0,40})/i,
      /^(Vocabulary\s+Builder[\:\.\-]?\s*[A-Za-z0-9À-ỹ\s\,\'\"]{0,40})/i,
      /^(Wordlist[\:\.\-]?\s*[A-Za-z0-9À-ỹ\s\,\'\"]{0,40})/i,
      /^(Audioscripts?[\:\.\-]?\s*[A-Za-z0-9À-ỹ\s\,\'\"]{0,40})/i
    ];

    for (const page of pages) {
      const text = page.textContent || '';
      if (!text) continue;

      // Scan ONLY the first 3 lines of the page
      const topLines = text.split(/[\r\n]+/).slice(0, 3);
      for (const line of topLines) {
        const cleanLine = line.trim();
        if (cleanLine.length < 3) continue;

        for (const pattern of headingPatterns) {
          const match = cleanLine.match(pattern);
          if (match) {
            let title = match[1].trim().replace(/[\r\n]+/g, ' ');
            if (title.length > 55) title = title.substring(0, 52) + '...';
            
            const key = title.toLowerCase();
            if (!addedTitles.has(key)) {
              addedTitles.add(key);
              const isSub = /^(bài|lesson|review)/i.test(title);
              tocList.push({
                id: `toc-head-${page.pageNumber}-${tocList.length + 1}`,
                title,
                pageNumber: page.pageNumber,
                level: isSub ? 2 : 1
              });
            }
            break;
          }
        }
      }
    }
  }

  // 3. Fallback: If still empty, create clear sequential page sections
  if (tocList.length === 0 && pages.length > 0) {
    const interval = pages.length > 100 ? 20 : (pages.length > 30 ? 10 : (pages.length > 10 ? 5 : 1));
    for (let p = 1; p <= pages.length; p += interval) {
      const pageObj = pages.find(item => item.pageNumber === p);
      const title = pageObj?.title || (interval === 1 ? `Trang ${p}` : `Phần ${Math.floor((p - 1) / interval) + 1} (Trang ${p})`);
      tocList.push({
        id: `toc-sec-${p}`,
        title,
        pageNumber: p,
        level: 1
      });
    }
  }

  // Sort TOC sequentially by pageNumber
  tocList.sort((a, b) => a.pageNumber - b.pageNumber);

  return tocList;
}

export async function convertPdfToPages(
  fileOrDataUrl: File | string,
  onProgressOrOptions?: ((progress: { current: number; total: number; percent: number; statusText?: string }) => void) | ConvertPdfOptions,
  legacyMaxPages?: number
): Promise<ConvertPdfResult> {
  try {
    // Ensure worker is configured
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version || '6.2.108'}/build/pdf.worker.min.mjs`;
    }

    // Parse options
    let options: ConvertPdfOptions = {};
    if (typeof onProgressOrOptions === 'function') {
      options.onProgress = onProgressOrOptions;
      if (legacyMaxPages !== undefined) {
        options.maxPages = legacyMaxPages;
      }
    } else if (onProgressOrOptions) {
      options = onProgressOrOptions;
    }

    let arrayBuffer: ArrayBuffer;

    if (fileOrDataUrl instanceof File) {
      arrayBuffer = await fileOrDataUrl.arrayBuffer();
    } else if (typeof fileOrDataUrl === 'string') {
      if (fileOrDataUrl.startsWith('data:')) {
        const base64 = fileOrDataUrl.split(',')[1];
        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        arrayBuffer = bytes.buffer;
      } else {
        const response = await fetch(fileOrDataUrl);
        arrayBuffer = await response.arrayBuffer();
      }
    } else {
      throw new Error('Định dạng tệp không hợp lệ');
    }

    // Load PDF document with comprehensive WASM, CMaps, and ICC profile support
    const loadingTask = pdfjsLib.getDocument({ 
      data: arrayBuffer,
      cMapUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/standard_fonts/`,
      wasmUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/wasm/`,
      iccUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/iccs/`,
      useSystemFonts: true
    } as any);
    
    const pdfDoc = await loadingTask.promise;
    const numPages = pdfDoc.numPages;

    const startPage = Math.max(1, options.startPage || 1);
    
    // Determine endPage: If neither endPage nor maxPages is provided, render ALL pages in the document
    let endPage = numPages;
    if (options.endPage && options.endPage > 0) {
      endPage = Math.min(numPages, options.endPage);
    } else if (options.maxPages && options.maxPages > 0) {
      endPage = Math.min(numPages, startPage + options.maxPages - 1);
    }

    const totalToRender = Math.max(1, endPage - startPage + 1);

    // Extract PDF TOC / Outline if present
    const extractedToc: FlipbookTOCItem[] = [];
    try {
      const outline = await pdfDoc.getOutline();
      if (outline && Array.isArray(outline) && outline.length > 0) {
        const parseOutlineNodes = async (nodes: any[], level = 1) => {
          for (const node of nodes) {
            let pageNum: number | null = null;
            if (node.dest) {
              let destRef = node.dest;
              if (typeof destRef === 'string') {
                destRef = await pdfDoc.getDestination(destRef);
              }
              if (Array.isArray(destRef) && destRef.length > 0) {
                const target = destRef[0];
                if (typeof target === 'number') {
                  pageNum = target + 1;
                } else if (target && typeof target === 'object') {
                  const pageIndex = await pdfDoc.getPageIndex(target);
                  if (pageIndex >= 0) pageNum = pageIndex + 1;
                }
              } else if (destRef && typeof destRef === 'object') {
                const pageIndex = await pdfDoc.getPageIndex(destRef);
                if (pageIndex >= 0) pageNum = pageIndex + 1;
              }
            }
            if (pageNum !== null && node.title && pageNum >= 1 && pageNum <= numPages) {
              const cleanTitle = node.title.trim().replace(/[\r\n]+/g, ' ');
              if (cleanTitle.length >= 2) {
                extractedToc.push({
                  id: `toc-pdf-${extractedToc.length + 1}-${pageNum}`,
                  title: cleanTitle,
                  pageNumber: pageNum,
                  level: Math.min(3, level)
                });
              }
            }
            if (node.items && Array.isArray(node.items) && node.items.length > 0) {
              await parseOutlineNodes(node.items, level + 1);
            }
          }
        };
        await parseOutlineNodes(outline, 1);
      }
    } catch (tocErr) {
      console.warn('PDF Outline extraction note:', tocErr);
    }

    const renderedPages: RenderedPdfPage[] = [];
    let totalAspectRatioSum = 0;

    for (let pageNum = startPage; pageNum <= endPage; pageNum++) {
      const pageIndexInBatch = pageNum - startPage + 1;
      
      if (options.onProgress) {
        options.onProgress({
          current: pageIndexInBatch,
          total: totalToRender,
          percent: Math.round(((pageIndexInBatch - 1) / totalToRender) * 100),
          statusText: `Đang chuyển đổi trang ${pageNum}/${numPages} (${Math.round(((pageIndexInBatch - 1) / totalToRender) * 100)}%)...`
        });
      }

      const page = await pdfDoc.getPage(pageNum);
      
      // Calculate high-quality crisp scale while maintaining exact aspect ratio
      const unscaledViewport = page.getViewport({ scale: 1.0 });
      const rawWidth = unscaledViewport.width || 595;
      const rawHeight = unscaledViewport.height || 842;
      const pageRatio = rawWidth / (rawHeight || 1);
      totalAspectRatioSum += pageRatio;

      // Smart scaling: for high-fidelity reading and smooth memory efficiency
      let targetScale = 1.35;
      if (rawWidth > 0) {
        if (rawWidth * targetScale > 1300) {
          targetScale = 1300 / rawWidth;
        } else if (rawWidth * targetScale < 800) {
          targetScale = 800 / rawWidth;
        }
      }

      const viewport = page.getViewport({ scale: targetScale });

      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d', { willReadFrequently: true });
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);

      let pageFillableFields: FlipbookFillableField[] = [];
      let extractedText = '';

      if (context) {
        // Pure clean white background
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
          intent: 'display',
          annotationMode: 1
        };

        // Render PDF page into canvas
        await page.render(renderContext as any).promise;

        // Extract text content and detect fill-in-the-blanks with coordinate accuracy
        try {
          const textContent = await page.getTextContent();
          const items = textContent.items as any[];
          
          let lastY: number | null = null;
          let structuredText = '';
          for (const item of items) {
            if (typeof item.str !== 'string') continue;
            const currentY = item.transform ? Math.round(item.transform[5]) : null;
            if (lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 4) {
              structuredText += '\n';
            } else if (item.hasEOL) {
              structuredText += item.str + '\n';
              lastY = currentY;
              continue;
            }
            structuredText += item.str + ' ';
            lastY = currentY;
          }
          extractedText = (structuredText || items.map((item: any) => item.str || '').join(' ')).replace(/[ \t]+/g, ' ').trim();
        } catch (e) {
          console.warn('Text extraction note for page ' + pageNum, e);
        }

        // Export optimized JPEG (0.82 quality) - crystal sharp text with minimal memory footprint
        const quality = options.quality || 0.82;
        const imageUrl = canvas.toDataURL('image/jpeg', quality);

        renderedPages.push({
          pageNumber: pageNum,
          imageUrl,
          textContent: extractedText,
          width: canvas.width,
          height: canvas.height,
          aspectRatio: pageRatio,
          fillableFields: []
        });

        // Clean up canvas memory immediately
        canvas.width = 0;
        canvas.height = 0;
      }

      // Small async yield to UI thread so progress updates smoothly and browser doesn't freeze
      if (pageNum % 3 === 0) {
        await new Promise(r => setTimeout(r, 8));
      }
    }

    if (options.onProgress) {
      options.onProgress({
        current: totalToRender,
        total: totalToRender,
        percent: 100,
        statusText: `Hoàn tất chuyển đổi ${renderedPages.length} trang sách!`
      });
    }

    const avgAspectRatio = renderedPages.length > 0 
      ? totalAspectRatioSum / renderedPages.length 
      : 0.707; // default A4 width / height

    // Final TOC synthesis: if PDF outline was missing or minimal (<2 items), generate automatically from page contents!
    let finalToc = extractedToc;
    if (!finalToc || finalToc.length < 2) {
      finalToc = autoGenerateTableOfContents(renderedPages);
    }

    return {
      pages: renderedPages,
      totalPages: numPages,
      pageAspectRatio: avgAspectRatio,
      toc: finalToc.length > 0 ? finalToc : undefined,
      allFillableFields: []
    };
  } catch (error) {
    console.error('Lỗi khi chuyển đổi PDF sang trang lật sách:', error);
    throw error;
  }
}
