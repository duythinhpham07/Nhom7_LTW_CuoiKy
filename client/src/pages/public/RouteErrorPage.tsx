import { isRouteErrorResponse, useRouteError } from 'react-router'
import { RoomPlate } from '../../components/ui/RoomPlate'

export const RouteErrorPage = () => {
  const error = useRouteError()
  const status = isRouteErrorResponse(error) ? error.status : 500
  return (
    <section className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <RoomPlate code={String(status)} size="xl" muted />
      <h1 className="mt-8 text-3xl font-bold">{status === 404 ? 'Không tìm thấy trang' : 'Trang gặp lỗi khi hiển thị'}</h1>
      <p className="mt-3 max-w-md text-muted">Tải lại trang thường sẽ khắc phục được. Nếu vẫn lỗi, quay về trang chủ.</p>
      <div className="mt-8 flex gap-3">
        <button type="button" onClick={() => window.location.reload()} className="h-10 rounded-field bg-plate px-4 text-sm font-semibold text-plate-ink">
          Tải lại
        </button>
        <a href="/" className="flex h-10 items-center rounded-field border border-line-strong px-4 text-sm font-semibold">
          Về trang chủ
        </a>
      </div>
    </section>
  )
}
