import { useCallback, useEffect, useState } from 'react'
import { fetchCurrentUser, loginUser, registerUser } from '../api/auth'
import { AuthContext } from './useAuth.js'

const TOKEN_STORAGE_KEY = 'sweety_token'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)))

  useEffect(() => {
    let active = true

    if (!token) {
      return undefined
    }

    fetchCurrentUser()
      .then((data) => {
        if (active) {
          setUser((prev) => (prev ? { ...prev, ...data.user } : data.user))
        }
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem(TOKEN_STORAGE_KEY)
          setToken(null)
          setUser(null)
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [token])

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken)
    setToken(nextToken)
    setUser(nextUser)
    setLoading(false)
  }, [])

  const register = useCallback(
    async (payload) => {
      const data = await registerUser(payload)
      persistSession(data.token, data.user)
      return data
    },
    [persistSession],
  )

  const login = useCallback(
    async (payload) => {
      const data = await loginUser(payload)
      persistSession(data.token, data.user)
      return data
    },
    [persistSession],
  )

  const updateUser = useCallback((nextUser, nextToken) => {
    if (nextToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken)
      setToken(nextToken)
    }
    if (nextUser) {
      setUser(nextUser)
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setToken(null)
    setUser(null)
    setLoading(false)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        register,
        login,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
