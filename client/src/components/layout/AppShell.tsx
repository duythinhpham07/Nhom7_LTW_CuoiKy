import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { Menu, X } from 'lucide-react'
import { Logo } from '../ui/Logo'
import { ThemeToggle } from '../ui/ThemeToggle'
import { IconButton } from '../ui/Button'
import { UserMenu } from './UserMenu'
import { cn } from '../ui/cn'

export interface NavItem {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
  end?: boolean
  badge?: number
}

interface AppShellProps {
  nav: NavItem[]
  home: string
  sidebarFooter?: ReactNode
  roleLabel: string
}

const SideNav = ({ nav, onNavigate }: { nav: NavItem[]; onNavigate?: () => void }) => (
  <nav className="flex flex-col gap-0.5" aria-label="Điều hướng quản lý">
    {nav.map(({ to, label, icon: Icon, end, badge }) => (
      <NavLink
        key={to}
        to={to}
        end={end}
        onClick={onNavigate}
        className={({ isActive }) =>
          cn(
            'group relative flex h-10 items-center gap-3 rounded-[10px] px-3 text-[14px] font-semibold transition-colors',
            isActive ? 'bg-plate-soft text-plate' : 'text-ink-2 hover:bg-sunken hover:text-ink',
          )
        }
      >
        {({ isActive }) => (
          <>
            {isActive && <span className="absolute -left-3 top-2 bottom-2 w-1 rounded-r bg-plate" aria-hidden="true" />}
            <Icon className={cn('size-[18px] shrink-0', isActive ? 'text-plate' : 'text-muted group-hover:text-ink')} />
            <span className="flex-1 truncate">{label}</span>
            {badge ? (
              <span className="min-w-5 rounded-full bg-debt px-1.5 text-center text-[11px] font-bold leading-5 text-white tnum">{badge}</span>
            ) : null}
          </>
        )}
      </NavLink>
    ))}
  </nav>
)

export const AppShell = ({ nav, home, sidebarFooter, roleLabel }: AppShellProps) => {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[256px_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Bỏ qua tới nội dung
      </a>
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface px-3 py-5 lg:flex">
        <div className="px-3 pb-6">
          <Logo to={home} />
          <p className="mt-1.5 pl-[50px] text-xs font-semibold text-muted">{roleLabel}</p>
        </div>
        <div className="scrollbar-thin flex-1 overflow-y-auto px-3">
          <SideNav nav={nav} />
        </div>
        {sidebarFooter && <div className="px-3 pt-4">{sidebarFooter}</div>}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 animate-[fade-in_.2s] bg-night/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] animate-[sheet-in_.2s] flex-col bg-surface px-3 py-4 shadow-2xl">
            <div className="flex items-center justify-between px-3 pb-5">
              <Logo to={home} />
              <IconButton label="Đóng menu" onClick={() => setOpen(false)}>
                <X className="size-5" />
              </IconButton>
            </div>
            <div className="flex-1 overflow-y-auto px-3">
              <SideNav nav={nav} onNavigate={() => setOpen(false)} />
            </div>
            {sidebarFooter && <div className="px-3 pt-4">{sidebarFooter}</div>}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-paper/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <IconButton label="Mở menu" onClick={() => setOpen(true)} className="-ml-2 lg:hidden">
            <Menu className="size-5" />
          </IconButton>
          <div className="lg:hidden">
            <Logo to={home} />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <NavLink to="/" className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:text-ink sm:block">
              Trang tìm phòng
            </NavLink>
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}
