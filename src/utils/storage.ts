import type { BusinessHeader, SavedSlip } from '../types/slip';
import { DEFAULT_BUSINESS_HEADER } from './slipMath';

const DB_NAME = 'weighledger_db';
const DB_VERSION = 1;
const STORE_NAME = 'slips';
const FALLBACK_SLIPS_KEY = 'weighledger_slips_fallback_v1';
const HEADER_KEY = 'weighledger_business_header_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readFallbackSlips(): SavedSlip[] {
  try {
    const raw = localStorage.getItem(FALLBACK_SLIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedSlip[]) : [];
  } catch {
    return [];
  }
}

function writeFallbackSlips(slips: SavedSlip[]): void {
  try {
    localStorage.setItem(FALLBACK_SLIPS_KEY, JSON.stringify(slips));
  } catch {
    // Storage quota exceeded — ignore safely in fallback
  }
}

export async function getAllSlipRecords(): Promise<SavedSlip[]> {
  try {
    const db = await openDatabase();
    return await new Promise<SavedSlip[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as SavedSlip[]) ?? [];
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        resolve(items);
      };
      req.onerror = () => reject(req.error ?? new Error('Read failed'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    return readFallbackSlips().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export async function saveSlipRecord(slip: SavedSlip): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(slip);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Write failed'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    const existing = readFallbackSlips().filter((item) => item.id !== slip.id);
    writeFallbackSlips([slip, ...existing]);
  }
}

export async function deleteSlipRecord(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Delete failed'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    const existing = readFallbackSlips().filter((item) => item.id !== id);
    writeFallbackSlips(existing);
  }
}

export async function clearAllSlipRecords(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Clear failed'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    writeFallbackSlips([]);
  }
}

export function loadBusinessHeader(): BusinessHeader {
  try {
    const raw = localStorage.getItem(HEADER_KEY);
    if (!raw) return DEFAULT_BUSINESS_HEADER;
    const parsed = JSON.parse(raw) as Partial<BusinessHeader>;
    return {
      weighbridgeName:
        typeof parsed.weighbridgeName === 'string' && parsed.weighbridgeName.trim()
          ? parsed.weighbridgeName
          : DEFAULT_BUSINESS_HEADER.weighbridgeName,
      addressLine:
        typeof parsed.addressLine === 'string'
          ? parsed.addressLine
          : DEFAULT_BUSINESS_HEADER.addressLine,
      headerMobile:
        typeof parsed.headerMobile === 'string'
          ? parsed.headerMobile
          : DEFAULT_BUSINESS_HEADER.headerMobile,
      operatorMobile:
        typeof parsed.operatorMobile === 'string'
          ? parsed.operatorMobile
          : DEFAULT_BUSINESS_HEADER.operatorMobile,
    };
  } catch {
    return DEFAULT_BUSINESS_HEADER;
  }
}

export function saveBusinessHeader(header: BusinessHeader): void {
  try {
    localStorage.setItem(HEADER_KEY, JSON.stringify(header));
  } catch {
    // Ignore storage failures
  }
}

export function triggerPngDownload(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
