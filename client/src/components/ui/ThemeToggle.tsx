import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { IconButton } from './Button'

export const ThemeToggle = ({ className }: { className?: string }) => {
  const { isDark, toggle } = useTheme()
  return (
    <IconButton label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'} onClick={toggle} className={className}>
      {isDark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </IconButton>
  )
}
