export const MAX_RAW_PDF_INPUT_BYTES = 60 * 1024 * 1024; // Accept PDFs up to 60 MB
export const MAX_STORED_PDF_BYTES = 15_000_000; // ~15 MB final stored PDF (~20 MB base64 across <= 40 chunks)
export const PDF_BASE64_CHUNK_SIZE = 520_000;
export const MAX_PDF_CHUNKS = 40;

export interface PdfProgressInfo {
  stage: 'reading' | 'optimizing' | 'uploading';
  percent: number;
  message: string;
}

export interface PreparedPdfUpload {
  fileName: string;
  fileSizeBytes: number;
  originalSizeBytes: number;
  wasOptimized: boolean;
  pageCount?: number;
  chunks: string[];
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const step = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += step) {
    const sub = bytes.subarray(i, Math.min(i + step, bytes.length));
    let chunkStr = '';
    for (let j = 0; j < sub.length; j += 1) {
      chunkStr += String.fromCharCode(sub[j]);
    }
    parts.push(chunkStr);
  }
  return window.btoa(parts.join(''));
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Não foi possível ler o arquivo PDF.'));
        return;
      }
      const commaIdx = reader.result.indexOf(',');
      const base64 = commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : reader.result;
      if (!base64) {
        reject(new Error('Arquivo PDF vazio ou inválido.'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo PDF selecionado.'));
    reader.readAsDataURL(file);
  });
}

function canvasToJpegBytes(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Falha ao compactar página do catálogo.'));
          return;
        }
        blob
          .arrayBuffer()
          .then((buf) => resolve(new Uint8Array(buf)))
          .catch(() => reject(new Error('Falha ao ler página compactada.')));
      },
      'image/jpeg',
      quality
    );
  });
}

async function optimizeLargePdfForWeb(
  file: File,
  onProgress?: (info: PdfProgressInfo) => void
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  onProgress?.({
    stage: 'optimizing',
    percent: 4,
    message: `Preparando otimização de ${formatFileSize(file.size)} para web...`,
  });

  const [pdfjsLib, pdfLib] = await Promise.all([
    import('pdfjs-dist'),
    import('pdf-lib'),
  ]);

  // Serve worker from public/ so dev & production builds resolve cleanly on same origin
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const rawBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(rawBuffer) });
  const sourcePdf = await loadingTask.promise;
  const numPages = sourcePdf.numPages;

  if (numPages <= 0) {
    throw new Error('O arquivo PDF não possui páginas legíveis.');
  }

  // Target ~8.5 MB total so even 100+ page catalogs stay sharp and comfortably under the 15 MB cap
  const targetTotalBytes = 8_500_000;
  const perPageBudget = Math.max(28_000, Math.min(360_000, Math.floor(targetTotalBytes / numPages)));

  let maxEdgePx = 1360;
  let initialQuality = 0.8;
  if (numPages > 120) {
    maxEdgePx = 840;
    initialQuality = 0.56;
  } else if (numPages > 70) {
    maxEdgePx = 1020;
    initialQuality = 0.65;
  } else if (numPages > 35) {
    maxEdgePx = 1180;
    initialQuality = 0.72;
  }

  const outPdf = await pdfLib.PDFDocument.create();

  for (let pageNum = 1; pageNum <= numPages; pageNum += 1) {
    const pct = Math.min(72, Math.round(6 + (pageNum / numPages) * 66));
    onProgress?.({
      stage: 'optimizing',
      percent: pct,
      message: `Otimizando catálogo para web: página ${pageNum} de ${numPages}...`,
    });

    const page = await sourcePdf.getPage(pageNum);
    const baseViewport = page.getViewport({ scale: 1 });
    const longestSide = Math.max(baseViewport.width, baseViewport.height, 1);
    const renderScale = Math.min(2, maxEdgePx / longestSide);
    const viewport = page.getViewport({ scale: renderScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Navegador sem suporte gráfico para otimizar o PDF.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport,
      canvas,
    }).promise;

    let jpegBytes = await canvasToJpegBytes(canvas, initialQuality);

    const qualitySteps = [initialQuality - 0.14, initialQuality - 0.28, 0.36];
    for (const q of qualitySteps) {
      if (jpegBytes.byteLength <= perPageBudget * 1.25) break;
      const safeQ = Math.max(0.32, Math.min(0.85, q));
      jpegBytes = await canvasToJpegBytes(canvas, safeQ);
    }

    const embeddedImg = await outPdf.embedJpg(jpegBytes);
    const outPage = outPdf.addPage([baseViewport.width, baseViewport.height]);
    outPage.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width: baseViewport.width,
      height: baseViewport.height,
    });

    canvas.width = 0;
    canvas.height = 0;
    page.cleanup();
  }

  await loadingTask.destroy();

  onProgress?.({
    stage: 'optimizing',
    percent: 76,
    message: 'Finalizando arquivo PDF otimizado...',
  });

  const optimizedBytes = await outPdf.save({ useObjectStreams: true });
  return { bytes: optimizedBytes, pageCount: numPages };
}

