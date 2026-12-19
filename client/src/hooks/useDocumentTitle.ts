import { useEffect } from 'react'

export const useDocumentTitle = (title: string) => {
  useEffect(() => {
    const previous = document.title
    document.title = !title ? 'Rentora' : title.startsWith('Rentora') ? title : `${title} – Rentora`
    return () => {
      document.title = previous
    }
  }, [title])
}
