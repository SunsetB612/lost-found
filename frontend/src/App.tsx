import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import ClaimDetailPage from './pages/ClaimDetailPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import MatchPage from './pages/MatchPage'
import MessagesPage from './pages/MessagesPage'
import PlaceholderPage from './pages/PlaceholderPage'
import ProfilePage from './pages/ProfilePage'
import PublishItemPage from './pages/PublishItemPage'
import RegisterPage from './pages/RegisterPage'

function App() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="matches" element={<MatchPage />} />
          <Route path="items/new" element={<PublishItemPage />} />
          <Route path="items/:id/edit" element={<PublishItemPage />} />
          <Route
            path="my/items"
            element={<Navigate replace to="/profile" />}
          />
          <Route
            path="claims/received"
            element={<Navigate replace to="/profile" />}
          />
          <Route
            path="claims/mine"
            element={<Navigate replace to="/profile" />}
          />
          <Route path="claims/:id" element={<ClaimDetailPage />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route
            path="profile"
            element={<ProfilePage />}
          />
          <Route
            path="*"
            element={
              <PlaceholderPage
                title="页面不存在"
                description="你访问的页面可能已经被移动或删除。"
              />
            }
          />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
