import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import {
  CARD_EXPORT_PIXELS_PER_METER,
  CARD_EXPORT_PNG_HEIGHT,
  CARD_EXPORT_PNG_WIDTH,
  CARD_HEIGHT_MM,
  CARD_LOGICAL_HEIGHT,
  CARD_LOGICAL_WIDTH,
  CARD_WIDTH_MM,
  CardSide,
  MembershipCardModel
} from './membershipRules';
import { injectPngPhysicalDimensions } from './pngPhysicalMetadata';

const ASSET_URLS = {
  whistleMark: '/bva_whistle_mark.png',
  frontLeader: '/hitendra_solo.png',
  backLeader: '/kshitij_card_cutout.png'
} as const;

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImageCached(src: string): Promise<HTMLImageElement> {
  if (!src) {
    return Promise.reject(new Error('Empty image source'));
  }
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageCache.delete(src);
      reject(new Error(`Failed to load image asset: ${src.slice(0, 64)}`));
    };
    img.src = src;
  });

  if (!src.startsWith('data:')) {
    imageCache.set(src, promise);
  }
  return promise;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Wraps text across multiple lines cleanly without adding ellipses.
 * Supports Devanagari & Latin text cleanly, falling back to character breaks for unbroken tokens.
 */
function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          current = '';
        }
        // If a single word exceeds maxWidth, wrap by graphemes cleanly
        if (ctx.measureText(word).width > maxWidth) {
          const chars = Array.from(word);
          let chunk = '';
          for (const ch of chars) {
            if (ctx.measureText(chunk + ch).width <= maxWidth || !chunk) {
              chunk += ch;
            } else {
              lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines.slice(0, maxLines);
}

/**
 * Draws the shared royal-blue card shell, subtle arcs, golden border, brand lockup,
 * top-right leader portrait with smooth lower fade, divider line, and deep navy footer band.
 */
async function drawSharedCardChrome(
  ctx: CanvasRenderingContext2D,
  model: MembershipCardModel,
  side: CardSide
) {
  const W = CARD_LOGICAL_WIDTH;
  const H = CARD_LOGICAL_HEIGHT;
  const footerTop = 569;

  // Clip full card to rounded corners
  ctx.save();
  drawRoundedRectPath(ctx, 0, 0, W, H, 28);
  ctx.clip();

  // Royal-blue base gradient matching BVA_Membership_Card_Template.pdf
  const bgGrad = ctx.createLinearGradient(0, 0, W, footerTop);
  bgGrad.addColorStop(0, '#0C43B5');
  bgGrad.addColorStop(0.52, '#0A3596');
  bgGrad.addColorStop(1, '#082775');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative royal-blue curved sweep bands (top-right, matching reference PDF)
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
  ctx.beginPath();
  ctx.ellipse(900, 12, 540, 220, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(10, 48, 138, 0.42)';
  ctx.beginPath();
  ctx.ellipse(945, -44, 460, 185, -0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Deep navy footer band
  ctx.fillStyle = '#071A47';
  ctx.fillRect(0, footerTop, W, H - footerTop);

  // Thin warm-gold rule above footer band
  ctx.fillStyle = '#DFB955';
  ctx.fillRect(42, footerTop, W - 84, 1.75);

  // Top-right leader portrait cutout (preserving facial features & exact aspect ratio)
  const leaderSrc = side === 'front' ? ASSET_URLS.frontLeader : ASSET_URLS.backLeader;
  try {
    const leaderImg = await loadImageCached(leaderSrc);
    const boxW = 224;
    const boxH = 198;
    const boxX = 824;
    const boxY = 18;

    // Render onto temporary canvas so bottom fade blends smoothly into royal blue
    const off = document.createElement('canvas');
    off.width = boxW * 2;
    off.height = boxH * 2;
    const octx = off.getContext('2d');
    if (octx) {
      octx.scale(2, 2);
      const imgAspect = leaderImg.naturalWidth / leaderImg.naturalHeight;
      const boxAspect = boxW / boxH;
      let drawW = boxW;
      let drawH = boxH;
      let dx = 0;
      let dy = 0;
      if (imgAspect > boxAspect) {
        drawH = boxH;
        drawW = boxH * imgAspect;
        dx = (boxW - drawW) / 2;
      } else {
        drawW = boxW;
        drawH = boxW / imgAspect;
        dy = 0; // Keep top of head fully preserved
      }
      octx.drawImage(leaderImg, dx, dy, drawW, drawH);

      // Soft bottom alpha feather matching the reference PDF
      octx.globalCompositeOperation = 'destination-in';
      const fadeGrad = octx.createLinearGradient(0, 0, 0, boxH);
      fadeGrad.addColorStop(0, 'rgba(0,0,0,1)');
      fadeGrad.addColorStop(0.76, 'rgba(0,0,0,1)');
      fadeGrad.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = fadeGrad;
      octx.fillRect(0, 0, boxW, boxH);

      ctx.drawImage(off, boxX, boxY, boxW, boxH);
    }
  } catch {
    // Keep layout clean if asset fails
  }

  // Yellow rounded square emblem with exact official royal-blue whistle mark
  ctx.save();
  drawRoundedRectPath(ctx, 44, 38, 96, 96, 14);
  ctx.fillStyle = '#FFF000';
  ctx.fill();
  try {
    const whistleImg = await loadImageCached(ASSET_URLS.whistleMark);
    ctx.drawImage(whistleImg, 50, 44, 84, 84);
  } catch {
    // Fallback skipped
  }
  ctx.restore();

  // Party Name Lockup (no decorative letter-spacing on Marathi)
  const devFont = '"Mukta", "Noto Sans Devanagari", sans-serif';
  const latinFont = '"Outfit", "Inter", "Mukta", sans-serif';

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  ctx.font =
    model.cardLanguage === 'en'
      ? `800 37px ${latinFont}`
      : `800 44px ${devFont}`;
  ctx.fillText(model.labels.partyPrimary, 160, model.cardLanguage === 'en' ? 42 : 34);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font =
    model.cardLanguage === 'en'
      ? `700 24px ${devFont}`
      : `600 24px ${latinFont}`;
  ctx.fillText(model.labels.partySecondary, 160, 92);

  // Gold Membership Card subtitle heading
  ctx.fillStyle = '#F2CA52';
  ctx.font =
    model.cardLanguage === 'en'
      ? `800 27px ${latinFont}`
      : `800 29px ${devFont}`;
  ctx.fillText(model.labels.cardHeading, 44, 156);

  // Subtle horizontal divider rule beneath header
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(42, 214, W - 84, 1.5);

  // Crisp outer golden border frame matching reference PDF
  ctx.save();
  drawRoundedRectPath(ctx, 13, 13, W - 26, H - 26, 22);
  ctx.strokeStyle = '#DFB955';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();

  // Footer text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F2CA52';
  if (side === 'front') {
    ctx.font = `800 31px ${devFont}`;
    ctx.fillText(model.labels.tagline, W / 2, 607);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
    ctx.font =
      model.cardLanguage === 'en'
        ? `600 18px ${latinFont}`
        : `600 19px ${devFont}`;
    ctx.fillText(model.labels.regionLine, W / 2, 644);
  } else {
    ctx.font = `800 33px ${devFont}`;
    ctx.fillText(model.labels.appaLine, W / 2, 619);
  }

  ctx.restore();
}

/**
 * Draws the high-contrast static QR matrix directly onto the canvas with exact
 * library quiet-zone margin (no logos, gradients, or overlays over modules).
 */
function drawQrMatrix(
  ctx: CanvasRenderingContext2D,
  qrUrl: string,
  boxX: number,
  boxY: number,
  boxSize: number
) {
  // Plain pure-white surround
  ctx.save();
  drawRoundedRectPath(ctx, boxX, boxY, boxSize, boxSize, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  const qr = QRCode.create(qrUrl, { errorCorrectionLevel: 'M' });
  const moduleCount = qr.modules.size;
  const quietModules = 4; // Strict ISO/QR-spec 4-module quiet zone
  const totalModules = moduleCount + quietModules * 2;
  const padding = 4;
  const drawableSize = boxSize - padding * 2;
  const cellSize = drawableSize / totalModules;
  const originX = boxX + padding + quietModules * cellSize;
  const originY = boxY + padding + quietModules * cellSize;

  ctx.fillStyle = '#000000';
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.modules.get(row, col)) {
        const px = Math.floor(originX + col * cellSize);
        const py = Math.floor(originY + row * cellSize);
        const nextPx = Math.floor(originX + (col + 1) * cellSize);
        const nextPy = Math.floor(originY + (row + 1) * cellSize);
        ctx.fillRect(px, py, Math.max(1, nextPx - px), Math.max(1, nextPy - py));
      }
    }
  }
  ctx.restore();
}

export async function renderMembershipCardSideToCanvas(
  model: MembershipCardModel,
  side: CardSide,
  dimensions: { width: number; height: number } = {
    width: CARD_EXPORT_PNG_WIDTH,
    height: CARD_EXPORT_PNG_HEIGHT
  }
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = dimensions.width;
  canvas.height = dimensions.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for card export.');
  }

  const scaleX = dimensions.width / CARD_LOGICAL_WIDTH;
  const scaleY = dimensions.height / CARD_LOGICAL_HEIGHT;
  ctx.scale(scaleX, scaleY);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  await drawSharedCardChrome(ctx, model, side);

  const devFont = '"Mukta", "Noto Sans Devanagari", sans-serif';
  const latinFont = '"Outfit", "Inter", "Mukta", sans-serif';
  const monoFont = '"JetBrains Mono", ui-monospace, monospace';
  const labelFont = model.cardLanguage === 'en' ? `600 18px ${latinFont}` : `600 20px ${devFont}`;

  if (side === 'front') {
    // Left Portrait Frame (rebalanced cleanly alongside center details and right Front QR)
    const frameX = 44;
    const frameY = 242;
    const frameW = 204;
    const frameH = 294;

    ctx.save();
    drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 18);
    ctx.fillStyle = 'rgba(7, 26, 71, 0.55)';
    ctx.fill();
    ctx.strokeStyle = '#DFB955';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    const photoX = frameX + 12;
    const photoY = frameY + 12;
    const photoW = frameW - 24;
    const photoH = model.photoDataUrl ? frameH - 24 : 216;

    drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 12);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(photoX, photoY, photoW, photoH);

    if (model.photoDataUrl) {
      try {
        const photoImg = await loadImageCached(model.photoDataUrl);
        const imgAspect = photoImg.naturalWidth / photoImg.naturalHeight;
        const boxAspect = photoW / photoH;
        let dw = photoW;
        let dh = photoH;
        let dx = photoX;
        let dy = photoY;
        if (imgAspect > boxAspect) {
          dh = photoH;
          dw = photoH * imgAspect;
          dx = photoX - (dw - photoW) / 2;
        } else {
          dw = photoW;
          dh = photoW / imgAspect;
          dy = photoY - (dh - photoH) * 0.25;
        }
        ctx.drawImage(photoImg, dx, dy, dw, dh);
      } catch {
        // Leave clean blank area if photo cannot decode
      }
    }
    ctx.restore();

    if (!model.photoDataUrl) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.font = model.cardLanguage === 'en' ? `600 14px ${latinFont}` : `600 17px ${devFont}`;
      ctx.fillText(model.labels.photoCaption, frameX + frameW / 2, frameY + frameH - 30);
    }
    ctx.restore();

    // Center Details Column (balanced width x: 266..734 so NOTHING overlaps the right QR panel)
    const colX = 266;
    const maxW = 468;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // 1. Full Name
    let cursorY = 238;
    ctx.fillStyle = 'rgba(191, 219, 254, 0.88)';
    ctx.font = labelFont;
    ctx.fillText(model.labels.fullName, colX, cursorY);
    cursorY += 24;

    if (model.fullName) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 26px ${devFont}`;
      const nameLines = wrapTextLines(ctx, model.fullName, maxW, 2);
      for (const line of nameLines) {
        ctx.fillText(line, colX, cursorY);
        cursorY += 30;
      }
    } else {
      cursorY += 30;
    }

    // 2. Unique Member Number
    cursorY = Math.max(cursorY + 8, 326);
    ctx.fillStyle = 'rgba(191, 219, 254, 0.88)';
    ctx.font = labelFont;
    ctx.fillText(model.labels.memberNumber, colX, cursorY);
    cursorY += 24;

    if (model.membershipCode) {
      ctx.fillStyle = '#F2CA52';
      const codeFontSize = model.membershipCode.length <= 12 ? 25 : 19.5;
      ctx.font = `800 ${codeFontSize}px ${monoFont}`;
      ctx.fillText(model.membershipCode, colX, cursorY);
    }

    // 3. Station / Town
    cursorY = 404;
    ctx.fillStyle = 'rgba(191, 219, 254, 0.88)';
    ctx.font = labelFont;
    ctx.fillText(model.labels.stationTown, colX, cursorY);
    cursorY += 24;

    if (model.stationTown) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 22px ${devFont}`;
      const locLines = wrapTextLines(ctx, model.stationTown, maxW, 2);
      for (const line of locLines) {
        ctx.fillText(line, colX, cursorY);
        cursorY += 25;
      }
    }

    // 4. Blood Group (Issue Date remains persisted in database and Admin Panel)
    cursorY = 490;
    ctx.fillStyle = 'rgba(191, 219, 254, 0.88)';
    ctx.font = labelFont;
    ctx.fillText(model.labels.bloodGroup, colX, cursorY);
    cursorY += 24;

    if (model.bloodGroup) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 22px ${latinFont}`;
      ctx.fillText(model.bloodGroup, colX, cursorY);
    }

    // Right Dedicated FRONT QR Panel (high-contrast white surround, static QR only when saved)
    const qrBoxSize = 280;
    const qrBoxX = 756;
    const qrBoxY = 242;
    if (model.isIssued && model.qrUrl) {
      drawQrMatrix(ctx, model.qrUrl, qrBoxX, qrBoxY, qrBoxSize);
    } else {
      ctx.save();
      drawRoundedRectPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 18);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(223, 185, 85, 0.52)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // BACK SIDE: Spacious Date of Birth + Residential Address (NO QR, NO repeated member number, NO terms block)
    const leftX = 48;
    const fullMaxW = 984;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    if (model.isIssued && !model.hasPersonalAccess) {
      ctx.save();
      drawRoundedRectPath(ctx, 48, 252, 984, 266, 20);
      ctx.fillStyle = 'rgba(7, 26, 71, 0.56)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(223, 185, 85, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      let titleY = 294;
      if (model.wardNumberDisplay) {
        ctx.fillStyle = '#F2CA52';
        ctx.font = `700 22px ${devFont}`;
        ctx.fillText(model.wardNumberDisplay, 84, 276);
        titleY = 316;
      }

      ctx.fillStyle = '#F2CA52';
      ctx.font = `700 27px ${devFont}`;
      ctx.fillText(model.labels.protectedReverseTitle, 84, titleY);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.font = `500 21px ${devFont}`;
      const noteLines = wrapTextLines(ctx, model.labels.protectedReverseNote, 900, 4);
      let ny = titleY + 46;
      for (const line of noteLines) {
        ctx.fillText(line, 84, ny);
        ny += 31;
      }
      ctx.restore();
    } else {
      // Top Row: Date of Birth (left) + Confirmed Municipal Ward Number (right)
      ctx.fillStyle = 'rgba(191, 219, 254, 0.88)';
      ctx.font = labelFont;
      ctx.fillText(model.labels.dateOfBirth, leftX, 248);

      if (model.dateOfBirthFormatted) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 27px ${devFont}`;
        ctx.fillText(model.dateOfBirthFormatted, leftX, 278);
      }

      const wardX = 540;
      ctx.fillStyle = 'rgba(191, 219, 254, 0.88)';
      ctx.font = labelFont;
      ctx.fillText(model.labels.wardNumber, wardX, 248);

      if (model.wardNumberDisplay) {
        ctx.fillStyle = '#F2CA52';
        ctx.font = `800 27px ${devFont}`;
        ctx.fillText(model.wardNumberDisplay, wardX, 278);
      }

      // Residential Address
      ctx.fillStyle = 'rgba(191, 219, 254, 0.88)';
      ctx.font = labelFont;
      ctx.fillText(model.labels.address, leftX, 342);

      if (model.address) {
        ctx.fillStyle = '#FFFFFF';
        let fontSize = 25;
        let lineHeight = 34;
        ctx.font = `600 ${fontSize}px ${devFont}`;
        let lines = wrapTextLines(ctx, model.address, fullMaxW, 6);
        if (lines.length > 5) {
          fontSize = 22;
          lineHeight = 30;
          ctx.font = `600 ${fontSize}px ${devFont}`;
          lines = wrapTextLines(ctx, model.address, fullMaxW, 6);
        }
        let y = 374;
        for (const line of lines) {
          ctx.fillText(line, leftX, y);
          y += lineHeight;
        }
      }
    }
  }

  return canvas;
}

