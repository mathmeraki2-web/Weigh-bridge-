export interface BusinessHeader {
  weighbridgeName: string;
  addressLine: string;
  headerMobile: string;
  operatorMobile: string;
}

export interface SlipFormData extends BusinessHeader {
  rstNo: string;
  customer: string;
  vehicleNo: string;
  vehicleType: string;
  material: string;
  grossWt: string;
  grossDate: string; // YYYY-MM-DD
  grossTime: string; // HH:MM
  tareWt: string;
  tareDate: string; // YYYY-MM-DD
  tareTime: string; // HH:MM
  chargesLabel: string; // e.g. "1"
  chargesAmount: string;
}

export interface SavedSlip {
  id: string;
  createdAt: string; // ISO timestamp
  data: SlipFormData;
  netWt: number;
  netWtWords: string;
  imageDataUrl: string;
  filename: string;
}

export type ValidationErrors = Partial<Record<keyof SlipFormData | 'weights', string>>;

export type AppView = 'create' | 'history' | 'defaults';
