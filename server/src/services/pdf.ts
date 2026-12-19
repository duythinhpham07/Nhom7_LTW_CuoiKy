import path from 'node:path';
import PDFDocument from 'pdfkit';
import type { Writable } from 'node:stream';
import { formatPeriod, formatVND } from '../utils/helpers.js';

const FONT_DIR = path.resolve('assets/fonts');
const COLORS = {
  ink: '#14213D',
  muted: '#5B6577',
  line: '#DDE1E8',
  plate: '#1D3F8F',
  soft: '#F2F4F8',
  paid: '#1E7F52',
  unpaid: '#C0392B',
};

interface Line {
  label: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  amount: number;
  tiers?: { label: string; kwh: number; unitPrice: number; amount: number }[];
}

export interface PrintableInvoice {
  code: string;
  period: string;
  total: number;
  status: string;
  dueDate: Date;
  paidAt?: Date | null;
  paymentMethod?: string | null;
  createdAt?: Date;
  electric: { old: number; new: number; used: number };
  water: { old: number; new: number; used: number };
  lines: Line[];
  room: { code: string } | unknown;
  tenant: { name: string; phone?: string; email?: string } | unknown;
  owner: { name: string; phone?: string } | unknown;
  property: { name: string; address?: string; bankInfo?: string } | unknown;
}

const fmtDate = (value?: Date | null) => (value ? new Date(value).toLocaleDateString('vi-VN') : '—');
const fmtNum = (value: number) => new Intl.NumberFormat('vi-VN').format(value);

