import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { formatPeriod, formatVND } from '../utils/helpers.js';

const TIMEOUTS = { connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 10000 };
const CONNECTION_ERRORS = new Set(['ETIMEDOUT', 'ECONNECTION', 'ECONNREFUSED', 'ECONNRESET', 'ESOCKET', 'EDNS', 'ENOTFOUND']);
const RETRY_AFTER = 10 * 60 * 1000;

let offlineUntil = 0;
let transporterPromise: Promise<{ transporter: Transporter; isTest: boolean } | null> | null = null;

const getTransporter = () => {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      if (env.smtp.host && env.smtp.user) {
        return {
          transporter: nodemailer.createTransport({
            host: env.smtp.host,
            port: env.smtp.port,
            secure: env.smtp.port === 465,
            auth: { user: env.smtp.user, pass: env.smtp.pass },
            ...TIMEOUTS,
          }),
          isTest: false,
        };
      }
      try {
        const account = await nodemailer.createTestAccount();
        return {
          transporter: nodemailer.createTransport({
            host: account.smtp.host,
            port: account.smtp.port,
            secure: account.smtp.secure,
            auth: { user: account.user, pass: account.pass },
            ...TIMEOUTS,
          }),
          isTest: true,
        };
      } catch {
        transporterPromise = null;
        return null;
      }
    })();
  }
  return transporterPromise;
};

interface ReminderInvoice {
  code: string;
  period: string;
  total: number;
  dueDate: Date;
  tenant: unknown;
  room: unknown;
  property: unknown;
  owner: unknown;
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);

export const sendReminderMail = async (invoice: ReminderInvoice) => {
  const tenant = invoice.tenant as { name: string; email: string };
  const room = invoice.room as { code: string };
  const property = invoice.property as { name: string; bankInfo?: string };
  const owner = invoice.owner as { name: string; phone?: string };
  const due = new Date(invoice.dueDate).toLocaleDateString('vi-VN');
  const overdue = new Date(invoice.dueDate) < new Date();

  const subject = `[${property.name}] Nhắc thanh toán hóa đơn phòng ${room.code} tháng ${formatPeriod(invoice.period)}`;
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#14213D">
    <div style="display:inline-block;background:#1D3F8F;color:#fff;font-weight:700;padding:6px 14px;border-radius:6px;border:2px solid #fff;outline:2px solid #1D3F8F">${escapeHtml(room.code)}</div>
    <h2 style="margin:18px 0 6px">Chào ${escapeHtml(tenant.name)},</h2>
    <p>Hóa đơn tiền phòng tháng <b>${formatPeriod(invoice.period)}</b> của phòng <b>${escapeHtml(room.code)}</b> (${escapeHtml(property.name)}) ${overdue ? `đã quá hạn từ ngày <b>${due}</b>` : `sắp đến hạn vào ngày <b>${due}</b>`}.</p>
    <p style="font-size:22px;font-weight:700;margin:16px 0">${formatVND(invoice.total)}</p>
    ${property.bankInfo ? `<p>Chuyển khoản: ${escapeHtml(property.bankInfo)}<br/>Nội dung: <b>${escapeHtml(invoice.code)}</b></p>` : ''}
    <p>Nếu đã thanh toán, bạn có thể bỏ qua email này. Cần hỗ trợ, liên hệ ${escapeHtml(owner.name)}${owner.phone ? ` – ${escapeHtml(owner.phone)}` : ''}.</p>
    <p style="color:#5B6577;font-size:12px;margin-top:24px">Email gửi từ hệ thống Rentora.</p>
  </div>`;

  const preview = { to: tenant.email, sent: false, previewUrl: undefined, previewHtml: html };
  if (Date.now() < offlineUntil) return preview;

  const mailer = await getTransporter();
  if (!mailer) {
    offlineUntil = Date.now() + RETRY_AFTER;
    return preview;
  }
  try {
    const info = await mailer.transporter.sendMail({ from: env.smtp.from, to: tenant.email, subject, html });
    const previewUrl = mailer.isTest ? nodemailer.getTestMessageUrl(info) || undefined : undefined;
    return { to: tenant.email, sent: true, previewUrl, previewHtml: undefined };
  } catch (error) {
    if (!CONNECTION_ERRORS.has((error as { code?: string }).code ?? '')) throw error;
    console.warn('Không kết nối được máy chủ email, chuyển sang xem trước:', (error as Error).message);
    offlineUntil = Date.now() + RETRY_AFTER;
    return preview;
  }
};
