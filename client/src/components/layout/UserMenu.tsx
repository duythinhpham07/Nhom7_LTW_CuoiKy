import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ChevronDown, LayoutDashboard, LogOut, UserRound } from 'lucide-react'
import { homePathFor, useAuth } from '../../context/AuthContext'
import { useOnClickOutside } from '../../hooks/useOnClickOutside'
import { Avatar } from '../ui/Avatar'
import { cn } from '../ui/cn'

export const UserMenu = ({ compact }: { compact?: boolean }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useOnClickOutside(ref, close, open)

  if (!user) return null
  const home = homePathFor(user.role)

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-sunken"
      >
        <Avatar name={user.name} size="sm" />
        {!compact && <span className="hidden max-w-36 truncate text-sm font-semibold sm:block">{user.name}</span>}
        <ChevronDown className={cn('size-4 text-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 animate-[sheet-in_.15s_ease-out] rounded-card border border-line bg-surface p-1.5 shadow-[0_16px_40px_-12px_rgb(10_20_45/0.35)]"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-bold">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
            <p className="mt-1 text-xs font-semibold text-plate">{user.role === 'owner' ? 'Chủ trọ' : 'Người thuê'}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link role="menuitem" to={home} onClick={close} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-sunken">
            <LayoutDashboard className="size-4 text-muted" />
            {user.role === 'owner' ? 'Trang quản lý' : 'Phòng của tôi'}
          </Link>
          <Link role="menuitem" to={`${home}/tai-khoan`} onClick={close} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-sunken">
            <UserRound className="size-4 text-muted" />
            Tài khoản
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              logout()
              navigate('/', { replace: true })
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-debt hover:bg-debt-soft"
          >
            <LogOut className="size-4" />
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  )
}
