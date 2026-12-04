import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../../context/AuthContext'
import type { Role } from '../../lib/types'
import { PageSpinner } from '../ui/Spinner'

export const ProtectedRoute = ({ role, children }: { role: Role; children: ReactNode }) => {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) return <PageSpinner label="Đang kiểm tra đăng nhập" />
  if (!user) return <Navigate to="/dang-nhap" replace state={{ from: location.pathname + location.search }} />
  if (user.role !== role) return <Navigate to="/khong-co-quyen" replace />
  return <>{children}</>
}

export const GuestOnly = ({ children }: { children: ReactNode }) => {
  const { user, ready } = useAuth()
  if (!ready) return <PageSpinner />
  if (user) return <Navigate to={user.role === 'owner' ? '/quan-ly' : '/toi'} replace />
  return <>{children}</>
}
