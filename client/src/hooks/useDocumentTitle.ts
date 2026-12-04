import { useEffect } from 'react'

export const useDocumentTitle = (title: string) => {
  useEffect(() => {
    const previous = document.title
    document.title = title ? `${title} – Trọ Nhà` : 'Trọ Nhà'
    return () => {
      document.title = previous
    }
  }, [title])
}
