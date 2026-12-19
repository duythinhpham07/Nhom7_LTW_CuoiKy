import type { ReactNode } from 'react'
import { Odometer } from '../ui/Odometer'
import { RoomPlate } from '../ui/RoomPlate'

export const AuthFrame = ({ title, description, children }: { title: string; description: ReactNode; children: ReactNode }) => (
  <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_440px] lg:items-center lg:py-16">
    <div className="order-2 hidden lg:order-1 lg:block">
      <div className="relative overflow-hidden rounded-sheet bg-night p-10 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          aria-hidden="true"
          style={{ backgroundImage: 'radial-gradient(600px 300px at 100% 100%, rgb(255 190 80 / 0.18), transparent 60%)' }}
        />
        <div className="relative">
          <p className="text-sm font-semibold text-[#9fb0d8]">Hóa đơn tháng 11 của phòng</p>
          <div className="mt-4 flex items-center gap-4">
            <RoomPlate code="P201" size="lg" />
            <div>
              <p className="text-2xl font-bold">Nhà trọ Xuân Thủy 165</p>
              <p className="text-sm text-[#9fb0d8]">Hạn đóng ngày 05/12</p>
            </div>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-6">
            <div>
              <p className="mb-2 text-xs font-semibold text-[#9fb0d8]">Công tơ điện</p>
              <Odometer value={4814} digits={5} size="md" />
              <p className="mt-2 text-sm text-[#c3cde6]">Dùng 120 kWh</p>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-[#9fb0d8]">Đồng hồ nước</p>
              <Odometer value={755} digits={4} size="md" />
              <p className="mt-2 text-sm text-[#c3cde6]">Dùng 5 m³</p>
            </div>
          </div>
          <div className="mt-8 flex items-end justify-between border-t border-white/10 pt-6">
            <p className="text-sm text-[#9fb0d8]">Tổng cộng</p>
            <p className="display-tight text-4xl font-bold tnum">3.781.000 đ</p>
          </div>
        </div>
      </div>
      <p className="mt-5 max-w-md text-sm leading-relaxed text-muted">
        Chủ trọ ghi số công tơ, hóa đơn tự tính rồi gửi về từng phòng. Người thuê mở điện thoại là biết tháng này trả bao nhiêu, khoản nào ra khoản đó.
      </p>
    </div>
    <div className="order-1 lg:order-2">
      <h1 className="text-[32px] font-bold">{title}</h1>
      <p className="mt-2 text-[15px] text-muted">{description}</p>
      <div className="mt-8">{children}</div>
    </div>
  </div>
)
