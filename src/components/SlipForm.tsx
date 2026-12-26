import type { SlipFormData, ValidationErrors } from '../types/slip';
import { calculateNetWeight, numberToDigitWords } from '../utils/slipMath';

interface SlipFormProps {
  data: SlipFormData;
  errors: ValidationErrors;
  onChange: <K extends keyof SlipFormData>(field: K, value: SlipFormData[K]) => void;
  onSubmit: () => void;
}

const inputBase =
  'w-full h-10 px-3 text-sm bg-white border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#94A3B8] placeholder:normal-case transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/25 focus-visible:border-[#1D4ED8]';
const inputMono = `${inputBase} font-mono tabular-nums`;
const inputError = 'border-[#DC2626] focus-visible:border-[#DC2626] focus-visible:ring-[#DC2626]/20';
const labelClass = 'block text-xs font-medium text-[#334155] mb-1.5';

export function SlipForm({ data, errors, onChange, onSubmit }: SlipFormProps) {
  const netWt = calculateNetWeight(data.grossWt, data.tareWt);
  const netWords = netWt !== null ? `${numberToDigitWords(netWt)} kg` : '';

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      noValidate
      className="bg-white border border-[#E2E6EC] rounded-lg divide-y divide-[#E2E6EC]"
      aria-label="Weighbridge slip details form"
    >
      {/* Section 1: Header Details */}
      <fieldset className="p-5 space-y-4">
        <legend className="sr-only">Header Details</legend>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">Weighbridge Header</h2>
          <span className="text-xs text-[#64748B]">Printed centered at top</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label htmlFor="field-weighbridgeName" className={labelClass}>
              Weighbridge Name <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="field-weighbridgeName"
              type="text"
              value={data.weighbridgeName}
              onChange={(e) => onChange('weighbridgeName', e.target.value)}
              placeholder="e.g. YOUR WEIGHBRIDGE NAME"
              className={`${inputBase} uppercase ${errors.weighbridgeName ? inputError : ''}`}
              aria-invalid={Boolean(errors.weighbridgeName)}
            />
            {errors.weighbridgeName && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.weighbridgeName}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="field-addressLine" className={labelClass}>
              Address Line
            </label>
            <input
              id="field-addressLine"
              type="text"
              value={data.addressLine}
              onChange={(e) => onChange('addressLine', e.target.value)}
              placeholder="e.g. MAIN ROAD, INDUSTRIAL AREA"
              className={`${inputBase} uppercase`}
            />
          </div>

          <div>
            <label htmlFor="field-headerMobile" className={labelClass}>
              Header Mobile No.
            </label>
            <input
              id="field-headerMobile"
              type="tel"
              value={data.headerMobile}
              onChange={(e) => onChange('headerMobile', e.target.value)}
              placeholder="e.g. 9800000000"
              className={inputMono}
            />
          </div>

          <div>
            <label htmlFor="field-operatorMobile" className={labelClass}>
              Footer Mobile (MO:-)
            </label>
            <input
              id="field-operatorMobile"
              type="tel"
              value={data.operatorMobile}
              onChange={(e) => onChange('operatorMobile', e.target.value)}
              placeholder="e.g. 9800000001"
              className={inputMono}
            />
          </div>
        </div>
      </fieldset>

      {/* Section 2: Slip & Vehicle Info */}
      <fieldset className="p-5 space-y-4">
        <legend className="sr-only">Slip and Vehicle Metadata</legend>
        <h2 className="text-sm font-semibold text-[#0F172A]">Slip & Vehicle</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="field-rstNo" className={labelClass}>
              RST No. <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="field-rstNo"
              type="text"
              value={data.rstNo}
              onChange={(e) => onChange('rstNo', e.target.value)}
              placeholder="e.g. 1001"
              className={`${inputMono} uppercase ${errors.rstNo ? inputError : ''}`}
              aria-invalid={Boolean(errors.rstNo)}
            />
            {errors.rstNo && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.rstNo}</p>
            )}
          </div>

          <div>
            <label htmlFor="field-vehicleNo" className={labelClass}>
              Vehicle No. <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="field-vehicleNo"
              type="text"
              value={data.vehicleNo}
              onChange={(e) => onChange('vehicleNo', e.target.value)}
              placeholder="e.g. XX00AB1234"
              className={`${inputMono} uppercase ${errors.vehicleNo ? inputError : ''}`}
              aria-invalid={Boolean(errors.vehicleNo)}
            />
            {errors.vehicleNo && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.vehicleNo}</p>
            )}
          </div>

          <div>
            <label htmlFor="field-customer" className={labelClass}>
              Customer
            </label>
            <input
              id="field-customer"
              type="text"
              value={data.customer}
              onChange={(e) => onChange('customer', e.target.value)}
              placeholder="Optional"
              className={`${inputBase} uppercase`}
            />
          </div>

          <div>
            <label htmlFor="field-material" className={labelClass}>
              Material
            </label>
            <input
              id="field-material"
              type="text"
              value={data.material}
              onChange={(e) => onChange('material', e.target.value)}
              placeholder="e.g. DHAN"
              className={`${inputBase} uppercase`}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="field-vehicleType" className={labelClass}>
              Vehicle Type
            </label>
            <input
              id="field-vehicleType"
              type="text"
              value={data.vehicleType}
              onChange={(e) => onChange('vehicleType', e.target.value)}
              placeholder="e.g. TRUCK 22"
              className={`${inputBase} uppercase`}
            />
          </div>
        </div>
      </fieldset>

      {/* Section 3: Weight Readings */}
      <fieldset className="p-5 space-y-4">
        <legend className="sr-only">Weight Readings</legend>
        <h2 className="text-sm font-semibold text-[#0F172A]">Weight Readings (kg)</h2>

        {/* Gross Block */}
        <div className="space-y-3">
          <div>
            <label htmlFor="field-grossWt" className={labelClass}>
              Gross Weight <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="field-grossWt"
              type="text"
              inputMode="numeric"
              value={data.grossWt}
              onChange={(e) => onChange('grossWt', e.target.value)}
              placeholder="24500"
              className={`${inputMono} ${errors.grossWt || errors.weights ? inputError : ''}`}
              aria-invalid={Boolean(errors.grossWt || errors.weights)}
            />
            {errors.grossWt && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.grossWt}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="field-grossDate" className={labelClass}>
                Gross Date <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="field-grossDate"
                type="date"
                value={data.grossDate}
                onChange={(e) => onChange('grossDate', e.target.value)}
                className={`${inputBase} tabular-nums ${errors.grossDate ? inputError : ''}`}
              />
            </div>

            <div>
              <label htmlFor="field-grossTime" className={labelClass}>
                Gross Time
              </label>
              <input
                id="field-grossTime"
                type="time"
                value={data.grossTime}
                onChange={(e) => onChange('grossTime', e.target.value)}
                className={`${inputBase} tabular-nums`}
              />
            </div>
          </div>
        </div>

        {/* Tare Block */}
        <div className="pt-3 border-t border-[#F1F5F9] space-y-3">
          <div>
            <label htmlFor="field-tareWt" className={labelClass}>
              Tare Weight <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="field-tareWt"
              type="text"
              inputMode="numeric"
              value={data.tareWt}
              onChange={(e) => onChange('tareWt', e.target.value)}
              placeholder="8200"
              className={`${inputMono} ${errors.tareWt || errors.weights ? inputError : ''}`}
              aria-invalid={Boolean(errors.tareWt || errors.weights)}
            />
            {errors.tareWt && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.tareWt}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="field-tareDate" className={labelClass}>
                Tare Date <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="field-tareDate"
                type="date"
                value={data.tareDate}
                onChange={(e) => onChange('tareDate', e.target.value)}
                className={`${inputBase} tabular-nums ${errors.tareDate ? inputError : ''}`}
              />
            </div>

            <div>
              <label htmlFor="field-tareTime" className={labelClass}>
                Tare Time
              </label>
              <input
                id="field-tareTime"
                type="time"
                value={data.tareTime}
                onChange={(e) => onChange('tareTime', e.target.value)}
                className={`${inputBase} tabular-nums`}
              />
            </div>
          </div>
        </div>

        {errors.weights && (
          <p className="text-xs font-medium text-[#DC2626]" role="alert">
            {errors.weights}
          </p>
        )}

        {/* Calculated Net Weight Readout */}
        <div className="pt-3 border-t border-[#E2E6EC] flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
          <div className="flex items-baseline gap-2.5">
            <span className="text-xs font-medium text-[#475569]">Calculated Net Wt</span>
            <span
              className="font-mono tabular-nums text-lg font-bold text-[#0F172A]"
              data-testid="computed-net-wt"
            >
              {netWt !== null ? `${netWt} kg` : '—'}
            </span>
          </div>
          <span
            className="font-mono text-xs text-[#475569] truncate"
            data-testid="computed-net-words"
          >
            {netWords || 'Awaiting valid weights'}
          </span>
        </div>
      </fieldset>

      {/* Section 4: Charges */}
      <fieldset className="p-5 space-y-3">
        <legend className="sr-only">Charges</legend>
        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="field-chargesLabel" className={labelClass}>
              Charges Count
            </label>
            <input
              id="field-chargesLabel"
              type="text"
              value={data.chargesLabel}
              onChange={(e) => onChange('chargesLabel', e.target.value)}
              placeholder="1"
              className={inputMono}
            />
          </div>

          <div>
            <label htmlFor="field-chargesAmount" className={labelClass}>
              Amount (Rs.)
            </label>
            <input
              id="field-chargesAmount"
              type="text"
              inputMode="decimal"
              value={data.chargesAmount}
              onChange={(e) => onChange('chargesAmount', e.target.value)}
              placeholder="350"
              className={`${inputMono} ${errors.chargesAmount ? inputError : ''}`}
              aria-invalid={Boolean(errors.chargesAmount)}
            />
            {errors.chargesAmount && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.chargesAmount}</p>
            )}
          </div>
        </div>
      </fieldset>

      {/* Hidden submit button for Enter key support */}
      <button type="submit" className="sr-only">
        Generate and save slip
      </button>
    </form>
  );
}
