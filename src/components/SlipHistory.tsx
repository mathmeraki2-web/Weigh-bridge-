import { useState } from 'react';
import { Download, Eye, FileSpreadsheet, Search, Trash2, Upload } from 'lucide-react';
import type { SavedSlip } from '../types/slip';
import { filterSlips, formatDisplayDate, formatRecordDate } from '../utils/slipMath';

interface SlipHistoryProps {
  slips: SavedSlip[];
  loading: boolean;
  onView: (slip: SavedSlip) => void;
  onDownload: (slip: SavedSlip) => void;
  onLoadIntoForm: (slip: SavedSlip) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onGoCreate: () => void;
}

export function SlipHistory({
  slips,
  loading,
  onView,
  onDownload,
  onLoadIntoForm,
  onDelete,
  onClearAll,
  onGoCreate,
}: SlipHistoryProps) {
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = filterSlips(slips, query);
  const totalNetKg = filtered.reduce((sum, s) => sum + s.netWt, 0);

  if (loading) {
    return (
      <div className="bg-white border border-[#E2E6EC] rounded-lg p-8 space-y-3" aria-busy="true">
        <div className="h-5 w-40 bg-[#E2E6EC] rounded animate-pulse" />
        <div className="h-12 w-full bg-[#F1F5F9] rounded animate-pulse" />
        <div className="h-12 w-full bg-[#F1F5F9] rounded animate-pulse" />
      </div>
    );
  }

  if (slips.length === 0) {
    return (
      <div className="bg-white border border-[#E2E6EC] rounded-lg px-6 py-16 text-center max-w-2xl mx-auto">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#475569]">
          <FileSpreadsheet className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-[#0F172A]">No saved slips yet</h2>
        <p className="mt-1.5 text-sm text-[#64748B] max-w-sm mx-auto">
          Fill out the slip form and select Generate &amp; Save to archive PNG copies in your local record history.
        </p>
        <button
          type="button"
          onClick={onGoCreate}
          className="mt-6 inline-flex items-center justify-center h-9 px-4 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Create First Slip
        </button>
      </div>
    );
  }

  return (
    <section className="space-y-4" aria-label="Saved weighbridge slips">
      {/* Toolbar */}
      <div className="bg-white border border-[#E2E6EC] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="history-search" className="sr-only">
            Search saved slips
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            id="history-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by RST, vehicle, customer, material, or date..."
            className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/25 focus-visible:border-[#1D4ED8]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569]">
          <span className="font-mono tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'record' : 'records'} · Net {totalNetKg.toLocaleString()} kg
          </span>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="text-xs font-medium text-[#DC2626] hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear All
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <span className="text-[#DC2626] font-medium">Delete all?</span>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="h-7 px-2.5 text-xs font-semibold text-white bg-[#DC2626] rounded hover:bg-[#B91C1C] cursor-pointer whitespace-nowrap"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-7 px-2.5 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E6EC] rounded-lg p-10 text-center">
          <p className="text-sm text-[#475569]">
            No slips match <span className="font-medium text-[#0F172A]">&ldquo;{query}&rdquo;</span>.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-3 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" data-testid="history-grid">
          {filtered.map((slip) => (
            <article
              key={slip.id}
              className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() => onView(slip)}
                className="block w-full bg-[#F8FAFC] border-b border-[#E2E6EC] p-3 text-left hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                aria-label={`View slip image for RST ${slip.data.rstNo}`}
              >
                <img
                  src={slip.imageDataUrl}
                  alt={`Weighbridge slip RST ${slip.data.rstNo} for vehicle ${slip.data.vehicleNo}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto block border border-[#E2E6EC] bg-white"
                />
              </button>

              <div className="p-4 flex-1 flex flex-col gap-3">
                <div className="min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-mono tabular-nums text-sm font-semibold text-[#0F172A] truncate">
                      RST {slip.data.rstNo}
                    </h3>
                    <span className="font-mono tabular-nums text-sm font-semibold text-[#0F172A] whitespace-nowrap shrink-0">
                      {slip.netWt} kg
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569] truncate font-mono uppercase">
                    {slip.data.vehicleNo}
                    {slip.data.material ? ` · ${slip.data.material}` : ''}
                    {slip.data.customer ? ` · ${slip.data.customer}` : ''}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Gross {formatDisplayDate(slip.data.grossDate)} · Saved {formatRecordDate(slip.createdAt)}
                  </p>
                </div>

                <div className="mt-auto pt-3 border-t border-[#E2E6EC] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onView(slip)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
                      aria-label={`View slip RST ${slip.data.rstNo}`}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownload(slip)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
                      aria-label={`Download PNG for slip RST ${slip.data.rstNo}`}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      PNG
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadIntoForm(slip)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
                      aria-label={`Load slip RST ${slip.data.rstNo} into form`}
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDelete(slip.id)}
                    className="inline-flex items-center justify-center h-8 w-8 text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] rounded transition-colors cursor-pointer shrink-0"
                    aria-label={`Delete slip RST ${slip.data.rstNo}`}
                    title="Delete slip"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
