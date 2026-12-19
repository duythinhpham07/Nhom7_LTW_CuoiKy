import { toast } from 'sonner'
import { api } from './api'

export const sendReminder = async (path: string) => {
  const result = await api.post<{ message: string; previewUrl?: string }>(path)
  toast.success(result.message, {
    description: result.previewUrl ? 'Email thử nghiệm, bấm để xem nội dung.' : undefined,
    action: result.previewUrl ? { label: 'Xem email', onClick: () => window.open(result.previewUrl, '_blank', 'noopener') } : undefined,
  })
}
