import type { Invoice } from '../../lib/types'
import { Badge } from '../ui/Badge'

export const isOverdue = (invoice: Pick<Invoice, 'status' | 'dueDate'>) =>
  invoice.status === 'unpaid' && new Date(invoice.dueDate) < new Date()

export const InvoiceStatusBadge = ({ invoice, payer }: { invoice: Pick<Invoice, 'status' | 'dueDate'>; payer?: boolean }) => {
  if (invoice.status === 'paid') return <Badge tone="ok">{payer ? 'Đã đóng' : 'Đã thu'}</Badge>
  if (isOverdue(invoice)) return <Badge tone="debt">Quá hạn</Badge>
  return <Badge tone="wait">{payer ? 'Chưa đóng' : 'Chưa thu'}</Badge>
}