export async function exportMembershipCardPngBlob(
  model: MembershipCardModel,
  side: CardSide
): Promise<Blob> {
  const canvas = await renderMembershipCardSideToCanvas(model, side, {
    width: CARD_EXPORT_PNG_WIDTH,
    height: CARD_EXPORT_PNG_HEIGHT
  });
  const rawBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not encode card PNG image.'));
    }, 'image/png');
  });

  // Embed exact 600 DPI (23622 px/m) pHYs metadata so the 2022 × 1275 PNG prints
  // at exact ISO/IEC 7810 ID-1 (CR80) size: 85.60 mm × 53.98 mm (8.56 cm × 5.40 cm).
  const rawBytes = new Uint8Array(await rawBlob.arrayBuffer());
  const calibratedBytes = injectPngPhysicalDimensions(
    rawBytes,
    CARD_EXPORT_PIXELS_PER_METER,
    CARD_EXPORT_PIXELS_PER_METER
  );
  return new Blob([calibratedBytes], { type: 'image/png' });
}

/**
 * Pure PDF assembler used by `exportMembershipCardPdfBlob` and unit-tested directly
 * to guarantee exact ISO/IEC 7810 ID-1 (CR80) page dimensions:
 * - Page 1: Front (with single operational unique QR)
 * - Page 2: Back (Date of Birth + Residential Address, no QR)
 * - Exact page size: 85.60 mm × 53.98 mm (8.56 cm × 5.398 cm / 3.37 × 2.13 in)
 */
