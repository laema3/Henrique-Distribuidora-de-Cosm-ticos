export const MAX_PRODUCT_IMAGE_DATA_URL_LENGTH = 240_000;
const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

export interface ProcessedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  sizeKb: number;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Falha ao ler o arquivo de imagem.'));
      }
    };
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo de imagem.'));
    reader.readAsDataURL(file);
  });
}

function renderCompressedJpeg(
  img: HTMLImageElement,
  maxWidth: number,
  maxHeight: number,
  quality: number
): { dataUrl: string; width: number; height: number } {
  const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
  const targetWidth = Math.max(1, Math.round(img.width * ratio));
  const targetHeight = Math.max(1, Math.round(img.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Navegador sem suporte para processamento de imagem.');
  }

  // Clean white background for transparent PNGs/WebPs
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  return { dataUrl, width: targetWidth, height: targetHeight };
}

export const MAX_HERO_IMAGE_DATA_URL_LENGTH = 340_000;

/**
 * Validates and compresses an uploaded image file into a clean, bounded JPEG data URL
 * suitable for immediate display and persistent storage in the catalog or hero banner.
 */
export async function processCatalogImageUpload(
  file: File,
  preset: 'card' | 'hero' = 'card'
): Promise<ProcessedImageResult> {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = /\.(jpe?g|png|webp)$/.test(lowerName);
  const hasValidMime = ALLOWED_MIME_TYPES.has(file.type.toLowerCase());

  if (!hasValidMime && !hasValidExt) {
    throw new Error('Formato não suportado. Envie uma imagem JPG, PNG ou WEBP.');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('A imagem ultrapassa 10 MB. Escolha um arquivo menor.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const maxLength =
    preset === 'hero' ? MAX_HERO_IMAGE_DATA_URL_LENGTH : MAX_PRODUCT_IMAGE_DATA_URL_LENGTH;

  const attempts: Array<{ maxW: number; maxH: number; quality: number }> =
    preset === 'hero'
      ? [
          { maxW: 1200, maxH: 900, quality: 0.84 },
          { maxW: 1100, maxH: 825, quality: 0.76 },
          { maxW: 960, maxH: 720, quality: 0.7 },
          { maxW: 840, maxH: 630, quality: 0.62 },
          { maxW: 720, maxH: 540, quality: 0.55 },
        ]
      : [
          { maxW: 800, maxH: 600, quality: 0.82 },
          { maxW: 800, maxH: 600, quality: 0.72 },
          { maxW: 720, maxH: 540, quality: 0.65 },
          { maxW: 640, maxH: 480, quality: 0.58 },
          { maxW: 540, maxH: 405, quality: 0.5 },
        ];

  for (const step of attempts) {
    const rendered = renderCompressedJpeg(img, step.maxW, step.maxH, step.quality);
    if (rendered.dataUrl.length <= maxLength) {
      return {
        dataUrl: rendered.dataUrl,
        width: rendered.width,
        height: rendered.height,
        sizeKb: Math.max(1, Math.round((rendered.dataUrl.length * 3) / 4 / 1024)),
      };
    }
  }

  throw new Error('Não foi possível otimizar esta imagem dentro do limite permitido. Tente outra foto.');
}

function sanitizeImageUrlWithLimit(raw: string, fallbackUrl: string, maxDataUrlLen: number): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallbackUrl;
  if (
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/webp;base64,')
  ) {
    return trimmed.length <= maxDataUrlLen ? trimmed : fallbackUrl;
  }
  if ((trimmed.startsWith('/') || trimmed.startsWith('https://')) && trimmed.length <= 300) {
    return trimmed;
  }
  return fallbackUrl;
}

export function sanitizeProductImageUrl(raw: string, fallbackUrl: string): string {
  return sanitizeImageUrlWithLimit(raw, fallbackUrl, 260_000);
}

export function sanitizeHeroImageUrl(raw: string, fallbackUrl: string): string {
  return sanitizeImageUrlWithLimit(raw, fallbackUrl, 360_000);
}
