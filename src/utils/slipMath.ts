import type { BusinessHeader, SavedSlip, SlipFormData, ValidationErrors } from '../types/slip';

const DIGIT_WORDS = [
  'ZERO',
  'ONE',
  'TWO',
  'THREE',
  'FOUR',
  'FIVE',
  'SIX',
  'SEVEN',
  'EIGHT',
  'NINE',
] as const;

export const DEFAULT_BUSINESS_HEADER: BusinessHeader = {
  weighbridgeName: 'YOUR WEIGHBRIDGE NAME',
  addressLine: 'MAIN ROAD, INDUSTRIAL AREA',
  headerMobile: '9800000000',
  operatorMobile: '9800000001',
};

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTimeHHMM(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function createInitialFormData(
  header: BusinessHeader = DEFAULT_BUSINESS_HEADER,
  rstNo = '1001',
): SlipFormData {
  const today = getTodayIsoDate();
  return {
    weighbridgeName: header.weighbridgeName,
    addressLine: header.addressLine,
    headerMobile: header.headerMobile,
    operatorMobile: header.operatorMobile,
    rstNo,
    customer: '',
    vehicleNo: 'XX00AB1234',
    vehicleType: 'TRUCK 22',
    material: 'DHAN',
    grossWt: '24500',
    grossDate: today,
    grossTime: '18:30',
    tareWt: '8200',
    tareDate: today,
    tareTime: '09:15',
    chargesLabel: '1',
    chargesAmount: '350',
  };
}

export function parseWeight(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, '');
  if (!trimmed || !/^\d+(\.\d+)?$/.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0) {
    return null;
  }
  return Math.round(value);
}

export function calculateNetWeight(grossWt: string, tareWt: string): number | null {
  const gross = parseWeight(grossWt);
  const tare = parseWeight(tareWt);
  if (gross === null || tare === null) {
    return null;
  }
  if (gross < tare) {
    return null;
  }
  return gross - tare;
}

export function numberToDigitWords(value: number): string {
  if (!Number.isFinite(value) || value < 0) {
    return '';
  }
  const digits = String(Math.round(value));
  return digits
    .split('')
    .map((ch) => DIGIT_WORDS[Number(ch)])
    .join(' ');
}

export function formatDisplayDate(isoDate: string): string {
  const trimmed = isoDate.trim();
  if (!trimmed) {
    return '--/--/----';
  }
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  return trimmed;
}

export function formatDisplayTime(timeStr: string): string {
  const trimmed = timeStr.trim();
  if (!trimmed) {
    return '--:--';
  }
  return trimmed.slice(0, 5);
}

export function validateSlipForm(data: SlipFormData): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!data.weighbridgeName.trim()) {
    errors.weighbridgeName = 'Enter the weighbridge or business name.';
  }
  if (!data.rstNo.trim()) {
    errors.rstNo = 'Enter an RST / slip number.';
  }
  if (!data.vehicleNo.trim()) {
    errors.vehicleNo = 'Enter a vehicle number.';
  }

  const gross = parseWeight(data.grossWt);
  const tare = parseWeight(data.tareWt);

  if (gross === null) {
    errors.grossWt = 'Enter a valid non-negative gross weight.';
  }
  if (tare === null) {
    errors.tareWt = 'Enter a valid non-negative tare weight.';
  }
  if (gross !== null && tare !== null && gross < tare) {
    errors.weights = 'Gross weight must be greater than or equal to tare weight.';
  }

  if (data.chargesAmount.trim()) {
    const charges = Number(data.chargesAmount.trim().replace(/,/g, ''));
    if (!Number.isFinite(charges) || charges < 0) {
      errors.chargesAmount = 'Enter a valid non-negative charge amount.';
    }
  }

  if (!data.grossDate.trim()) {
    errors.grossDate = 'Select a gross weight date.';
  }
  if (!data.tareDate.trim()) {
    errors.tareDate = 'Select a tare weight date.';
  }

  return errors;
}

export function buildSlipFilename(data: SlipFormData): string {
  const sanitize = (str: string) =>
    str
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const rst = sanitize(data.rstNo) || 'slip';
  const vehicle = sanitize(data.vehicleNo) || 'vehicle';
  return `weigh-slip-${rst}-${vehicle}.png`;
}

export function incrementRstNumber(rstNo: string): string {
  const trimmed = rstNo.trim();
  const match = /^(.*?)(\d+)$/.exec(trimmed);
  if (!match) {
    return trimmed ? `${trimmed}-1` : '1001';
  }
  const [, prefix, numPart] = match;
  const nextVal = String(Number(numPart) + 1).padStart(numPart.length, '0');
  return `${prefix}${nextVal}`;
}

export function filterSlips(slips: SavedSlip[], query: string): SavedSlip[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return slips;
  }
  return slips.filter((slip) => {
    const { data } = slip;
    const haystack = [
      data.rstNo,
      data.vehicleNo,
      data.customer,
      data.material,
      data.vehicleType,
      data.weighbridgeName,
      formatDisplayDate(data.grossDate),
      formatDisplayDate(data.tareDate),
      String(slip.netWt),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(needle);
  });
}

export function formatRecordDate(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
