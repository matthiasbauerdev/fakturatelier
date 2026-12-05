import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { User, Workspace } from '@/shared/types'

interface AuthState {
  user: User | null
  workspace: Workspace | null
  token: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (data: RegisterData) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  switchWorkspace: (workspaceId: number) => Promise<void>
}

interface RegisterData {
  name: string
  email: string
  password: string
  password_confirmation: string
  workspace_name: string
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'))
  const [loading, setLoading] = useState(true)
  const queryClient = useQueryClient()

  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    const storedWorkspace = localStorage.getItem('workspace')
    if (storedUser) setUser(JSON.parse(storedUser))
    if (storedWorkspace) setWorkspace(JSON.parse(storedWorkspace))

    if (token) {
      api.get('/user')
        .then((res) => {
          setUser(res.data.user)
          setWorkspace(res.data.workspace)
          localStorage.setItem('user', JSON.stringify(res.data.user))
          localStorage.setItem('workspace', JSON.stringify(res.data.workspace))
        })
        .catch(() => {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          localStorage.removeItem('workspace')
          setToken(null)
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [token])

  const login = async (email: string, password: string) => {
    const res = await api.post('/login', { email, password })
    const { user, workspace, token } = res.data
    setUser(user)
    setWorkspace(workspace)
    setToken(token)
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    localStorage.setItem('workspace', JSON.stringify(workspace))
  }

  const register = async (data: RegisterData) => {
    const res = await api.post('/register', data)
    const { user, workspace, token } = res.data
    setUser(user)
    setWorkspace(workspace)
    setToken(token)
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    localStorage.setItem('workspace', JSON.stringify(workspace))
  }

  const refreshUser = async () => {
    const res = await api.get('/user')
    setUser(res.data.user)
    setWorkspace(res.data.workspace)
    localStorage.setItem('user', JSON.stringify(res.data.user))
    localStorage.setItem('workspace', JSON.stringify(res.data.workspace))
  }

  const switchWorkspace = async (workspaceId: number) => {
    await api.post(`/workspaces/${workspaceId}/switch`)
    await refreshUser()
    queryClient.clear()
  }

  const logout = async () => {
    try {
      await api.post('/logout')
    } finally {
      setUser(null)
      setWorkspace(null)
      setToken(null)
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      localStorage.removeItem('workspace')
    }
  }

  return (
    <AuthContext.Provider value={{ user, workspace, token, loading, login, register, logout, refreshUser, switchWorkspace }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
