import { useEffect } from 'react';
import { Download, Printer, Upload, X } from 'lucide-react';
import type { SavedSlip } from '../types/slip';
import { formatDisplayDate, formatRecordDate } from '../utils/slipMath';

interface SlipModalProps {
  slip: SavedSlip | null;
  onClose: () => void;
  onDownload: (slip: SavedSlip) => void;
  onLoadIntoForm: (slip: SavedSlip) => void;
}

export function SlipModal({ slip, onClose, onDownload, onLoadIntoForm }: SlipModalProps) {
  useEffect(() => {
    if (!slip) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [slip, onClose]);

  if (!slip) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="slip-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-white border border-[#E2E6EC] rounded-lg overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E2E6EC]">
          <div className="min-w-0">
            <h2 id="slip-modal-title" className="font-mono tabular-nums text-sm font-semibold text-[#0F172A]">
              RST {slip.data.rstNo} · {slip.data.vehicleNo.toUpperCase()}
            </h2>
            <p className="text-xs text-[#64748B]">
              Net {slip.netWt} kg · Gross Date {formatDisplayDate(slip.data.grossDate)} · Saved {formatRecordDate(slip.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer shrink-0"
            aria-label="Close slip preview"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          id={slip ? 'printable-slip-modal-area' : undefined}
          className="p-4 sm:p-6 bg-[#F1F5F9] overflow-auto flex-1 flex items-center justify-center"
        >
          <img
            src={slip.imageDataUrl}
            alt={`Full size weighbridge slip RST ${slip.data.rstNo}`}
            referrerPolicy="no-referrer"
            className="w-full h-auto max-w-4xl bg-white border border-[#CBD5E1]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-[#E2E6EC] bg-white">
          <span className="text-xs font-mono text-[#64748B] truncate">{slip.filename}</span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onLoadIntoForm(slip);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Load into Form
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print
            </button>
            <button
              type="button"
              onClick={() => onDownload(slip)}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
