import QRCode from 'qrcode';
import { HBZ_BRAND_LOGO_SRC } from '../components/icons/HBZBrandMark';

interface BrandedQrOptions {
  size?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
  logoRatio?: number;
  errorCorrectionLevel?: 'M' | 'Q' | 'H';
}

interface CroppedOctagonAsset {
  canvas: HTMLCanvasElement;
}

let cachedOctagonPromise: Promise<CroppedOctagonAsset | null> | null = null;

/**
 * Loads the canonical HBZ octagon logo once, tightly crops out the surrounding
 * black background, and caches a clean containerless octagon bitmap.
 */
function getCroppedOctagonLogo(): Promise<CroppedOctagonAsset | null> {
  if (cachedOctagonPromise) return cachedOctagonPromise;

  cachedOctagonPromise = new Promise((resolve) => {
    if (typeof document === 'undefined' || typeof Image === 'undefined') {
      resolve(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(null);
          return;
        }

        const scanCanvas = document.createElement('canvas');
        scanCanvas.width = w;
        scanCanvas.height = h;
        const scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true });
        if (!scanCtx) {
          resolve(null);
          return;
        }

        scanCtx.drawImage(img, 0, 0, w, h);
        const { data } = scanCtx.getImageData(0, 0, w, h);

        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;
        for (let y = 0; y < h; y++) {
          const rowOffset = y * w * 4;
          for (let x = 0; x < w; x++) {
            const idx = rowOffset + x * 4;
            const lum = data[idx] + data[idx + 1] + data[idx + 2];
            if (lum > 42) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX <= minX || maxY <= minY) {
          const fallbackSize = Math.round(Math.min(w, h) * 0.43);
          minX = Math.round((w - fallbackSize) / 2);
          minY = Math.round((h - fallbackSize) / 2);
          maxX = minX + fallbackSize;
          maxY = minY + fallbackSize;
        }

        const rawSpan = Math.max(maxX - minX + 1, maxY - minY + 1);
        const trim = rawSpan * 0.024;
        const cropX = minX + trim;
        const cropY = minY + trim;
        const cropSize = Math.max(16, rawSpan - trim * 2);

        const outSize = 256;
        const outCanvas = document.createElement('canvas');
        outCanvas.width = outSize;
        outCanvas.height = outSize;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          resolve(null);
          return;
        }

        traceRegularOctagonPath(outCtx, outSize / 2, outSize / 2, outSize / 2);
        outCtx.clip();
        outCtx.drawImage(img, cropX, cropY, cropSize, cropSize, 0, 0, outSize, outSize);

        resolve({ canvas: outCanvas });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = HBZ_BRAND_LOGO_SRC;
  });

  return cachedOctagonPromise;
}

function traceRegularOctagonPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  halfWidth: number
): void {
  const k = halfWidth * 0.41421356237;
  ctx.beginPath();
  ctx.moveTo(cx - k, cy - halfWidth);
  ctx.lineTo(cx + k, cy - halfWidth);
  ctx.lineTo(cx + halfWidth, cy - k);
  ctx.lineTo(cx + halfWidth, cy + k);
  ctx.lineTo(cx + k, cy + halfWidth);
  ctx.lineTo(cx - k, cy + halfWidth);
  ctx.lineTo(cx - halfWidth, cy + k);
  ctx.lineTo(cx - halfWidth, cy - k);
  ctx.closePath();
}

function isPointInsideOctagon(
  px: number,
  py: number,
  cx: number,
  cy: number,
  halfWidth: number
): boolean {
  const dx = Math.abs(px - cx);
  const dy = Math.abs(py - cy);
  if (dx > halfWidth || dy > halfWidth) return false;
  return dx + dy <= halfWidth * 1.41421356237;
}

function isFinderPatternModule(row: number, col: number, moduleCount: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= moduleCount - 7;
  const inBottomLeft = row >= moduleCount - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

/**
 * Generates a clean, low-noise scannable QR code PNG data URL with the
 * containerless HBZ octagon brand mark embedded seamlessly at center.
 */
export async function generateBrandedQrDataUrl(
  text: string,
  options: BrandedQrOptions = {}
): Promise<string> {
  const {
    size = 640,
    margin = 2,
    darkColor = '#050914',
    lightColor = '#32DDED',
    logoRatio = 0.215,
    errorCorrectionLevel = 'Q',
  } = options;

  const qr = QRCode.create(text, { errorCorrectionLevel });
  const moduleCount = qr.modules.size;
  const totalModules = moduleCount + margin * 2;
  const cellSize = size / totalModules;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return QRCode.toDataURL(text, {
      width: size,
      margin,
      color: { dark: darkColor, light: lightColor },
      errorCorrectionLevel,
    });
  }

  ctx.fillStyle = lightColor;
  ctx.fillRect(0, 0, size, size);

  const logoAsset = await getCroppedOctagonLogo();
  const center = size / 2;
  const matrixPixelSpan = moduleCount * cellSize;
  const logoHalfWidth = (matrixPixelSpan * logoRatio) / 2;
  const clearHalfWidth = logoAsset ? logoHalfWidth + cellSize * 0.75 : 0;

  ctx.fillStyle = darkColor;
  const canRoundRect = typeof ctx.roundRect === 'function';
  const dotInset = cellSize * 0.06;
  const dotSize = Math.max(1, cellSize - dotInset * 2);
  const dotRadius = dotSize * 0.24;

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (!qr.modules.get(row, col)) continue;

      const x = (col + margin) * cellSize;
      const y = (row + margin) * cellSize;

      if (
        clearHalfWidth > 0 &&
        isPointInsideOctagon(x + cellSize / 2, y + cellSize / 2, center, center, clearHalfWidth)
      ) {
        continue;
      }

      if (isFinderPatternModule(row, col, moduleCount) || !canRoundRect) {
        ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(cellSize + 0.25), Math.ceil(cellSize + 0.25));
      } else {
        ctx.beginPath();
        ctx.roundRect(x + dotInset, y + dotInset, dotSize, dotSize, dotRadius);
        ctx.fill();
      }
    }
  }

  if (logoAsset) {
    ctx.save();
    traceRegularOctagonPath(ctx, center, center, logoHalfWidth);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      logoAsset.canvas,
      center - logoHalfWidth,
      center - logoHalfWidth,
      logoHalfWidth * 2,
      logoHalfWidth * 2
    );
    ctx.restore();
  }

  return canvas.toDataURL('image/png');
}