export function buildMembershipCardPdfDocument(
  frontPngDataUrl: string,
  backPngDataUrl: string,
  membershipCode?: string
): jsPDF {
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [CARD_WIDTH_MM, CARD_HEIGHT_MM],
    compress: true
  });

  pdf.setProperties({
    title: membershipCode
      ? `BVA Membership Card ${membershipCode}`
      : 'BVA Membership Card',
    subject: 'ISO/IEC 7810 ID-1 (CR80) 85.60 mm × 53.98 mm BVA Membership Card',
    creator: 'Bahujan Vikas Aaghadi Digital Membership System'
  });

  pdf.addImage(
    frontPngDataUrl,
    'PNG',
    0,
    0,
    CARD_WIDTH_MM,
    CARD_HEIGHT_MM,
    undefined,
    'FAST'
  );
  pdf.addPage([CARD_WIDTH_MM, CARD_HEIGHT_MM], 'landscape');
  pdf.addImage(
    backPngDataUrl,
    'PNG',
    0,
    0,
    CARD_WIDTH_MM,
    CARD_HEIGHT_MM,
    undefined,
    'FAST'
  );

  return pdf;
}

/**
 * Generates an exact 2-page BVA Membership Card PDF:
 * - Page 1: Front (with single operational unique QR)
 * - Page 2: Back (Date of Birth + Residential Address, no QR)
 * - Exact ISO/IEC 7810 ID-1 (CR80) page size: 85.60 mm × 53.98 mm (8.56 cm × 5.4 cm / 3.37 × 2.13 in)
 * - Rasterized at exact 600 DPI (2022 × 1275 px) so Devanagari & Front QR are razor-sharp in print
 */
export async function exportMembershipCardPdfBlob(
  model: MembershipCardModel
): Promise<Blob> {
  const [frontCanvas, backCanvas] = await Promise.all([
    renderMembershipCardSideToCanvas(model, 'front', {
      width: CARD_EXPORT_PNG_WIDTH,
      height: CARD_EXPORT_PNG_HEIGHT
    }),
    renderMembershipCardSideToCanvas(model, 'back', {
      width: CARD_EXPORT_PNG_WIDTH,
      height: CARD_EXPORT_PNG_HEIGHT
    })
  ]);

  const frontDataUrl = frontCanvas.toDataURL('image/png');
  const backDataUrl = backCanvas.toDataURL('image/png');

  const pdf = buildMembershipCardPdfDocument(
    frontDataUrl,
    backDataUrl,
    model.membershipCode
  );
  return pdf.output('blob');
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
