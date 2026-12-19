import { NavLink, Outlet, ScrollRestoration } from 'react-router'
import { useAuth } from '../../context/AuthContext'
import { ButtonLink } from '../ui/Button'
import { Logo } from '../ui/Logo'
import { ThemeToggle } from '../ui/ThemeToggle'
import { UserMenu } from './UserMenu'
import { cn } from '../ui/cn'

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn('rounded-lg px-3 py-2 text-sm font-semibold transition-colors', isActive ? 'text-plate' : 'text-ink-2 hover:text-ink')

export const PublicLayout = () => {
  const { user } = useAuth()
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Bỏ qua tới nội dung
      </a>
      <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Logo />
          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Điều hướng chính">
            <NavLink to="/" end className={navClass}>
              Tìm phòng
            </NavLink>
            <NavLink to="/chu-tro" className={navClass}>
              Dành cho chủ trọ
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <ThemeToggle />
            {user ? (
              <UserMenu />
            ) : (
              <>
                <ButtonLink to="/dang-nhap" variant="ghost" size="sm" className="h-9">
                  Đăng nhập
                </ButtonLink>
                <ButtonLink to="/dang-ky" size="sm" className="hidden h-9 sm:inline-flex">
                  Đăng ký
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-3 text-sm text-muted">
              Phòng trọ, chung cư mini, căn hộ dịch vụ trong 12 quận nội thành Hà Nội. Giá phòng, giá điện nước, phí dịch vụ ghi sẵn, đến xem không bị bất ngờ.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm">
            <p className="font-semibold">Người thuê</p>
            <p className="font-semibold">Chủ trọ</p>
            <NavLink to="/" className="text-muted hover:text-ink">Tìm phòng trống</NavLink>
            <NavLink to="/dang-ky" className="text-muted hover:text-ink">Đăng ký quản lý</NavLink>
            <NavLink to="/dang-nhap" className="text-muted hover:text-ink">Xem hóa đơn</NavLink>
            <NavLink to="/chu-tro" className="text-muted hover:text-ink">Tính năng</NavLink>
          </div>
        </div>
        <div className="border-t border-line py-4 text-center text-xs text-muted">
          Bài tập lớn Lập trình Web – PTIT 2026. Ảnh phòng minh họa từ Pexels.
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  )
}
