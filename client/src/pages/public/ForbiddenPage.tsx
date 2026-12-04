import { homePathFor, useAuth } from '../../context/AuthContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { ButtonLink } from '../../components/ui/Button'
import { RoomPlate } from '../../components/ui/RoomPlate'

export const ForbiddenPage = () => {
  const { user } = useAuth()
  useDocumentTitle('Không có quyền truy cập')
  return (
    <section className="mx-auto max-w-2xl px-4 py-24">
      <div className="flex flex-col items-center text-center">
        <RoomPlate code="403" size="xl" muted />
        <h1 className="mt-8 text-3xl font-bold sm:text-4xl">Khu vực này không dành cho bạn</h1>
        <p className="mt-3 max-w-md text-muted">
          Tài khoản {user ? <b className="text-ink">{user.name}</b> : 'hiện tại'} là{' '}
          {user?.role === 'owner' ? 'chủ trọ' : 'người thuê'}, không mở được trang này.
        </p>
        <ButtonLink to={homePathFor(user?.role)} className="mt-8">
          Về trang của tôi
        </ButtonLink>
      </div>
    </section>
  )
}
