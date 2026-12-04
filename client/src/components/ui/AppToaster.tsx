import { Toaster } from 'sonner'
import { useTheme } from '../../context/ThemeContext'

export const AppToaster = () => {
  const { isDark } = useTheme()
  return (
    <Toaster
      theme={isDark ? 'dark' : 'light'}
      position="top-center"
      richColors
      closeButton
      duration={4000}
      toastOptions={{ style: { fontFamily: 'var(--font-sans)', fontSize: '14px' } }}
    />
  )
}
