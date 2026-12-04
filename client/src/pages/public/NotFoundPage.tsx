import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { ButtonLink } from '../../components/ui/Button'
import { RoomPlate } from '../../components/ui/RoomPlate'

export const NotFoundPage = ({ inApp }: { inApp?: boolean }) => {
  useDocumentTitle('Không tìm thấy trang')
  return (
    <section className={inApp ? 'py-16' : 'mx-auto max-w-2xl px-4 py-24'}>
      <div className="flex flex-col items-center text-center">
        <RoomPlate code="404" size="xl" />
        <h1 className="mt-8 text-3xl font-bold sm:text-4xl">Không có phòng số này</h1>
        <p className="mt-3 max-w-md text-muted">
          Địa chỉ bạn mở không tồn tại hoặc đã bị gỡ. Kiểm tra lại đường dẫn, hoặc quay về trang chính để tìm tiếp.
        </p>
        <div className="mt-8 flex gap-2">
          <ButtonLink to={inApp ? '..' : '/'} relative="path">
            {inApp ? 'Về trang quản lý' : 'Về trang tìm phòng'}
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}
