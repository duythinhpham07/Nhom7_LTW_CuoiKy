import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter } from 'react-router'
import { PublicLayout } from './components/layout/PublicLayout'
import { GuestOnly, ProtectedRoute } from './components/layout/ProtectedRoute'
import { PageSpinner } from './components/ui/Spinner'
import { HomePage } from './pages/public/HomePage'
import { NotFoundPage } from './pages/public/NotFoundPage'
import { ForbiddenPage } from './pages/public/ForbiddenPage'
import { RouteErrorPage } from './pages/public/RouteErrorPage'

const ListingDetailPage = lazy(() => import('./pages/public/ListingDetailPage'))
const ForOwnersPage = lazy(() => import('./pages/public/ForOwnersPage'))
const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'))
const AccountPage = lazy(() => import('./pages/auth/AccountPage'))

const OwnerLayout = lazy(() => import('./pages/owner/OwnerLayout'))
const DashboardPage = lazy(() => import('./pages/owner/DashboardPage'))
const PropertiesPage = lazy(() => import('./pages/owner/PropertiesPage'))
const PropertyDetailPage = lazy(() => import('./pages/owner/PropertyDetailPage'))
const RoomsPage = lazy(() => import('./pages/owner/RoomsPage'))
const RoomDetailPage = lazy(() => import('./pages/owner/RoomDetailPage'))
const ContractsPage = lazy(() => import('./pages/owner/ContractsPage'))
const ContractCreatePage = lazy(() => import('./pages/owner/ContractCreatePage'))
const ContractDetailPage = lazy(() => import('./pages/owner/ContractDetailPage'))
const ReadingsPage = lazy(() => import('./pages/owner/ReadingsPage'))
const InvoicesPage = lazy(() => import('./pages/owner/InvoicesPage'))
const InvoiceDetailPage = lazy(() => import('./pages/shared/InvoiceDetailPage'))
const RequestsPage = lazy(() => import('./pages/owner/RequestsPage'))
const LeadsPage = lazy(() => import('./pages/owner/LeadsPage'))
const TenantsPage = lazy(() => import('./pages/owner/TenantsPage'))

const TenantLayout = lazy(() => import('./pages/tenant/TenantLayout'))
const MyRoomPage = lazy(() => import('./pages/tenant/MyRoomPage'))
const MyInvoicesPage = lazy(() => import('./pages/tenant/MyInvoicesPage'))
const MyRequestsPage = lazy(() => import('./pages/tenant/MyRequestsPage'))

const load = (node: ReactNode) => <Suspense fallback={<PageSpinner />}>{node}</Suspense>

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'phong/:id', element: load(<ListingDetailPage />) },
      { path: 'chu-tro', element: load(<ForOwnersPage />) },
      { path: 'dang-nhap', element: load(<GuestOnly><LoginPage /></GuestOnly>) },
      { path: 'dang-ky', element: load(<GuestOnly><RegisterPage /></GuestOnly>) },
      { path: 'khong-co-quyen', element: <ForbiddenPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/quan-ly',
    element: load(
      <ProtectedRoute role="owner">
        <OwnerLayout />
      </ProtectedRoute>,
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: load(<DashboardPage />) },
      { path: 'day-tro', element: load(<PropertiesPage />) },
      { path: 'day-tro/:id', element: load(<PropertyDetailPage />) },
      { path: 'phong', element: load(<RoomsPage />) },
      { path: 'phong/:id', element: load(<RoomDetailPage />) },
      { path: 'hop-dong', element: load(<ContractsPage />) },
      { path: 'hop-dong/moi', element: load(<ContractCreatePage />) },
      { path: 'hop-dong/:id', element: load(<ContractDetailPage />) },
      { path: 'dien-nuoc', element: load(<ReadingsPage />) },
      { path: 'hoa-don', element: load(<InvoicesPage />) },
      { path: 'hoa-don/:id', element: load(<InvoiceDetailPage />) },
      { path: 'sua-chua', element: load(<RequestsPage />) },
      { path: 'lien-he', element: load(<LeadsPage />) },
      { path: 'nguoi-thue', element: load(<TenantsPage />) },
      { path: 'tai-khoan', element: load(<AccountPage />) },
      { path: '*', element: <NotFoundPage inApp /> },
    ],
  },
  {
    path: '/toi',
    element: load(
      <ProtectedRoute role="tenant">
        <TenantLayout />
      </ProtectedRoute>,
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: load(<MyRoomPage />) },
      { path: 'hoa-don', element: load(<MyInvoicesPage />) },
      { path: 'hoa-don/:id', element: load(<InvoiceDetailPage />) },
      { path: 'sua-chua', element: load(<MyRequestsPage />) },
      { path: 'tai-khoan', element: load(<AccountPage />) },
      { path: '*', element: <NotFoundPage inApp /> },
    ],
  },
])
