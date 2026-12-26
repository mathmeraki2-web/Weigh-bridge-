import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSlipFilename,
  calculateNetWeight,
  createInitialFormData,
  filterSlips,
  formatDisplayDate,
  formatDisplayTime,
  incrementRstNumber,
  numberToDigitWords,
  parseWeight,
  validateSlipForm,
} from './slipMath';
import type { SavedSlip } from '../types/slip';

test('parseWeight handles integers, commas, and rejects invalid inputs', () => {
  assert.equal(parseWeight('24500'), 24500);
  assert.equal(parseWeight(' 15,540 '), 15540);
  assert.equal(parseWeight('0'), 0);
  assert.equal(parseWeight(''), null);
  assert.equal(parseWeight('-10'), null);
  assert.equal(parseWeight('abc'), null);
});

test('calculateNetWeight computes gross minus tare and guards negative net', () => {
  assert.equal(calculateNetWeight('24500', '8200'), 16300);
  assert.equal(calculateNetWeight('10000', '10000'), 0);
  assert.equal(calculateNetWeight('5000', '8000'), null);
  assert.equal(calculateNetWeight('', '8000'), null);
});

test('numberToDigitWords converts digits individually in dot-matrix format', () => {
  assert.equal(numberToDigitWords(16300), 'ONE SIX THREE ZERO ZERO');
  assert.equal(numberToDigitWords(0), 'ZERO');
  assert.equal(numberToDigitWords(907), 'NINE ZERO SEVEN');
  assert.equal(numberToDigitWords(-5), '');
});

test('formatDisplayDate and formatDisplayTime format slip strings properly', () => {
  assert.equal(formatDisplayDate('2026-12-26'), '26/12/2026');
  assert.equal(formatDisplayDate('21/12/2026'), '21/12/2026');
  assert.equal(formatDisplayDate(''), '--/--/----');
  assert.equal(formatDisplayTime('09:13'), '09:13');
  assert.equal(formatDisplayTime('19:40:22'), '19:40');
  assert.equal(formatDisplayTime(''), '--:--');
});

test('validateSlipForm flags missing required fields and gross < tare', () => {
  const valid = createInitialFormData();
  assert.deepEqual(validateSlipForm(valid), {});

  const invalid = {
    ...valid,
    weighbridgeName: ' ',
    rstNo: '',
    vehicleNo: '',
    grossWt: '5000',
    tareWt: '9000',
    chargesAmount: '-20',
  };
  const errors = validateSlipForm(invalid);
  assert.ok(errors.weighbridgeName);
  assert.ok(errors.rstNo);
  assert.ok(errors.vehicleNo);
  assert.ok(errors.weights);
  assert.ok(errors.chargesAmount);
});

test('incrementRstNumber preserves prefix and zero padding', () => {
  assert.equal(incrementRstNumber('1001'), '1002');
  assert.equal(incrementRstNumber('0009'), '0010');
  assert.equal(incrementRstNumber('RST-042'), 'RST-043');
  assert.equal(incrementRstNumber(''), '1001');
});

test('buildSlipFilename creates safe png filename', () => {
  const data = createInitialFormData(undefined, '1042');
  data.vehicleNo = 'MH 12 AB 9090';
  assert.equal(buildSlipFilename(data), 'weigh-slip-1042-mh-12-ab-9090.png');
});

test('filterSlips matches RST, vehicle, material, and date', () => {
  const base = createInitialFormData(undefined, '1001');
  const slips: SavedSlip[] = [
    {
      id: '1',
      createdAt: '2026-12-26T10:00:00.000Z',
      data: { ...base, rstNo: '1001', vehicleNo: 'MH12AB1234', material: 'DHAN' },
      netWt: 16300,
      netWtWords: 'ONE SIX THREE ZERO ZERO',
      imageDataUrl: 'data:image/png;base64,',
      filename: 'a.png',
    },
    {
      id: '2',
      createdAt: '2026-12-26T11:00:00.000Z',
      data: { ...base, rstNo: '1002', vehicleNo: 'GJ05CD5678', material: 'WHEAT', customer: 'KUMAR TRADERS' },
      netWt: 12000,
      netWtWords: 'ONE TWO ZERO ZERO ZERO',
      imageDataUrl: 'data:image/png;base64,',
      filename: 'b.png',
    },
  ];
  assert.equal(filterSlips(slips, '').length, 2);
  assert.equal(filterSlips(slips, '1002').length, 1);
  assert.equal(filterSlips(slips, 'kumar').length, 1);
  assert.equal(filterSlips(slips, 'dhan')[0].id, '1');
  assert.equal(filterSlips(slips, 'missing').length, 0);
});
