import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { useAuth } from './context/useAuth.js'
import Home from './components/Home.jsx'
import Register from './components/Register.jsx'
import Login from './components/Login.jsx'

function RegisterRoute() {
  const { isAuthenticated, loading, register } = useAuth()
  const navigate = useNavigate()

  if (loading) {
    return <div className="sweety-auth-loading">Loading Sweety...</div>
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const handleRegister = async (payload) => {
    await register(payload)
    navigate('/', { replace: true })
  }

  return (
    <Register
      onRegister={handleRegister}
      onSignInClick={() => navigate('/login')}
      signInHref="/login"
    />
  )
}

function LoginRoute() {
  const { isAuthenticated, loading, login } = useAuth()
  const navigate = useNavigate()

  if (loading) {
    return <div className="sweety-auth-loading">Loading Sweety...</div>
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const handleLogin = async (payload) => {
    await login(payload)
    navigate('/', { replace: true })
  }

  return <Login onLogin={handleLogin} registerHref="/register" />
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return <div className="sweety-auth-loading">Loading Sweety...</div>
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return children
}

function AppRoutes() {
  const { loading } = useAuth()

  if (loading) {
    return <div className="sweety-auth-loading">Loading Sweety...</div>
  }

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <Home activeTabOverride="reports" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ai-insights"
        element={
          <ProtectedRoute>
            <Home activeTabOverride="ai-insights" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Home activeTabOverride="profile" />
          </ProtectedRoute>
        }
      />
      <Route path="/register" element={<RegisterRoute />} />
      <Route path="/login" element={<LoginRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
