import { Spin } from 'antd'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../auth-context'

function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div style={{ display: 'grid', minHeight: '100vh', placeItems: 'center' }}>
        <Spin size="large" />
      </div>
    )
  }

  if (!user) {
    return <Navigate replace to="/login" />
  }

  return <Outlet />
}

export default ProtectedRoute
