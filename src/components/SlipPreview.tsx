import { useEffect, useRef } from 'react';
import { Download, Printer, RotateCcw, Save } from 'lucide-react';
import type { SlipFormData } from '../types/slip';
import { renderSlipToCanvas } from '../utils/slipRenderer';

interface SlipPreviewProps {
  data: SlipFormData;
  isValid: boolean;
  autoIncrementRst: boolean;
  onToggleAutoIncrement: (checked: boolean) => void;
  onSaveAndGenerate: () => void;
  onDownloadCurrent: () => void;
  onPrintCurrent: () => void;
  onResetForm: () => void;
  lastSavedMessage: string | null;
}

export function SlipPreview({
  data,
  isValid,
  autoIncrementRst,
  onToggleAutoIncrement,
  onSaveAndGenerate,
  onDownloadCurrent,
  onPrintCurrent,
  onResetForm,
  lastSavedMessage,
}: SlipPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderSlipToCanvas(canvas, data);

    // Re-render once IBM Plex Mono finishes loading on initial paint
    if (typeof document !== 'undefined' && document.fonts) {
      let cancelled = false;
      document.fonts.ready.then(() => {
        if (!cancelled && canvasRef.current) {
          renderSlipToCanvas(canvasRef.current, data);
        }
      });
      return () => {
        cancelled = true;
      };
    }
  }, [data]);

  return (
    <section
      className="space-y-4"
      aria-label="Live digital slip preview"
    >
      {/* Preview Surface */}
      <div className="bg-white border border-[#E2E6EC] rounded-lg p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">Live Digital Slip Preview</h2>
            <p className="text-xs text-[#64748B]">
              Updates automatically as you type · Dual sprocket-hole margins · High-res PNG
            </p>
          </div>
          {lastSavedMessage && (
            <span
              className="text-xs font-medium text-[#166534]"
              role="status"
              aria-live="polite"
            >
              {lastSavedMessage}
            </span>
          )}
        </div>

        <div
          id="printable-slip-area"
          className="bg-[#F1F5F9] p-3 sm:p-5 rounded-md border border-[#E2E6EC]"
        >
          <canvas
            ref={canvasRef}
            data-testid="slip-preview-canvas"
            className="block w-full h-auto bg-white"
            aria-label={`Digital weighbridge slip preview for RST ${data.rstNo || 'blank'}, vehicle ${data.vehicleNo || 'blank'}`}
          />
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-[#475569] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoIncrementRst}
              onChange={(e) => onToggleAutoIncrement(e.target.checked)}
              className="h-4 w-4 rounded border-[#CBD5E1] text-[#1D4ED8] focus:ring-[#1D4ED8]/30"
            />
            <span>Auto-increment RST after saving</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onResetForm}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>

            <button
              type="button"
              onClick={onPrintCurrent}
              disabled={!isValid}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print
            </button>

            <button
              type="button"
              onClick={onDownloadCurrent}
              disabled={!isValid}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download PNG
            </button>

            <button
              type="button"
              onClick={onSaveAndGenerate}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              Generate & Save
            </button>
          </div>
        </div>
      </div>

      {/* Concise Record Summary Strip */}
      <div className="bg-white border border-[#E2E6EC] rounded-lg px-5 py-3.5 grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div>
          <div className="text-[11px] font-medium text-[#64748B]">RST Number</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-[#0F172A] truncate">
            {data.rstNo.trim() || '—'}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-[#64748B]">Vehicle No.</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-[#0F172A] uppercase truncate">
            {data.vehicleNo.trim() || '—'}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-[#64748B]">Material</div>
          <div className="font-mono text-sm font-semibold text-[#0F172A] uppercase truncate">
            {data.material.trim() || '—'}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-[#64748B]">Charges</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-[#0F172A] truncate">
            Rs. {data.chargesAmount.trim() || '0'}
          </div>
        </div>
      </div>
    </section>
  );
}
