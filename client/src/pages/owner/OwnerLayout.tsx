import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { Building2, ClipboardList, DoorOpen, FileSignature, Gauge, LayoutDashboard, PhoneIncoming, ReceiptText, UsersRound, Wrench } from 'lucide-react'
import { AppShell, type NavItem } from '../../components/layout/AppShell'
import { useFetch } from '../../hooks/useFetch'
import type { Overview } from '../../lib/types'
import { ButtonLink } from '../../components/ui/Button'

const OwnerLayout = () => {
  const { data, refetch } = useFetch<Overview>('/stats/overview')
  const location = useLocation()
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    refetch()
  }, [location.pathname, refetch])

  const nav: NavItem[] = [
    { to: '/quan-ly', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/quan-ly/day-tro', label: 'Dãy trọ', icon: Building2 },
    { to: '/quan-ly/phong', label: 'Phòng', icon: DoorOpen },
    { to: '/quan-ly/hop-dong', label: 'Hợp đồng', icon: FileSignature },
    { to: '/quan-ly/nguoi-thue', label: 'Người thuê', icon: UsersRound },
    { to: '/quan-ly/dien-nuoc', label: 'Điện nước', icon: Gauge },
    { to: '/quan-ly/hoa-don', label: 'Hóa đơn', icon: ReceiptText, badge: data?.money.overdueCount },
    { to: '/quan-ly/sua-chua', label: 'Sửa chữa', icon: Wrench, badge: data?.openRequests },
    { to: '/quan-ly/lien-he', label: 'Khách liên hệ', icon: PhoneIncoming, badge: data?.newLeads },
  ]

  return (
    <AppShell
      nav={nav}
      home="/quan-ly"
      roleLabel="Chủ trọ"
      sidebarFooter={
        <ButtonLink to="/quan-ly/dien-nuoc" variant="ink" block icon={<ClipboardList className="size-4" />}>
          Nhập chỉ số tháng
        </ButtonLink>
      }
    />
  )
}

export default OwnerLayout
