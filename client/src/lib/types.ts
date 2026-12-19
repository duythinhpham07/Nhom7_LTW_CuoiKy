export type Role = 'owner' | 'tenant'
export type RoomStatus = 'vacant' | 'occupied' | 'maintenance'
export type InvoiceStatus = 'unpaid' | 'paid'
export type RequestStatus = 'new' | 'in_progress' | 'done'
export type RequestCategory = 'electric' | 'water' | 'furniture' | 'internet' | 'other'
export type LeadStatus = 'new' | 'contacted' | 'closed'
export type ElectricMode = 'flat' | 'tiered'

export interface User {
  _id: string
  name: string
  email: string
  phone: string
  role: Role
  avatar?: string
  hometown?: string
  idNumber?: string
  createdAt?: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface Paged<T> {
  items: T[]
  pagination: Pagination
}

export interface NearSchool {
  name: string
  distance: number
}

export interface Property {
  _id: string
  name: string
  address: string
  district: string
  nearSchools: NearSchool[]
  description: string
  coverImage: string
  electricMode: ElectricMode
  electricPrice: number
  waterPrice: number
  serviceFee: number
  paymentDay: number
  bankInfo: string
  roomCount?: number
  vacantCount?: number
  occupiedCount?: number
  maintenanceCount?: number
}

export interface Room {
  _id: string
  property: string | Pick<Property, '_id' | 'name'> | Property
  code: string
  floor: number
  price: number
  area: number
  maxPeople: number
  status: RoomStatus
  images: string[]
  amenities: string[]
  description: string
  createdAt?: string
  activeContract?: {
    _id: string
    code: string
    endDate: string
    tenant: Pick<User, '_id' | 'name' | 'phone'>
  } | null
}

export interface Listing extends Omit<Room, 'property'> {
  property: Pick<
    Property,
    '_id' | 'name' | 'address' | 'district' | 'nearSchools' | 'electricMode' | 'electricPrice' | 'waterPrice' | 'serviceFee'
  > & { description?: string; paymentDay?: number; owner?: { name: string } }
}

export interface ListingStats {
  total: number
  vacant: number
  minPrice: number
  maxPrice: number
  districts: { district: string; count: number; minPrice: number }[]
  schools: { name: string; short: string; count: number; nearest: number }[]
  facade: {
    _id: string
    name: string
    address: string
    district: string
    vacant: number
    rooms: Pick<Room, '_id' | 'code' | 'floor' | 'status' | 'price'>[]
  } | null
  facadeOptions: FacadeOption[]
}

export interface FacadeOption {
  _id: string
  name: string
  district: string
  vacant: number
}

export interface Contract {
  _id: string
  code: string
  room: Pick<Room, '_id' | 'code' | 'floor' | 'area' | 'images'> & Partial<Room>
  property: Pick<Property, '_id' | 'name' | 'address'> & Partial<Property>
  owner: string | Pick<User, '_id' | 'name' | 'phone' | 'email'>
  tenant: Pick<User, '_id' | 'name' | 'phone' | 'email'> & Partial<User>
  startDate: string
  endDate: string
  rent: number
  deposit: number
  occupants: number
  startElectric: number
  startWater: number
  status: 'active' | 'ended'
  endedAt: string | null
  note: string
}

export interface TierLine {
  label: string
  kwh: number
  unitPrice: number
  amount: number
}

export interface InvoiceLine {
  kind: 'rent' | 'electric' | 'water' | 'service'
  label: string
  quantity: number
  unit: string
  unitPrice: number
  amount: number
  tiers?: TierLine[]
}

export interface Invoice {
  _id: string
  code: string
  period: string
  room: { _id: string; code: string; floor?: number; area?: number }
  property: { _id: string; name: string; address?: string; bankInfo?: string; paymentDay?: number; electricMode?: ElectricMode }
  tenant: Pick<User, '_id' | 'name' | 'phone' | 'email'>
  owner?: Pick<User, '_id' | 'name' | 'phone' | 'email'> | string
  contract?: { _id: string; code: string; occupants: number } | string
  electric: { old: number; new: number; used: number }
  water: { old: number; new: number; used: number }
  lines?: InvoiceLine[]
  total: number
  dueDate: string
  status: InvoiceStatus
  paidAt: string | null
  paymentMethod: 'cash' | 'transfer' | null
  remindedAt: string | null
  reminderCount: number
  createdAt: string
}

export interface InvoiceSummary {
  amount: number
  paid: number
  unpaid: number
}

export interface SheetRow {
  room: { _id: string; code: string; floor: number }
  property: { _id: string; name: string }
  contract: { _id: string; code: string; occupants: number }
  tenant: { _id: string; name: string }
  electricOld: number
  waterOld: number
  electricNew: number | null
  waterNew: number | null
  readingId: string | null
  invoiced: boolean
  previousElectricUsed: number | null
  previousWaterUsed: number | null
}

export interface MaintenanceRequest {
  _id: string
  room: { _id: string; code: string; floor?: number }
  property: { _id: string; name: string; address?: string }
  tenant: Pick<User, '_id' | 'name' | 'phone'>
  title: string
  description: string
  category: RequestCategory
  images: string[]
  status: RequestStatus
  history: { status: RequestStatus; note: string; at: string; by?: { _id: string; name: string; role: Role } | string }[]
  createdAt: string
  updatedAt: string
}

export interface Lead {
  _id: string
  room: { _id: string; code: string; price: number; status: RoomStatus }
  property: { _id: string; name: string }
  name: string
  phone: string
  message: string
  visitDate: string | null
  status: LeadStatus
  createdAt: string
}

export interface Overview {
  period: string
  lastPeriod: string
  rooms: { total: number; vacant: number; occupied: number; maintenance: number; occupancyRate: number }
  money: { unpaidTotal: number; overdueCount: number; lastBilled: number; lastCollected: number; thisBilled: number }
  activeContracts: number
  openRequests: number
  newLeads: number
  expiringContracts: { _id: string; code: string; endDate: string; room: { code: string }; tenant: { name: string } }[]
}

export interface RevenuePoint {
  period: string
  billed: number
  collected: number
  rent: number
  electric: number
  water: number
  service: number
  invoices: number
}

export interface Debtor {
  _id: string
  room: { _id: string; code: string }
  tenant: { _id: string; name: string; phone: string }
  property: { _id: string; name: string }
  invoiceCount: number
  amount: number
  oldestDue: string
  daysOverdue: number
  periods: string[]
}

export interface TenantOption extends User {
  activeContract: { _id: string; room: { code: string } } | null
}
