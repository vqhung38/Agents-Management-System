import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import type { AppState } from '@/types'
import { mockState } from '@/data/mock'
import { reducer, type Action } from './reducer'

/**
 * Store tạm thời: React Context + useReducer, lưu vào localStorage.
 * Khi có backend, thay phần load/save bằng API calls (hoặc React Query)
 * mà không cần đổi các component.
 */
// Tăng version khi đổi cấu trúc dữ liệu để bỏ dữ liệu cũ không tương thích
const STORAGE_KEY = 'ams:state:v3'

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as AppState
  } catch {
    /* ignore */
  }
  return mockState
}

interface StoreValue {
  state: AppState
  dispatch: React.Dispatch<Action>
  reset: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  const value = useMemo<StoreValue>(
    () => ({ state, dispatch, reset: () => dispatch({ type: 'state/reset', state: mockState }) }),
    [state],
  )
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore phải được dùng bên trong AppStoreProvider')
  return ctx
}

/* ---------- Selectors tiện dụng ---------- */
export function useLookups() {
  const { state } = useStore()
  return useMemo(() => {
    const teamById = new Map(state.teams.map((t) => [t.id, t]))
    const agentById = new Map(state.agents.map((a) => [a.id, a]))
    return { teamById, agentById }
  }, [state.teams, state.agents])
}
