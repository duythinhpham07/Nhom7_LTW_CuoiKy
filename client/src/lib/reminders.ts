import { toast } from 'sonner'
import { api } from './api'

interface ReminderResult {
  message: string
  sent: boolean
  previewUrl?: string
  previewHtml?: string
}

const openPreview = (html: string) => {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  window.open(url, '_blank', 'noopener')
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export const sendReminder = async (path: string) => {
  const { message, sent, previewUrl, previewHtml } = await api.post<ReminderResult>(path)
  if (!sent) {
    toast.warning(message, {
      description: 'Máy chủ không kết nối được dịch vụ email. Bạn vẫn xem trước được nội dung.',
      action: previewHtml ? { label: 'Xem trước', onClick: () => openPreview(previewHtml) } : undefined,
      duration: 12_000,
    })
    return
  }
  toast.success(message, {
    description: previewUrl ? 'Email thử nghiệm, bấm để xem nội dung.' : undefined,
    action: previewUrl ? { label: 'Xem email', onClick: () => window.open(previewUrl, '_blank', 'noopener') } : undefined,
  })
}