export async function prepareCatalogPdfUpload(
  file: File,
  onProgress?: (info: PdfProgressInfo) => void
): Promise<PreparedPdfUpload> {
  const isPdfMime = file.type.toLowerCase() === 'application/pdf';
  const isPdfExt = file.name.toLowerCase().endsWith('.pdf');

  if (!isPdfMime && !isPdfExt) {
    throw new Error('Formato inválido. Envie apenas arquivos no formato PDF (.pdf).');
  }

  if (file.size === 0) {
    throw new Error('O arquivo PDF selecionado está vazio.');
  }

  if (file.size > MAX_RAW_PDF_INPUT_BYTES) {
    throw new Error(
      'O arquivo ultrapassa 60 MB. Para arquivos desse porte, suba no Google Drive e cole o link na aba "Link do PDF".'
    );
  }

  let base64: string;
  let finalSizeBytes = file.size;
  let wasOptimized = false;
  let pageCount: number | undefined;

  if (file.size <= MAX_STORED_PDF_BYTES) {
    onProgress?.({
      stage: 'reading',
      percent: 30,
      message: `Preparando arquivo PDF (${formatFileSize(file.size)})...`,
    });
    base64 = await readFileAsBase64(file);
  } else {
    const optimized = await optimizeLargePdfForWeb(file, onProgress);
    finalSizeBytes = optimized.bytes.byteLength;
    wasOptimized = true;
    pageCount = optimized.pageCount;

    if (finalSizeBytes > MAX_STORED_PDF_BYTES) {
      throw new Error(
        `Mesmo após otimização (${formatFileSize(finalSizeBytes)}, ${pageCount} páginas), o catálogo ficou acima de 15 MB. Publique-o no Google Drive e cole o link na aba "Link do PDF".`
      );
    }

    base64 = uint8ArrayToBase64(optimized.bytes);
  }

  const chunks: string[] = [];
  for (let offset = 0; offset < base64.length; offset += PDF_BASE64_CHUNK_SIZE) {
    chunks.push(base64.slice(offset, offset + PDF_BASE64_CHUNK_SIZE));
  }

  if (chunks.length === 0 || chunks.length > MAX_PDF_CHUNKS) {
    throw new Error(
      'O arquivo excede o tamanho máximo de envio direto. Use a aba "Link do PDF" (Google Drive / URL).'
    );
  }

  const safeName = file.name.trim().slice(0, 160) || 'catalogo-henrique-distribuidora.pdf';

  return {
    fileName: safeName,
    fileSizeBytes: finalSizeBytes,
    originalSizeBytes: file.size,
    wasOptimized,
    pageCount,
    chunks,
  };
}

export function base64ToPdfBlobUrl(base64: string): string {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
}

/**
 * Normalizes a public PDF URL for safe iframe embedding (including Google Drive share links).
 */
export function resolvePdfEmbedUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const driveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFileMatch?.[1]) {
    return `https://drive.google.com/file/d/${driveFileMatch[1]}/preview`;
  }
  const driveOpenMatch = trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveOpenMatch?.[1]) {
    return `https://drive.google.com/file/d/${driveOpenMatch[1]}/preview`;
  }
  return trimmed;
}

export function validateExternalPdfUrl(rawUrl: string): string {
  let trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Cole o link do seu catálogo em PDF (ex: link compartilhável do Google Drive).');
  }
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }
  if (!trimmed.startsWith('https://')) {
    throw new Error('Use um link seguro começando com https:// (ex: Google Drive ou site).');
  }
  if (trimmed.length > 500) {
    throw new Error('O link informado é muito longo (máximo de 500 caracteres).');
  }
  return trimmed;
}
