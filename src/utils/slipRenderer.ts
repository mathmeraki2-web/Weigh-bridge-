import type { SlipFormData } from '../types/slip';
import {
  calculateNetWeight,
  formatDisplayDate,
  formatDisplayTime,
  numberToDigitWords,
  parseWeight,
} from './slipMath';

export const SLIP_LOGICAL_WIDTH = 1120;
export const SLIP_LOGICAL_HEIGHT = 630;
const EXPORT_SCALE = 2;

function getMonoFont(weight: number, sizePx: number): string {
  return `${weight} ${sizePx}px "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  weight: number,
  initialSize: number,
  minSize = 12,
): number {
  let size = initialSize;
  ctx.font = getMonoFont(weight, size);
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 1;
    ctx.font = getMonoFont(weight, size);
  }
  return size;
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) {
    return text;
  }
  const ellipsis = '...';
  let result = text;
  while (result.length > 0 && ctx.measureText(result + ellipsis).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return result + ellipsis;
}

function drawDashedLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y: number,
  x2: number,
  color: string,
  dash: number[] = [7, 5],
  lineWidth = 1.5,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

function drawVerticalDashedLine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y1: number,
  y2: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(x, y1);
  ctx.lineTo(x, y2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders a crisp, flat, upright digital continuous-form weighbridge slip
 * with evenly spaced tractor-feed sprocket holes on BOTH left and right edges.
 * Intentionally flat and non-photographic for clean electronic record-keeping.
 */
export function renderSlipToCanvas(canvas: HTMLCanvasElement, data: SlipFormData): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }

  const width = SLIP_LOGICAL_WIDTH;
  const height = SLIP_LOGICAL_HEIGHT;

  canvas.width = width * EXPORT_SCALE;
  canvas.height = height * EXPORT_SCALE;

  ctx.save();
  ctx.scale(EXPORT_SCALE, EXPORT_SCALE);
  ctx.textBaseline = 'middle';

  // Dual tractor-feed sprocket margins (left & right)
  const marginWidth = 68;
  const leftPerfX = marginWidth;
  const rightPerfX = width - marginWidth;

  // Pure white background across the entire slip including sprocket-hole margins
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Clean outer hairline border
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, 0.75, width - 1.5, height - 1.5);

  drawVerticalDashedLine(ctx, leftPerfX, 12, height - 12, '#CBD5E1');
  drawVerticalDashedLine(ctx, rightPerfX, 12, height - 12, '#CBD5E1');

  // Evenly spaced circular sprocket holes on BOTH sides
  const holeCount = 8;
  const holeRadius = 11;
  const holeStartY = 50;
  const holeEndY = height - 50;
  const holeStep = (holeEndY - holeStartY) / (holeCount - 1);
  const leftHoleX = marginWidth / 2;
  const rightHoleX = width - marginWidth / 2;

  for (let i = 0; i < holeCount; i += 1) {
    const cy = holeStartY + i * holeStep;
    for (const cx of [leftHoleX, rightHoleX]) {
      ctx.beginPath();
      ctx.arc(cx, cy, holeRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#94A3B8';
      ctx.stroke();
    }
  }

  // Printable interior coordinates
  const contentLeft = leftPerfX + 42;
  const contentRight = rightPerfX - 42;
  const contentWidth = contentRight - contentLeft;
  const centerX = width / 2;
  const ink = '#374151';
  const mutedInk = '#4B5563';

  // --- Header Block (Centered) ---
  const titleText = `* ${(data.weighbridgeName || 'WEIGHBRIDGE NAME').trim().toUpperCase()} *`;
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  const titleSize = fitText(ctx, titleText, contentWidth - 20, 700, 29, 18);
  ctx.font = getMonoFont(700, titleSize);
  ctx.fillText(truncateText(ctx, titleText, contentWidth - 20), centerX, 74);

  const addressText = (data.addressLine || '').trim().toUpperCase();
  if (addressText) {
    const addrSize = fitText(ctx, addressText, contentWidth - 20, 500, 18, 13);
    ctx.font = getMonoFont(500, addrSize);
    ctx.fillText(truncateText(ctx, addressText, contentWidth - 20), centerX, 112);
  }

  const headerMobile = data.headerMobile.trim();
  if (headerMobile) {
    ctx.font = getMonoFont(500, 18);
    ctx.fillText(`MOBILE NO. ${headerMobile.toUpperCase()}`, centerX, 144);
  }

  // Clean subtle header rule
  drawDashedLine(ctx, contentLeft, 174, contentRight, '#CBD5E1', [4, 4], 1);

  // --- Metadata Block (Two Columns) ---
  ctx.textAlign = 'left';
  ctx.fillStyle = ink;

  const col1LabelX = contentLeft;
  const col1ColonX = contentLeft + 158;
  const col1ValX = contentLeft + 178;

  const col2LabelX = contentLeft + 498;
  const col2ColonX = contentLeft + 638;
  const col2ValX = contentLeft + 658;
  const col2MaxW = contentRight - col2ValX;

  const row1Y = 212;
  const row2Y = 248;
  const row3Y = 282;

  // Row 1: RST NO | VEHICLE NO
  ctx.font = getMonoFont(500, 18);
  ctx.fillText('RST NO', col1LabelX, row1Y);
  ctx.fillText(':', col1ColonX, row1Y);

  const rstVal = (data.rstNo || '----').trim().toUpperCase();
  const rstSize = fitText(ctx, rstVal, col2LabelX - col1ValX - 24, 700, 26, 16);
  ctx.font = getMonoFont(700, rstSize);
  ctx.fillText(truncateText(ctx, rstVal, col2LabelX - col1ValX - 24), col1ValX, row1Y);

  ctx.font = getMonoFont(500, 18);
  ctx.fillText('VEHICLE NO', col2LabelX, row1Y);
  ctx.fillText(':', col2ColonX, row1Y);

  const vehicleVal = (data.vehicleNo || '----').trim().toUpperCase();
  const vehSize = fitText(ctx, vehicleVal, col2MaxW, 700, 25, 16);
  ctx.font = getMonoFont(700, vehSize);
  ctx.fillText(truncateText(ctx, vehicleVal, col2MaxW), col2ValX, row1Y);

  // Row 2: CUSTOMER | MATERIAL
  ctx.font = getMonoFont(500, 18);
  ctx.fillText('CUSTOMER', col1LabelX, row2Y);
  ctx.fillText(':', col1ColonX, row2Y);

  const customerVal = data.customer.trim().toUpperCase();
  if (customerVal) {
    const custSize = fitText(ctx, customerVal, col2LabelX - col1ValX - 24, 600, 18, 13);
    ctx.font = getMonoFont(600, custSize);
    ctx.fillText(truncateText(ctx, customerVal, col2LabelX - col1ValX - 24), col1ValX, row2Y);
  }

  ctx.font = getMonoFont(500, 18);
  ctx.fillText('MATERIAL', col2LabelX, row2Y);
  ctx.fillText(':', col2ColonX, row2Y);

  const materialVal = data.material.trim().toUpperCase();
  if (materialVal) {
    const matSize = fitText(ctx, materialVal, col2MaxW, 600, 18, 13);
    ctx.font = getMonoFont(600, matSize);
    ctx.fillText(truncateText(ctx, materialVal, col2MaxW), col2ValX, row2Y);
  }

  // Row 3: VEHICLE TYPE
  ctx.font = getMonoFont(500, 18);
  ctx.fillText('VEHICLE TYPE', col1LabelX, row3Y);
  ctx.fillText(':', col1ColonX, row3Y);

  const vTypeVal = data.vehicleType.trim().toUpperCase();
  if (vTypeVal) {
    const vTypeSize = fitText(ctx, vTypeVal, col2LabelX - col1ValX - 24, 600, 18, 13);
    ctx.font = getMonoFont(600, vTypeSize);
    ctx.fillText(truncateText(ctx, vTypeVal, col2LabelX - col1ValX - 24), col1ValX, row3Y);
  }

  // --- Weight Readings Block ---
  const grossVal = parseWeight(data.grossWt);
  const tareVal = parseWeight(data.tareWt);
  const netVal = calculateNetWeight(data.grossWt, data.tareWt);

  const grossY = 336;
  const tareY = 374;
  const netY = 414;

  const weightLabelX = contentLeft;
  const weightNumRightX = contentLeft + 266;
  const weightUnitX = contentLeft + 278;
  const dateTimeX = contentLeft + 362;

  const drawWeightRow = (
    label: string,
    amount: number | null,
    y: number,
    isNet = false,
  ) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    ctx.font = getMonoFont(isNet ? 600 : 500, 19);
    ctx.fillText(label, weightLabelX, y);

    ctx.textAlign = 'right';
    ctx.font = getMonoFont(700, 26);
    ctx.fillText(amount !== null ? String(amount) : '-----', weightNumRightX, y);

    ctx.textAlign = 'left';
    ctx.font = getMonoFont(500, 18);
    ctx.fillText('kg', weightUnitX, y);
  };

  drawWeightRow('GROSS Wt:', grossVal, grossY, false);
  ctx.font = getMonoFont(500, 18);
  ctx.fillText(
    `Date:${formatDisplayDate(data.grossDate)}  Time:${formatDisplayTime(data.grossTime)}`,
    dateTimeX,
    grossY,
  );

  drawWeightRow('TARE  Wt:', tareVal, tareY, false);
  ctx.font = getMonoFont(500, 18);
  ctx.fillText(
    `Date:${formatDisplayDate(data.tareDate)}  Time:${formatDisplayTime(data.tareTime)}`,
    dateTimeX,
    tareY,
  );

  drawWeightRow('NET   Wt:', netVal, netY, true);
  const wordsText =
    netVal !== null ? `${numberToDigitWords(netVal)} kg` : 'INVALID WEIGHTS';
  const wordsMaxW = contentRight - dateTimeX;
  const wordsSize = fitText(ctx, wordsText, wordsMaxW, 600, 17, 12);
  ctx.font = getMonoFont(600, wordsSize);
  ctx.fillText(truncateText(ctx, wordsText, wordsMaxW), dateTimeX, netY);

  // --- Charges Line ---
  const chargesY = 468;
  const chargesLabel = (data.chargesLabel || '1').trim();
  const chargesAmount = data.chargesAmount.trim() || '0';
  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  ctx.font = getMonoFont(500, 18);
  ctx.fillText(`Charges (${chargesLabel}): Rs. ${chargesAmount}`, contentLeft, chargesY);

  // --- Upper Signature Divider ---
  drawDashedLine(ctx, contentLeft, 500, contentRight, '#4B5563', [7, 5], 1.5);

  // --- Signature & Operator Mobile Row ---
  const sigY = 538;
  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  ctx.font = getMonoFont(500, 18);
  ctx.fillText("OPERATOR'S SIGNATURE:", contentLeft, sigY);

  if (data.operatorMobile.trim()) {
    ctx.textAlign = 'right';
    ctx.font = getMonoFont(500, 18);
    ctx.fillText(`MO:- ${data.operatorMobile.trim().toUpperCase()}`, contentRight, sigY);
  }

  // --- Bottom Dashed Divider ---
  drawDashedLine(ctx, contentLeft, 574, contentRight, '#4B5563', [7, 5], 1.5);

  // --- Unmistakable Honest Digital Record Label ---
  ctx.textAlign = 'center';
  ctx.fillStyle = mutedInk;
  ctx.font = getMonoFont(500, 11);
  ctx.fillText('DIGITAL RECORD COPY', centerX, 602);

  ctx.restore();
}

export function generateSlipPngDataUrl(data: SlipFormData): string {
  const canvas = document.createElement('canvas');
  renderSlipToCanvas(canvas, data);
  return canvas.toDataURL('image/png');
}
