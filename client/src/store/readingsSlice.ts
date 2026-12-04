import { createAsyncThunk, createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { ApiError, api } from '../lib/api'
import type { SheetRow } from '../lib/types'
import { currentPeriod, shiftPeriod } from '../lib/format'
import type { RootState } from './index'

export type MeterField = 'electricNew' | 'waterNew'
type Draft = Record<MeterField, string>
type RowErrors = Partial<Record<MeterField | 'room', string>>

interface ReadingsState {
  period: string
  property: string
  rows: SheetRow[]
  drafts: Record<string, Draft>
  errors: Record<string, RowErrors>
  status: 'idle' | 'loading' | 'saving' | 'generating'
  loadError: string | null
  lastSavedAt: string | null
}

const initialState: ReadingsState = {
  period: shiftPeriod(currentPeriod(), -1),
  property: '',
  rows: [],
  drafts: {},
  errors: {},
  status: 'idle',
  loadError: null,
  lastSavedAt: null,
}

const draftFromRow = (row: SheetRow): Draft => ({
  electricNew: row.electricNew === null ? '' : String(row.electricNew),
  waterNew: row.waterNew === null ? '' : String(row.waterNew),
})

export const validateValue = (value: string, old: number, kind: 'electric' | 'water'): string | undefined => {
  const text = value.replace(/[\s.,]/g, '')
  if (text === '') return 'Chưa nhập'
  if (!/^\d+$/.test(text)) return 'Chỉ nhập số nguyên'
  const n = Number(text)
  if (n < old) return `Nhỏ hơn số cũ ${old.toLocaleString('vi-VN')}`
  if (kind === 'electric' && n - old > 3000) return 'Tăng trên 3.000 kWh, kiểm tra lại'
  if (kind === 'water' && n - old > 300) return 'Tăng trên 300 m³, kiểm tra lại'
  return undefined
}

export const fetchSheet = createAsyncThunk<
  { period: string; rows: SheetRow[] },
  void,
  { state: RootState; rejectValue: string }
>('readings/fetchSheet', async (_arg, { getState, rejectWithValue, signal }) => {
  const { period, property } = getState().readings
  try {
    return await api.get<{ period: string; rows: SheetRow[] }>('/readings', { period, property }, signal)
  } catch (error) {
    return rejectWithValue((error as Error).message)
  }
})

export const saveSheet = createAsyncThunk<
  { message: string; rows: SheetRow[] },
  void,
  { state: RootState; rejectValue: { message: string; errors?: Record<string, RowErrors> } }
>('readings/saveSheet', async (_arg, { getState, rejectWithValue }) => {
  const { period, rows, drafts } = getState().readings
  const payload = rows
    .filter((row) => !row.invoiced)
    .filter((row) => {
      const draft = drafts[row.room._id]
      return draft && (draft.electricNew !== '' || draft.waterNew !== '')
    })
    .map((row) => ({
      room: row.room._id,
      electricNew: drafts[row.room._id].electricNew.replace(/[\s.,]/g, ''),
      waterNew: drafts[row.room._id].waterNew.replace(/[\s.,]/g, ''),
    }))
  if (!payload.length) return rejectWithValue({ message: 'Chưa có phòng nào được nhập chỉ số mới' })
  try {
    return await api.post<{ message: string; rows: SheetRow[] }>('/readings/bulk', { period, rows: payload })
  } catch (error) {
    const apiError = error as ApiError
    return rejectWithValue({ message: apiError.message, errors: apiError.errors as Record<string, RowErrors> })
  }
})

export const generateFromSheet = createAsyncThunk<
  { message: string; created: number; total: number },
  void,
  { state: RootState; rejectValue: string }
>('readings/generate', async (_arg, { getState, rejectWithValue, dispatch }) => {
  const { period, property } = getState().readings
  try {
    const result = await api.post<{ message: string; created: number; total: number }>('/invoices/generate', {
      period,
      ...(property && { property }),
    })
    dispatch(fetchSheet())
    return result
  } catch (error) {
    return rejectWithValue((error as Error).message)
  }
})

const readingsSlice = createSlice({
  name: 'readings',
  initialState,
  reducers: {
    setPeriod(state, action: PayloadAction<string>) {
      state.period = action.payload
    },
    setProperty(state, action: PayloadAction<string>) {
      state.property = action.payload
    },
    setDraft(state, action: PayloadAction<{ roomId: string; field: MeterField; value: string }>) {
      const { roomId, field, value } = action.payload
      state.drafts[roomId] = { ...state.drafts[roomId], [field]: value }
      if (state.errors[roomId]?.[field]) {
        const { [field]: _removed, ...rest } = state.errors[roomId]
        state.errors = { ...state.errors, [roomId]: rest }
      }
    },
    validateField(state, action: PayloadAction<{ roomId: string; field: MeterField }>) {
      const { roomId, field } = action.payload
      const row = state.rows.find((r) => r.room._id === roomId)
      const draft = state.drafts[roomId]
      if (!row || !draft) return
      const touched = draft.electricNew !== '' || draft.waterNew !== ''
      const message = touched
        ? validateValue(
            draft[field],
            field === 'electricNew' ? row.electricOld : row.waterOld,
            field === 'electricNew' ? 'electric' : 'water',
          )
        : undefined
      state.errors = { ...state.errors, [roomId]: { ...state.errors[roomId], [field]: message } }
    },
    restoreDrafts(state, action: PayloadAction<Record<string, Draft>>) {
      for (const [roomId, draft] of Object.entries(action.payload)) {
        const row = state.rows.find((r) => r.room._id === roomId)
        if (row && !row.invoiced) state.drafts[roomId] = draft
      }
    },
    resetDrafts(state) {
      state.drafts = Object.fromEntries(state.rows.map((row) => [row.room._id, draftFromRow(row)]))
      state.errors = {}
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSheet.pending, (state) => {
        state.status = 'loading'
        state.loadError = null
      })
      .addCase(fetchSheet.fulfilled, (state, action) => {
        state.status = 'idle'
        state.rows = action.payload.rows
        state.drafts = Object.fromEntries(action.payload.rows.map((row) => [row.room._id, draftFromRow(row)]))
        state.errors = {}
      })
      .addCase(fetchSheet.rejected, (state, action) => {
        if (action.meta.aborted) return
        state.status = 'idle'
        state.loadError = action.payload ?? 'Không tải được bảng chỉ số'
        state.rows = []
      })
      .addCase(saveSheet.pending, (state) => {
        state.status = 'saving'
      })
      .addCase(saveSheet.fulfilled, (state, action) => {
        state.status = 'idle'
        state.rows = action.payload.rows
        state.drafts = Object.fromEntries(action.payload.rows.map((row) => [row.room._id, draftFromRow(row)]))
        state.errors = {}
        state.lastSavedAt = new Date().toISOString()
      })
      .addCase(saveSheet.rejected, (state, action) => {
        state.status = 'idle'
        if (action.payload?.errors) state.errors = action.payload.errors
      })
      .addCase(generateFromSheet.pending, (state) => {
        state.status = 'generating'
      })
      .addCase(generateFromSheet.fulfilled, (state) => {
        state.status = 'idle'
      })
      .addCase(generateFromSheet.rejected, (state) => {
        state.status = 'idle'
      })
  },
})

export const { setPeriod, setProperty, setDraft, validateField, restoreDrafts, resetDrafts } = readingsSlice.actions
export default readingsSlice.reducer

const selectRows = (state: RootState) => state.readings.rows
const selectDrafts = (state: RootState) => state.readings.drafts

export const selectDirtyRoomIds = createSelector([selectRows, selectDrafts], (rows, drafts) =>
  rows
    .filter((row) => {
      const draft = drafts[row.room._id]
      if (!draft || row.invoiced) return false
      const original = draftFromRow(row)
      return draft.electricNew !== original.electricNew || draft.waterNew !== original.waterNew
    })
    .map((row) => row.room._id),
)

export const selectSheetSummary = createSelector([selectRows, selectDrafts], (rows, drafts) => {
  const parse = (text?: string) => {
    const clean = (text ?? '').replace(/[\s.,]/g, '')
    return /^\d+$/.test(clean) ? Number(clean) : null
  }
  return rows.reduce(
    (acc, row) => {
      const draft = drafts[row.room._id]
      const e = parse(draft?.electricNew)
      const w = parse(draft?.waterNew)
      const filled = e !== null && w !== null
      return {
        total: acc.total + 1,
        filled: acc.filled + (filled ? 1 : 0),
        saved: acc.saved + (row.readingId ? 1 : 0),
        invoiced: acc.invoiced + (row.invoiced ? 1 : 0),
        kwh: acc.kwh + (e !== null && e >= row.electricOld ? e - row.electricOld : 0),
        m3: acc.m3 + (w !== null && w >= row.waterOld ? w - row.waterOld : 0),
      }
    },
    { total: 0, filled: 0, saved: 0, invoiced: 0, kwh: 0, m3: 0 },
  )
})
