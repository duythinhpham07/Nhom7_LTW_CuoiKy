export const EVN_TARIFFS = [
  {
    from: '2025-05',
    tiers: [
      { label: 'Bậc 1 (0–50 kWh)', limit: 50, unitPrice: 1984 },
      { label: 'Bậc 2 (51–100 kWh)', limit: 50, unitPrice: 2050 },
      { label: 'Bậc 3 (101–200 kWh)', limit: 100, unitPrice: 2380 },
      { label: 'Bậc 4 (201–300 kWh)', limit: 100, unitPrice: 2998 },
      { label: 'Bậc 5 (301–400 kWh)', limit: 100, unitPrice: 3350 },
      { label: 'Bậc 6 (từ 401 kWh)', limit: Number.POSITIVE_INFINITY, unitPrice: 3460 },
    ],
  },
  {
    from: '2026-11',
    tiers: [
      { label: 'Bậc 1 (0–100 kWh)', limit: 100, unitPrice: 1901 },
      { label: 'Bậc 2 (101–200 kWh)', limit: 100, unitPrice: 2289 },
      { label: 'Bậc 3 (201–400 kWh)', limit: 200, unitPrice: 2894 },
      { label: 'Bậc 4 (401–700 kWh)', limit: 300, unitPrice: 3456 },
      { label: 'Bậc 5 (từ 701 kWh)', limit: Number.POSITIVE_INFINITY, unitPrice: 3844 },
    ],
  },
];

export const tiersFor = (period: string) =>
  (EVN_TARIFFS.filter((tariff) => period >= tariff.from).at(-1) ?? EVN_TARIFFS[0]).tiers;

export interface TierLine {
  label: string;
  kwh: number;
  unitPrice: number;
  amount: number;
}

export const calcTieredElectric = (kwh: number, period: string, occupants = 1) => {
  const factor = Math.max(1, Math.ceil(occupants / 4));
  let remaining = kwh;
  const tiers: TierLine[] = [];
  for (const tier of tiersFor(period)) {
    if (remaining <= 0) break;
    const quota = tier.limit * factor;
    const used = Math.min(remaining, quota);
    tiers.push({ label: tier.label, kwh: used, unitPrice: tier.unitPrice, amount: used * tier.unitPrice });
    remaining -= used;
  }
  const amount = tiers.reduce((sum, line) => sum + line.amount, 0);
  return { amount: Math.round(amount), tiers, factor };
};

export interface BillingInput {
  period: string;
  rent: number;
  electricOld: number;
  electricNew: number;
  waterOld: number;
  waterNew: number;
  electricMode: 'flat' | 'tiered';
  electricPrice: number;
  waterPrice: number;
  serviceFee: number;
  occupants: number;
}

export interface InvoiceLine {
  kind: 'rent' | 'electric' | 'water' | 'service';
  label: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  amount: number;
  tiers?: TierLine[];
}

export const buildInvoiceLines = (input: BillingInput) => {
  const electricUsed = input.electricNew - input.electricOld;
  const waterUsed = input.waterNew - input.waterOld;
  if (electricUsed < 0 || waterUsed < 0) {
    throw new Error('Chỉ số mới nhỏ hơn chỉ số cũ');
  }

  const electricLine: InvoiceLine =
    input.electricMode === 'tiered'
      ? (() => {
          const { amount, tiers } = calcTieredElectric(electricUsed, input.period, input.occupants);
          return {
            kind: 'electric',
            label: 'Tiền điện (giá bậc thang EVN)',
            quantity: electricUsed,
            unit: 'kWh',
            unitPrice: electricUsed > 0 ? Math.round(amount / electricUsed) : 0,
            amount,
            tiers,
          };
        })()
      : {
          kind: 'electric',
          label: 'Tiền điện',
          quantity: electricUsed,
          unit: 'kWh',
          unitPrice: input.electricPrice,
          amount: electricUsed * input.electricPrice,
        };

  const lines: InvoiceLine[] = [
    { kind: 'rent', label: 'Tiền phòng', quantity: 1, unit: 'tháng', unitPrice: input.rent, amount: input.rent },
    electricLine,
    {
      kind: 'water',
      label: 'Tiền nước',
      quantity: waterUsed,
      unit: 'm³',
      unitPrice: input.waterPrice,
      amount: waterUsed * input.waterPrice,
    },
  ];

  if (input.serviceFee > 0) {
    lines.push({
      kind: 'service',
      label: 'Phí dịch vụ (rác, wifi, vệ sinh)',
      quantity: 1,
      unit: 'tháng',
      unitPrice: input.serviceFee,
      amount: input.serviceFee,
    });
  }

  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  return {
    lines,
    total,
    electric: { old: input.electricOld, new: input.electricNew, used: electricUsed },
    water: { old: input.waterOld, new: input.waterNew, used: waterUsed },
  };
};

const MIN_DAYS_TO_PAY = 5;

export const dueDateFor = (period: string, paymentDay: number, issuedAt?: Date) => {
  const [year, month] = period.split('-').map(Number);
  const regular = new Date(year, month, paymentDay, 23, 59, 59);
  if (!issuedAt) return regular;
  const earliest = new Date(issuedAt.getFullYear(), issuedAt.getMonth(), issuedAt.getDate() + MIN_DAYS_TO_PAY, 23, 59, 59);
  return earliest > regular ? earliest : regular;
};
