import { Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import PlaceholderPage from './pages/PlaceholderPage'
import PublishItemPage from './pages/PublishItemPage'
import RegisterPage from './pages/RegisterPage'

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="items/new" element={<PublishItemPage />} />
          <Route
            path="items/:id"
            element={
              <PlaceholderPage
                title="物品详情"
                description="这里将展示物品照片、公开信息、匹配分数和认领入口。"
              />
            }
          />
          <Route
            path="matches"
            element={
              <PlaceholderPage
                title="智能匹配"
                description="这里将展示可能匹配的失物与招领信息，以及每个维度的匹配原因。"
              />
            }
          />
          <Route
            path="my/items"
            element={
              <PlaceholderPage
                title="我的发布"
                description="这里将管理你发布的失物和招领信息。"
              />
            }
          />
          <Route
            path="claims/received"
            element={
              <PlaceholderPage
                title="收到的认领申请"
                description="这里将展示认领者的说明和验证问题答案。"
              />
            }
          />
          <Route
            path="messages"
            element={
              <PlaceholderPage
                title="站内消息"
                description="认领通过后，可以在这里与对方约定归还方式。"
              />
            }
          />
          <Route
            path="profile"
            element={
              <PlaceholderPage
                title="个人中心"
                description="这里将展示和编辑你的个人资料。"
              />
            }
          />
        </Route>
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
    </Routes>
  )
}

export default App
