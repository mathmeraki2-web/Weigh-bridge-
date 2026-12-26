import { useState } from 'react';
import { Check } from 'lucide-react';
import type { BusinessHeader } from '../types/slip';

interface DefaultsPanelProps {
  header: BusinessHeader;
  onSave: (header: BusinessHeader) => void;
}

const inputBase =
  'w-full h-10 px-3 text-sm bg-white border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/25 focus-visible:border-[#1D4ED8]';

export function DefaultsPanel({ header, onSave }: DefaultsPanelProps) {
  const [draft, setDraft] = useState<BusinessHeader>(header);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <section className="max-w-2xl bg-white border border-[#E2E6EC] rounded-lg overflow-hidden" aria-label="Default business header settings">
      <div className="px-6 py-4 border-b border-[#E2E6EC]">
        <h2 className="text-sm font-semibold text-[#0F172A]">Default Weighbridge Header</h2>
        <p className="mt-1 text-xs text-[#64748B]">
          Saved locally in your browser and automatically pre-filled whenever you start or reset a slip.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div>
          <label htmlFor="default-name" className="block text-xs font-medium text-[#334155] mb-1.5">
            Weighbridge Name
          </label>
          <input
            id="default-name"
            type="text"
            value={draft.weighbridgeName}
            onChange={(e) => setDraft((prev) => ({ ...prev, weighbridgeName: e.target.value }))}
            className={`${inputBase} uppercase`}
          />
        </div>

        <div>
          <label htmlFor="default-address" className="block text-xs font-medium text-[#334155] mb-1.5">
            Address Line
          </label>
          <input
            id="default-address"
            type="text"
            value={draft.addressLine}
            onChange={(e) => setDraft((prev) => ({ ...prev, addressLine: e.target.value }))}
            className={`${inputBase} uppercase`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="default-header-mobile" className="block text-xs font-medium text-[#334155] mb-1.5">
              Header Mobile No.
            </label>
            <input
              id="default-header-mobile"
              type="tel"
              value={draft.headerMobile}
              onChange={(e) => setDraft((prev) => ({ ...prev, headerMobile: e.target.value }))}
              className={`${inputBase} font-mono tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="default-operator-mobile" className="block text-xs font-medium text-[#334155] mb-1.5">
              Footer Mobile (MO:-)
            </label>
            <input
              id="default-operator-mobile"
              type="tel"
              value={draft.operatorMobile}
              onChange={(e) => setDraft((prev) => ({ ...prev, operatorMobile: e.target.value }))}
              className={`${inputBase} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div className="pt-2 flex items-center gap-3">
          <button
            type="submit"
            className="inline-flex items-center justify-center h-9 px-4 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Save Defaults
          </button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#166534]" role="status">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Defaults updated
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
