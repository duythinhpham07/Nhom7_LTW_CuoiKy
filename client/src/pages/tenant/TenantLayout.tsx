import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { Home, ReceiptText, Wrench } from 'lucide-react'
import { AppShell, type NavItem } from '../../components/layout/AppShell'
import { ButtonLink } from '../../components/ui/Button'
import { useFetch } from '../../hooks/useFetch'
import type { Invoice, MaintenanceRequest, Paged, RequestStatus } from '../../lib/types'

const TenantLayout = () => {
  const invoices = useFetch<Paged<Invoice>>('/invoices', { status: 'unpaid', limit: 1 })
  const requests = useFetch<Paged<MaintenanceRequest> & { counts: Record<RequestStatus, number> }>('/requests', { limit: 1 })
  const location = useLocation()
  const first = useRef(true)
  const refetchInvoices = invoices.refetch
  const refetchRequests = requests.refetch

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    refetchInvoices()
    refetchRequests()
  }, [location.pathname, refetchInvoices, refetchRequests])

  const nav: NavItem[] = [
    { to: '/toi', label: 'Phòng của tôi', icon: Home, end: true },
    { to: '/toi/hoa-don', label: 'Hóa đơn', icon: ReceiptText, badge: invoices.data?.pagination.total },
    { to: '/toi/sua-chua', label: 'Sửa chữa', icon: Wrench, badge: requests.data ? requests.data.counts.in_progress : undefined },
  ]

  return (
    <AppShell
      nav={nav}
      home="/toi"
      roleLabel="Người thuê"
      sidebarFooter={
        <ButtonLink to="/toi/sua-chua?moi=1" variant="ink" block icon={<Wrench className="size-4" />}>
          Báo hỏng hóc
        </ButtonLink>
      }
    />
  )
}

export default TenantLayout
