/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { DefaultsPanel } from './components/DefaultsPanel';
import { SlipForm } from './components/SlipForm';
import { SlipHistory } from './components/SlipHistory';
import { SlipModal } from './components/SlipModal';
import { SlipPreview } from './components/SlipPreview';
import type { AppView, BusinessHeader, SavedSlip, SlipFormData, ValidationErrors } from './types/slip';
import {
  buildSlipFilename,
  calculateNetWeight,
  createInitialFormData,
  formatDisplayDate,
  incrementRstNumber,
  numberToDigitWords,
  validateSlipForm,
} from './utils/slipMath';
import { generateSlipPngDataUrl } from './utils/slipRenderer';
import {
  clearAllSlipRecords,
  deleteSlipRecord,
  getAllSlipRecords,
  loadBusinessHeader,
  saveBusinessHeader,
  saveSlipRecord,
  triggerPngDownload,
} from './utils/storage';

function makeSlipId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `slip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [defaultHeader, setDefaultHeader] = useState<BusinessHeader>(() => loadBusinessHeader());
  const [formData, setFormData] = useState<SlipFormData>(() => createInitialFormData(loadBusinessHeader()));
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [activeView, setActiveView] = useState<AppView>('create');
  const [slips, setSlips] = useState<SavedSlip[]>([]);
  const [loadingSlips, setLoadingSlips] = useState(true);
  const [selectedSlip, setSelectedSlip] = useState<SavedSlip | null>(null);
  const [autoIncrementRst, setAutoIncrementRst] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const showStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  useEffect(() => {
    let active = true;
    getAllSlipRecords()
      .then((records) => {
        if (!active) return;
        setSlips(records);
        setLoadingSlips(false);
        if (records.length > 0) {
          const nextRst = incrementRstNumber(records[0].data.rstNo);
          setFormData((prev) => (prev.rstNo === '1001' ? { ...prev, rstNo: nextRst } : prev));
        }
      })
      .catch(() => {
        if (active) setLoadingSlips(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const liveErrors = useMemo(() => validateSlipForm(formData), [formData]);
  const isFormValid = Object.keys(liveErrors).length === 0;

  const handleFieldChange = useCallback(
    <K extends keyof SlipFormData>(field: K, value: SlipFormData[K]) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => {
        if (!prev[field] && !prev.weights) return prev;
        const next = { ...prev };
        delete next[field];
        if (field === 'grossWt' || field === 'tareWt') {
          delete next.weights;
        }
        return next;
      });
    },
    [],
  );

  const handleSaveAndGenerate = useCallback(async () => {
    const validation = validateSlipForm(formData);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      setActiveView('create');
      return;
    }

    const netWt = calculateNetWeight(formData.grossWt, formData.tareWt);
    if (netWt === null) {
      setErrors({ weights: 'Gross weight must be greater than or equal to tare weight.' });
      return;
    }

    const imageDataUrl = generateSlipPngDataUrl(formData);
    const filename = buildSlipFilename(formData);
    const record: SavedSlip = {
      id: makeSlipId(),
      createdAt: new Date().toISOString(),
      data: { ...formData },
      netWt,
      netWtWords: numberToDigitWords(netWt),
      imageDataUrl,
      filename,
    };

    await saveSlipRecord(record);
    setSlips((prev) => [record, ...prev]);
    setErrors({});

    if (autoIncrementRst) {
      setFormData((prev) => ({ ...prev, rstNo: incrementRstNumber(prev.rstNo) }));
    }

    showStatus(`Saved RST ${record.data.rstNo}`);
  }, [autoIncrementRst, formData, showStatus]);

  const handleDownloadCurrent = useCallback(() => {
    const validation = validateSlipForm(formData);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    const imageDataUrl = generateSlipPngDataUrl(formData);
    triggerPngDownload(imageDataUrl, buildSlipFilename(formData));
  }, [formData]);

  const handlePrintCurrent = useCallback(() => {
    const validation = validateSlipForm(formData);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    window.print();
  }, [formData]);

  const handleResetForm = useCallback(() => {
    const nextRst = slips.length > 0 ? incrementRstNumber(slips[0].data.rstNo) : '1001';
    setFormData(createInitialFormData(defaultHeader, nextRst));
    setErrors({});
  }, [defaultHeader, slips]);

  const handleDeleteSlip = useCallback(
    async (id: string) => {
      await deleteSlipRecord(id);
      setSlips((prev) => prev.filter((item) => item.id !== id));
      setSelectedSlip((prev) => (prev?.id === id ? null : prev));
    },
    [],
  );

  const handleClearAll = useCallback(async () => {
    await clearAllSlipRecords();
    setSlips([]);
    setSelectedSlip(null);
  }, []);

  const handleLoadIntoForm = useCallback((slip: SavedSlip) => {
    setFormData({ ...slip.data });
    setErrors({});
    setActiveView('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSaveDefaults = useCallback(
    (header: BusinessHeader) => {
      setDefaultHeader(header);
      saveBusinessHeader(header);
      setFormData((prev) => ({
        ...prev,
        weighbridgeName: header.weighbridgeName,
        addressLine: header.addressLine,
        headerMobile: header.headerMobile,
        operatorMobile: header.operatorMobile,
      }));
    },
    [],
  );

  const recentSlips = slips.slice(0, 3);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F172A] flex flex-col">
      {/* Top Bar Contract: Brand | Nav Links | 1 Primary Action */}
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#E2E6EC]">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveView('create')}
            className="text-base font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            WeighLedger
          </button>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Primary navigation"
          >
            <button
              type="button"
              onClick={() => setActiveView('create')}
              aria-current={activeView === 'create' ? 'page' : undefined}
              className={`h-14 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'create'
                  ? 'border-[#1D4ED8] text-[#0F172A]'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Create Slip
            </button>
            <button
              type="button"
              onClick={() => setActiveView('history')}
              aria-current={activeView === 'history' ? 'page' : undefined}
              className={`h-14 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'history'
                  ? 'border-[#1D4ED8] text-[#0F172A]'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Saved Slips ({slips.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveView('defaults')}
              aria-current={activeView === 'defaults' ? 'page' : undefined}
              className={`h-14 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'defaults'
                  ? 'border-[#1D4ED8] text-[#0F172A]'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Header Defaults
            </button>
          </nav>

          <div className="shrink-0">
            {activeView === 'create' ? (
              <button
                type="button"
                onClick={handleSaveAndGenerate}
                className="h-9 px-4 text-xs font-semibold text-white bg-[#0F172A] rounded-md hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Generate &amp; Save
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveView('create')}
                className="h-9 px-4 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                New Slip
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
        {/* Mobile Navigation Switcher */}
        <div
          className="md:hidden flex items-center gap-1 p-1 bg-[#E8EDF3] rounded-lg overflow-x-auto"
          role="tablist"
          aria-label="Mobile view navigation"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'create'}
            onClick={() => setActiveView('create')}
            className={`flex-1 h-9 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'create'
                ? 'bg-white text-[#0F172A]'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Create Slip
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'history'}
            onClick={() => setActiveView('history')}
            className={`flex-1 h-9 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'history'
                ? 'bg-white text-[#0F172A]'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Saved ({slips.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'defaults'}
            onClick={() => setActiveView('defaults')}
            className={`flex-1 h-9 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'defaults'
                ? 'bg-white text-[#0F172A]'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Defaults
          </button>
        </div>

        {/* Page Heading */}
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A]">
            {activeView === 'create'
              ? 'Weighbridge Slip Editor'
              : activeView === 'history'
                ? 'Saved Slip Archive'
                : 'Default Business Header'}
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            {activeView === 'create'
              ? 'Clean digital continuous-form slips with sprocket holes on both sides.'
              : activeView === 'history'
                ? 'All generated PNG slips remain stored locally in this browser.'
                : 'Configure reusable weighbridge header and mobile contact details.'}
          </p>
        </div>

        {/* Views */}
        {activeView === 'create' && (
          <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-6 items-start">
            <SlipForm
              data={formData}
              errors={errors}
              onChange={handleFieldChange}
              onSubmit={handleSaveAndGenerate}
            />

            <div className="lg:sticky lg:top-20 space-y-5 min-w-0">
              <SlipPreview
                data={formData}
                isValid={isFormValid}
                autoIncrementRst={autoIncrementRst}
                onToggleAutoIncrement={setAutoIncrementRst}
                onSaveAndGenerate={handleSaveAndGenerate}
                onDownloadCurrent={handleDownloadCurrent}
                onPrintCurrent={handlePrintCurrent}
                onResetForm={handleResetForm}
                lastSavedMessage={statusMessage}
              />

              {/* Compact Recent Archive Strip */}
              {recentSlips.length > 0 && (
                <section
                  className="bg-white border border-[#E2E6EC] rounded-lg p-4 space-y-3"
                  aria-label="Recent saved slips"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold text-[#0F172A]">
                      Recent Saved Slips
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveView('history')}
                      className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      View all ({slips.length})
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {recentSlips.map((slip) => (
                      <button
                        key={slip.id}
                        type="button"
                        onClick={() => setSelectedSlip(slip)}
                        className="text-left group cursor-pointer space-y-1.5 min-w-0"
                        aria-label={`Preview saved slip RST ${slip.data.rstNo}`}
                      >
                        <div className="bg-[#F8FAFC] border border-[#E2E6EC] group-hover:border-[#94A3B8] rounded p-1.5 transition-colors">
                          <img
                            src={slip.imageDataUrl}
                            alt={`Thumbnail for RST ${slip.data.rstNo}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-auto block bg-white"
                          />
                        </div>
                        <div className="text-[11px] text-[#475569] truncate font-mono tabular-nums">
                          RST {slip.data.rstNo} · {slip.netWt} kg · {formatDisplayDate(slip.data.grossDate)}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        )}

        {activeView === 'history' && (
          <SlipHistory
            slips={slips}
            loading={loadingSlips}
            onView={setSelectedSlip}
            onDownload={(slip) => triggerPngDownload(slip.imageDataUrl, slip.filename)}
            onLoadIntoForm={handleLoadIntoForm}
            onDelete={handleDeleteSlip}
            onClearAll={handleClearAll}
            onGoCreate={() => setActiveView('create')}
          />
        )}

        {activeView === 'defaults' && (
          <DefaultsPanel header={defaultHeader} onSave={handleSaveDefaults} />
        )}
      </main>

      <SlipModal
        slip={selectedSlip}
        onClose={() => setSelectedSlip(null)}
        onDownload={(slip) => triggerPngDownload(slip.imageDataUrl, slip.filename)}
        onLoadIntoForm={handleLoadIntoForm}
      />
    </div>
  );
}
