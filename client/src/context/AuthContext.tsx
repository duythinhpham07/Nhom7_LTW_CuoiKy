import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, setUnauthorizedHandler, tokenStore } from '../lib/api'
import type { Role, User } from '../lib/types'

interface RegisterInput {
  name: string
  email: string
  phone: string
  password: string
  role: Role
}

interface AuthContextValue {
  user: User | null
  ready: boolean
  login: (email: string, password: string) => Promise<User>
  register: (input: RegisterInput) => Promise<User>
  logout: () => void
  updateUser: (user: User) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(() => !tokenStore.get())

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(logout)
  }, [logout])

  useEffect(() => {
    if (!tokenStore.get()) return
    const controller = new AbortController()
    api
      .get<{ user: User }>('/auth/me', undefined, controller.signal)
      .then(({ user: me }) => setUser(me))
      .catch((error: Error) => {
        if (error.name !== 'AbortError') tokenStore.clear()
      })
      .finally(() => {
        if (!controller.signal.aborted) setReady(true)
      })
    return () => controller.abort()
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const { token, user: me } = await api.post<{ token: string; user: User }>('/auth/login', { email, password })
    tokenStore.set(token)
    setUser(me)
    return me
  }, [])

  const register = useCallback(async (input: RegisterInput) => {
    const { token, user: me } = await api.post<{ token: string; user: User }>('/auth/register', input)
    tokenStore.set(token)
    setUser(me)
    return me
  }, [])

  const value = useMemo(
    () => ({ user, ready, login, register, logout, updateUser: setUser }),
    [user, ready, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth phải dùng bên trong AuthProvider')
  return context
}

export const homePathFor = (role?: Role) => (role === 'owner' ? '/quan-ly' : role === 'tenant' ? '/toi' : '/')
