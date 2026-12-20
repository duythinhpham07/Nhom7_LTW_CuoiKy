import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildInvoiceLines, calcTieredElectric, dueDateFor, tiersFor } from '../src/services/billing.js';
import { escapeRegex, getPaging } from '../src/utils/helpers.js';

const base = {
  period: '2026-10',
  rent: 3_000_000,
  electricOld: 1000,
  electricNew: 1120,
  waterOld: 200,
  waterNew: 205,
  electricMode: 'flat' as const,
  electricPrice: 3500,
  waterPrice: 25_000,
  serviceFee: 150_000,
  occupants: 2,
};

test('hóa đơn giá cố định đúng công thức của đề', () => {
  const bill = buildInvoiceLines(base);
  assert.equal(bill.total, 3_000_000 + 120 * 3500 + 5 * 25_000 + 150_000);
  assert.equal(bill.electric.used, 120);
  assert.equal(bill.water.used, 5);
  assert.deepEqual(
    bill.lines.map((l) => l.kind),
    ['rent', 'electric', 'water', 'service'],
  );
});

test('tổng hóa đơn bằng tổng các khoản', () => {
  const bill = buildInvoiceLines({ ...base, electricMode: 'tiered' });
  assert.equal(
    bill.total,
    bill.lines.reduce((s, l) => s + l.amount, 0),
  );
});

test('không có phí dịch vụ thì không sinh dòng dịch vụ', () => {
  const bill = buildInvoiceLines({ ...base, serviceFee: 0 });
  assert.equal(
    bill.lines.some((l) => l.kind === 'service'),
    false,
  );
});

test('chỉ số mới bằng chỉ số cũ thì tiêu thụ bằng 0', () => {
  const bill = buildInvoiceLines({ ...base, electricNew: 1000, waterNew: 200 });
  assert.equal(bill.total, 3_000_000 + 150_000);
});

test('từ chối chỉ số mới nhỏ hơn chỉ số cũ', () => {
  assert.throws(() => buildInvoiceLines({ ...base, electricNew: 999 }));
  assert.throws(() => buildInvoiceLines({ ...base, waterNew: 199 }));
});

test('điện bậc thang: 50 kWh chỉ nằm ở bậc 1', () => {
  const { amount, tiers } = calcTieredElectric(50, '2026-10');
  assert.equal(tiers.length, 1);
  assert.equal(amount, 50 * 1984);
});

test('điện bậc thang: 120 kWh chia 3 bậc 50 + 50 + 20', () => {
  const { amount, tiers } = calcTieredElectric(120, '2026-10');
  assert.deepEqual(
    tiers.map((t) => t.kwh),
    [50, 50, 20],
  );
  assert.equal(amount, 50 * 1984 + 50 * 2050 + 20 * 2380);
});

test('điện bậc thang: 450 kWh dùng đủ 6 bậc', () => {
  const { tiers } = calcTieredElectric(450, '2026-10');
  assert.equal(tiers.length, 6);
  assert.equal(tiers.at(-1)?.kwh, 50);
});

test('điện bậc thang: phòng 5 người được nhân đôi định mức mỗi bậc', () => {
  const { tiers, factor } = calcTieredElectric(120, '2026-10', 5);
  assert.equal(factor, 2);
  assert.deepEqual(
    tiers.map((t) => t.kwh),
    [100, 20],
  );
});

test('hạn đóng tiền là ngày paymentDay của tháng sau kỳ', () => {
  const due = dueDateFor('2026-11', 5);
  assert.equal(due.getFullYear(), 2026);
  assert.equal(due.getMonth(), 11);
  assert.equal(due.getDate(), 5);
});

test('hạn đóng tiền của kỳ tháng 12 sang năm sau', () => {
  const due = dueDateFor('2026-12', 10);
  assert.equal(due.getFullYear(), 2027);
  assert.equal(due.getMonth(), 0);
});

test('phát hành muộn: hạn đóng lùi thành 5 ngày sau ngày phát hành', () => {
  const due = dueDateFor('2026-11', 5, new Date(2026, 11, 11, 9, 30));
  assert.deepEqual([due.getFullYear(), due.getMonth(), due.getDate()], [2026, 11, 16]);
  assert.deepEqual([due.getHours(), due.getMinutes()], [23, 59]);
});