export const renderInvoicePdf = (raw: PrintableInvoice, out: Writable) => {
  const room = raw.room as { code: string };
  const tenant = raw.tenant as { name: string; phone?: string; email?: string };
  const owner = raw.owner as { name: string; phone?: string };
  const property = raw.property as { name: string; address?: string; bankInfo?: string };

  const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: `Hóa đơn ${raw.code}`, Author: 'Rentora' } });
  doc.registerFont('regular', path.join(FONT_DIR, 'BeVietnamPro-Regular.ttf'));
  doc.registerFont('medium', path.join(FONT_DIR, 'BeVietnamPro-Medium.ttf'));
  doc.registerFont('semibold', path.join(FONT_DIR, 'BeVietnamPro-SemiBold.ttf'));
  doc.registerFont('bold', path.join(FONT_DIR, 'BeVietnamPro-Bold.ttf'));
  doc.pipe(out);

  const left = 48;
  const right = doc.page.width - 48;
  const width = right - left;

  doc.roundedRect(left, 48, 64, 40, 6).fill(COLORS.plate);
  doc.roundedRect(left + 3, 51, 58, 34, 4).lineWidth(1.2).stroke('#FFFFFF');
  doc.font('bold').fontSize(16).fillColor('#FFFFFF').text(room.code, left, 59, { width: 64, align: 'center' });

  doc.font('bold').fontSize(11);
  const codeW = Math.max(doc.widthOfString(raw.code), 80) + 4;
  const titleW = width - 80 - codeW - 16;
  doc.font('bold').fontSize(18).fillColor(COLORS.ink).text(property.name, left + 80, 48, { width: titleW, height: 22, ellipsis: true });
  doc.font('regular').fontSize(9.5).fillColor(COLORS.muted).text(property.address ?? '', left + 80, 72, { width: titleW, height: 26, ellipsis: true });

  doc.font('semibold').fontSize(9).fillColor(COLORS.muted).text('Mã hóa đơn', right - 170, 50, { width: 170, align: 'right' });
  doc.font('bold').fontSize(11).fillColor(COLORS.ink).text(raw.code, right - 170, 63, { width: 170, align: 'right' });

  doc.moveTo(left, 104).lineTo(right, 104).lineWidth(1).stroke(COLORS.line);

  const paid = raw.status === 'paid';
  const stampText = paid ? 'ĐÃ THANH TOÁN' : 'CHƯA THANH TOÁN';
  doc.font('bold').fontSize(10);
  const stampW = doc.widthOfString(stampText) + 24;

  doc
    .font('bold')
    .fontSize(20)
    .fillColor(COLORS.ink)
    .text(`Hóa đơn tiền phòng tháng ${formatPeriod(raw.period)}`, left, 124, { width: width - stampW - 16 });

  doc.font('bold').fontSize(10);
  doc.roundedRect(right - stampW, 126, stampW, 24, 12).fill(paid ? COLORS.paid : COLORS.unpaid);
  doc.fillColor('#FFFFFF').text(stampText, right - stampW, 133, { width: stampW, align: 'center' });

  const infoTop = 168;
  const col = width / 3;
  const info = [
    ['Người thuê', tenant.name, tenant.phone ?? ''],
    ['Chủ trọ', owner.name, owner.phone ?? ''],
    ['Hạn thanh toán', fmtDate(raw.dueDate), paid ? `Đã thu ngày ${fmtDate(raw.paidAt)}` : `Phát hành ${fmtDate(raw.createdAt)}`],
  ];
  info.forEach(([label, value, sub], i) => {
    const x = left + col * i;
    doc.font('medium').fontSize(8.5).fillColor(COLORS.muted).text(label, x, infoTop);
    doc.font('semibold').fontSize(11.5).fillColor(COLORS.ink).text(value, x, infoTop + 13, { width: col - 12 });
    doc.font('regular').fontSize(9).fillColor(COLORS.muted).text(sub, x, infoTop + 30, { width: col - 12 });
  });

  const meterTop = 228;
  doc.roundedRect(left, meterTop, width, 64, 8).fill(COLORS.soft);
  const meters = [
    ['Điện (kWh)', raw.electric],
    ['Nước (m³)', raw.water],
  ] as const;
  meters.forEach(([label, m], i) => {
    const x = left + 16 + (width / 2) * i;
    doc.font('semibold').fontSize(9).fillColor(COLORS.muted).text(label, x, meterTop + 12);
    doc
      .font('regular')
      .fontSize(10)
      .fillColor(COLORS.ink)
      .text(`Số cũ ${fmtNum(m.old)}   →   Số mới ${fmtNum(m.new)}`, x, meterTop + 28);
    doc.font('bold').fontSize(10).text(`Tiêu thụ: ${fmtNum(m.used)}`, x, meterTop + 44);
  });

  let y = meterTop + 88;
  const cols = [
    { label: 'Khoản thu', x: left, w: 220, align: 'left' as const },
    { label: 'Số lượng', x: left + 220, w: 80, align: 'right' as const },
    { label: 'Đơn giá', x: left + 300, w: 95, align: 'right' as const },
    { label: 'Thành tiền', x: left + 395, w: width - 395, align: 'right' as const },
  ];
  doc.font('semibold').fontSize(9).fillColor(COLORS.muted);
  cols.forEach((c) => doc.text(c.label, c.x, y, { width: c.w, align: c.align }));
  y += 18;
  doc.moveTo(left, y).lineTo(right, y).stroke(COLORS.line);
  y += 10;

  for (const line of raw.lines) {
    doc.font('medium').fontSize(10.5).fillColor(COLORS.ink).text(line.label, cols[0].x, y, { width: cols[0].w });
    doc.font('regular').text(`${fmtNum(line.quantity)} ${line.unit ?? ''}`.trim(), cols[1].x, y, { width: cols[1].w, align: 'right' });
    doc.text(fmtNum(line.unitPrice), cols[2].x, y, { width: cols[2].w, align: 'right' });
    doc.font('semibold').text(fmtNum(line.amount), cols[3].x, y, { width: cols[3].w, align: 'right' });
    y += 20;
    for (const tier of line.tiers ?? []) {
      doc.font('regular').fontSize(8.5).fillColor(COLORS.muted);
      doc.text(tier.label, cols[0].x + 14, y, { width: cols[0].w });
      doc.text(`${fmtNum(tier.kwh)} kWh`, cols[1].x, y, { width: cols[1].w, align: 'right' });
      doc.text(fmtNum(tier.unitPrice), cols[2].x, y, { width: cols[2].w, align: 'right' });
      doc.text(fmtNum(tier.amount), cols[3].x, y, { width: cols[3].w, align: 'right' });
      y += 14;
    }
    doc.moveTo(left, y + 2).lineTo(right, y + 2).lineWidth(0.5).stroke(COLORS.line);
    y += 12;
  }

  y += 6;
  doc.roundedRect(left + width / 2, y, width / 2, 52, 8).fill(COLORS.ink);
  doc.font('medium').fontSize(9.5).fillColor('#C9D3E6').text('Tổng cộng', left + width / 2 + 16, y + 10);
  doc.font('bold').fontSize(20).fillColor('#FFFFFF').text(formatVND(raw.total), left + width / 2 + 16, y + 22, {
    width: width / 2 - 32,
    align: 'right',
  });

  if (property.bankInfo) {
    doc.font('semibold').fontSize(9).fillColor(COLORS.muted).text('Chuyển khoản', left, y + 6);
    doc.font('regular').fontSize(10).fillColor(COLORS.ink).text(property.bankInfo, left, y + 20, { width: width / 2 - 20 });
    doc.font('regular').fontSize(9).fillColor(COLORS.muted).text(`Nội dung: ${raw.code}`, left, doc.y + 2, { width: width / 2 - 20 });
  }

  doc
    .font('regular')
    .fontSize(8.5)
    .fillColor(COLORS.muted)
    .text(
      'Hóa đơn được tạo tự động bởi Rentora. Thắc mắc về chỉ số điện nước vui lòng liên hệ chủ trọ trong vòng 3 ngày.',
      left,
      doc.page.height - 80,
      { width, align: 'center' },
    );

  doc.end();
};
