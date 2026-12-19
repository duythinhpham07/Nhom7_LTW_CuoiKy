import { CheckCircle2, FileText, Mail, ShieldCheck, Smartphone, Wrench, Zap } from 'lucide-react'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useAuth } from '../../context/AuthContext'
import { Odometer } from '../../components/ui/Odometer'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { ButtonLink } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'

const STEPS = [
  {
    title: 'Nhập chỉ số cả dãy trên một bảng',
    text: 'Số cũ tự điền từ tháng trước. Gõ số mới, Enter sang phòng kế tiếp. Số nhỏ hơn tháng trước bị báo đỏ ngay tại dòng đó.',
  },
  {
    title: 'Phát hành hóa đơn bằng một nút',
    text: 'Tiền phòng, điện, nước, dịch vụ được tính sẵn. Mỗi phòng chỉ có một hóa đơn mỗi tháng, bấm hai lần cũng không bị nhân đôi.',
  },
  {
    title: 'Thu tiền và nhắc người chậm',
    text: 'Đánh dấu đã thu khi nhận tiền mặt hoặc chuyển khoản. Phòng quá hạn được gom lại để gửi email nhắc một lượt.',
  },
]

const FEATURES = [
  { icon: Zap, title: 'Giá điện bậc thang EVN', text: 'Chọn tính điện theo giá cố định hoặc 6 bậc EVN, định mức tự nhân theo số người ở.' },
  { icon: ShieldCheck, title: 'Không cho ký trùng phòng', text: 'Phòng đang có hợp đồng thì không tạo được hợp đồng mới. Trạng thái phòng tự đổi khi ký hoặc kết thúc.' },
  { icon: Smartphone, title: 'Người thuê tự xem hóa đơn', text: 'Mỗi người thuê chỉ thấy hóa đơn phòng mình, có chi tiết từng khoản và số công tơ.' },
  { icon: FileText, title: 'Xuất hóa đơn PDF', text: 'In hoặc gửi Zalo cho người thuê, có số tài khoản và nội dung chuyển khoản.' },
  { icon: Wrench, title: 'Yêu cầu sửa chữa có ảnh', text: 'Người thuê chụp ảnh chỗ hỏng, chủ trọ chuyển trạng thái Mới, Đang xử lý, Xong.' },
  { icon: Mail, title: 'Email nhắc nợ', text: 'Gửi email nhắc thanh toán tới từng phòng hoặc tất cả phòng quá hạn.' },
]

const ForOwnersPage = () => {
  useDocumentTitle('Dành cho chủ trọ')
  const { user } = useAuth()
  const primary = user?.role === 'owner' ? { to: '/quan-ly', label: 'Vào trang quản lý' } : { to: '/dang-ky', label: 'Tạo tài khoản chủ trọ' }

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <h1 className="text-[40px] font-bold leading-[1.04] sm:text-[54px]" style={{ fontVariationSettings: "'wdth' 80" }}>
              Cuối tháng chỉ còn một việc: đọc số công tơ.
            </h1>
            <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-ink-2">
              Bạn gõ số điện, số nước của từng phòng. Phần còn lại để Rentora lo: cộng tiền, ra hóa đơn, gửi email nhắc người chậm đóng. Cuốn sổ ghi nợ có thể cất đi được rồi.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to={primary.to} size="lg">
                {primary.label}
              </ButtonLink>
              {!user && (
                <ButtonLink to="/dang-nhap" variant="secondary" size="lg">
                  Xem bản dùng thử
                </ButtonLink>
              )}
            </div>
          </div>

          <div className="relative">
            <div className="rounded-sheet border border-line bg-surface p-6 shadow-[0_30px_70px_-35px_rgb(20_33_61/0.45)] sm:p-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <RoomPlate code="P302" size="md" />
                  <div>
                    <p className="font-bold">Nhà trọ Chùa Láng 46</p>
                    <p className="text-xs text-muted">Chỉ số tháng 11/2026</p>
                  </div>
                </div>
                <Badge tone="ok">Đã lưu</Badge>
              </div>
              <div className="mt-8 flex flex-col items-start gap-2">
                <p className="text-sm font-semibold text-muted">Công tơ điện</p>
                <Odometer value={18452} digits={6} size="lg" animate delay={250} />
              </div>
              <div className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-6 text-sm">
                <div>
                  <p className="text-muted">Số cũ</p>
                  <p className="text-lg font-bold tnum">18.317</p>
                </div>
                <div>
                  <p className="text-muted">Tiêu thụ</p>
                  <p className="text-lg font-bold tnum text-volt">135 kWh</p>
                </div>
                <div>
                  <p className="text-muted">Thành tiền</p>
                  <p className="text-lg font-bold tnum">285.000 đ</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20" aria-labelledby="steps-title">
        <h2 id="steps-title" className="max-w-2xl text-[32px] font-bold">
          Ba bước mỗi tháng
        </h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative border-t-2 border-ink pt-5">
              <span className="display-tight text-[44px] font-bold leading-none text-plate tnum">{index + 1}</span>
              <h3 className="mt-3 font-sans text-lg font-bold">{step.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-surface py-16 lg:py-20" aria-labelledby="features-title">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="features-title" className="text-[32px] font-bold">
            Những việc Rentora làm thay bạn
          </h2>
          <div className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-plate-soft text-plate">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-sans text-[16px] font-bold">{title}</h3>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-muted">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-sheet bg-night p-8 text-white sm:p-12 md:flex-row md:items-center">
          <div>
            <h2 className="text-[28px] font-bold">Dùng thử với dãy trọ mẫu</h2>
            <ul className="mt-4 flex flex-col gap-2 text-[15px] text-[#c3cde6]">
              {['4 dãy trọ, 47 phòng, hóa đơn 10 tháng gần đây để bấm thử', 'Tài khoản chutro@rentora.vn, mật khẩu 123456'].map((line) => (
                <li key={line} className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-[#ffd257]" aria-hidden="true" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <ButtonLink to={user ? primary.to : '/dang-nhap'} size="lg" className="bg-white text-[#14213d] hover:bg-[#e6ecf8]">
            {user ? primary.label : 'Đăng nhập dùng thử'}
          </ButtonLink>
        </div>
      </section>
    </>
  )
}

export default ForOwnersPage