test('phát hành sớm: giữ nguyên ngày đóng tiền của dãy trọ', () => {
  const due = dueDateFor('2026-11', 10, new Date(2026, 11, 1, 9, 30));
  assert.deepEqual([due.getMonth(), due.getDate()], [11, 10]);
});

test('phân trang chặn limit và page bất thường', () => {
  assert.deepEqual(getPaging({ page: '-3', limit: '9999' }, 10, 50), { page: 1, limit: 50, skip: 0 });
  assert.deepEqual(getPaging({ page: 'abc', limit: '0' }, 10, 50), { page: 1, limit: 10, skip: 0 });
  assert.deepEqual(getPaging({ page: '3', limit: '20' }, 10, 50), { page: 3, limit: 20, skip: 40 });
});

test('escapeRegex vô hiệu hóa ký tự đặc biệt', () => {
  const pattern = new RegExp(escapeRegex('P.101 (a+b)'));
  assert.equal(pattern.test('P.101 (a+b)'), true);
  assert.equal(pattern.test('PX101 (aab)'), false);
});

test('ví dụ trong đề: 3.000.000 + 65 kWh x 3.500 + 5 m3 x 25.000 + 150.000 = 3.502.500', () => {
  const bill = buildInvoiceLines({
    ...base,
    electricOld: 120,
    electricNew: 185,
    waterOld: 20,
    waterNew: 25,
  });
  const amountOf = (kind: string) => bill.lines.find((l) => l.kind === kind)?.amount;
  assert.equal(amountOf('electric'), 227_500);
  assert.equal(amountOf('water'), 125_000);
  assert.equal(bill.total, 3_502_500);
});

test('điện bậc thang: biểu 6 bậc tại ranh giới từng bậc', () => {
  const cumulative = [
    [50, 50 * 1984],
    [51, 50 * 1984 + 2050],
    [100, 50 * 1984 + 50 * 2050],
    [101, 50 * 1984 + 50 * 2050 + 2380],
    [200, 50 * 1984 + 50 * 2050 + 100 * 2380],
    [300, 50 * 1984 + 50 * 2050 + 100 * 2380 + 100 * 2998],
    [400, 50 * 1984 + 50 * 2050 + 100 * 2380 + 100 * 2998 + 100 * 3350],
    [401, 50 * 1984 + 50 * 2050 + 100 * 2380 + 100 * 2998 + 100 * 3350 + 3460],
  ];
  for (const [kwh, expected] of cumulative) {
    assert.equal(calcTieredElectric(kwh, '2026-10').amount, expected, `${kwh} kWh`);
  }
  assert.equal(calcTieredElectric(0, '2026-10').amount, 0);
});

test('mọi khoản tiền là số nguyên đồng', () => {
  const bill = buildInvoiceLines({ ...base, electricMode: 'tiered', electricNew: 1333 });
  assert.equal(
    bill.lines.every((l) => Number.isInteger(l.amount)),
    true,
  );
});

test('điện bậc thang: biểu 5 bậc tại ranh giới từng bậc', () => {
  const cumulative = [
    [100, 190_100],
    [101, 192_389],
    [200, 419_000],
    [201, 421_894],
    [400, 997_800],
    [401, 1_001_256],
    [700, 2_034_600],
    [701, 2_038_444],
  ];
  for (const [kwh, expected] of cumulative) {
    assert.equal(calcTieredElectric(kwh, '2026-11').amount, expected, `${kwh} kWh`);
  }
});

test('biểu giá điện đổi theo kỳ: tháng 10/2026 sáu bậc, từ tháng 11/2026 năm bậc', () => {
  assert.equal(tiersFor('2026-10').length, 6);
  assert.equal(tiersFor('2026-11').length, 5);
  assert.equal(tiersFor('2027-01').length, 5);
  const october = buildInvoiceLines({ ...base, electricMode: 'tiered', electricNew: 1130 });
  const november = buildInvoiceLines({ ...base, electricMode: 'tiered', electricNew: 1130, period: '2026-11' });
  assert.equal(october.lines[1].amount, 273_100);
  assert.equal(november.lines[1].amount, 258_770);
});
