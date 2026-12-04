import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { api } from '../lib/api'
import type { Invoice, InvoiceSummary, Pagination } from '../lib/types'
import type { RootState } from './index'

export interface InvoiceFilters {
  period: string
  status: '' | 'unpaid' | 'paid' | 'overdue'
  property: string
  q: string
  sort: 'period' | 'total' | 'dueDate' | 'room'
  order: 'asc' | 'desc'
  page: number
}

interface InvoicesState {
  items: Invoice[]
  pagination: Pagination
  summary: InvoiceSummary
  filters: InvoiceFilters
  status: 'idle' | 'loading' | 'failed'
  error: string | null
  busyId: string | null
}

const initialFilters: InvoiceFilters = {
  period: '',
  status: '',
  property: '',
  q: '',
  sort: 'period',
  order: 'desc',
  page: 1,
}

const initialState: InvoicesState = {
  items: [],
  pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
  summary: { amount: 0, paid: 0, unpaid: 0 },
  filters: initialFilters,
  status: 'idle',
  error: null,
  busyId: null,
}

export const fetchInvoices = createAsyncThunk<
  { items: Invoice[]; pagination: Pagination; summary: InvoiceSummary },
  void,
  { state: RootState; rejectValue: string }
>('invoices/fetch', async (_arg, { getState, signal, rejectWithValue }) => {
  const { filters } = getState().invoices
  try {
    return await api.get('/invoices', { ...filters, limit: 10 }, signal)
  } catch (error) {
    return rejectWithValue((error as Error).message)
  }
})

export const payInvoice = createAsyncThunk<
  Invoice,
  { id: string; paymentMethod: 'cash' | 'transfer' },
  { rejectValue: string }
>('invoices/pay', async ({ id, paymentMethod }, { rejectWithValue }) => {
  try {
    const { invoice } = await api.patch<{ invoice: Invoice }>(`/invoices/${id}/pay`, { paymentMethod })
    return invoice
  } catch (error) {
    return rejectWithValue((error as Error).message)
  }
})

export const unpayInvoice = createAsyncThunk<Invoice, string, { rejectValue: string }>(
  'invoices/unpay',
  async (id, { rejectWithValue }) => {
    try {
      const { invoice } = await api.patch<{ invoice: Invoice }>(`/invoices/${id}/unpay`)
      return invoice
    } catch (error) {
      return rejectWithValue((error as Error).message)
    }
  },
)

const invoicesSlice = createSlice({
  name: 'invoices',
  initialState,
  reducers: {
    setFilter(state, action: PayloadAction<Partial<InvoiceFilters>>) {
      state.filters = { ...state.filters, ...action.payload, page: action.payload.page ?? 1 }
    },
    toggleSort(state, action: PayloadAction<InvoiceFilters['sort']>) {
      const same = state.filters.sort === action.payload
      state.filters = {
        ...state.filters,
        sort: action.payload,
        order: same && state.filters.order === 'desc' ? 'asc' : 'desc',
        page: 1,
      }
    },
    resetFilters(state) {
      state.filters = initialFilters
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInvoices.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchInvoices.fulfilled, (state, action) => {
        state.status = 'idle'
        state.items = action.payload.items
        state.pagination = action.payload.pagination
        state.summary = action.payload.summary
      })
      .addCase(fetchInvoices.rejected, (state, action) => {
        if (action.meta.aborted) return
        state.status = 'failed'
        state.error = action.payload ?? 'Không tải được hóa đơn'
      })
      .addCase(payInvoice.pending, (state, action) => {
        state.busyId = action.meta.arg.id
      })
      .addCase(unpayInvoice.pending, (state, action) => {
        state.busyId = action.meta.arg
      })
      .addCase(payInvoice.rejected, (state) => {
        state.busyId = null
      })
      .addCase(unpayInvoice.rejected, (state) => {
        state.busyId = null
      })
      .addMatcher(
        (action) => action.type === payInvoice.fulfilled.type || action.type === unpayInvoice.fulfilled.type,
        (state, action: PayloadAction<Invoice>) => {
          state.busyId = null
          const updated = action.payload
          const before = state.items.find((item) => item._id === updated._id)
          if (before && before.status !== updated.status) {
            const delta = updated.status === 'paid' ? before.total : -before.total
            state.summary = { ...state.summary, paid: state.summary.paid + delta, unpaid: state.summary.unpaid - delta }
          }
          state.items = state.items.map((item) =>
            item._id === updated._id
              ? { ...item, status: updated.status, paidAt: updated.paidAt, paymentMethod: updated.paymentMethod }
              : item,
          )
        },
      )
  },
})

export const { setFilter, toggleSort, resetFilters } = invoicesSlice.actions
export default invoicesSlice.reducer
