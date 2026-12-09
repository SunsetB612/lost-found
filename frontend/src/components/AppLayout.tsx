import {
  FileTextOutlined,
  HomeOutlined,
  MessageOutlined,
  PlusOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { Avatar, Button, Dropdown, Layout, Menu, Space, Spin } from 'antd'
import type { MenuProps } from 'antd'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth-context'

const { Header, Content } = Layout

const navItems = [
  { key: '/', icon: <HomeOutlined />, label: '寻物首页' },
  { key: '/matches', icon: <ThunderboltOutlined />, label: '智能匹配' },
  { key: '/my/items', icon: <FileTextOutlined />, label: '我的发布' },
  { key: '/messages', icon: <MessageOutlined />, label: '消息' },
]

function AppLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, loading, logout } = useAuth()
  const selectedKey =
    navItems
      .filter(
        (item) =>
          item.key === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(item.key),
      )
      .at(-1)?.key ?? '/'

  const userMenuItems: MenuProps['items'] = [
    { key: '/my/items', label: '我的发布' },
    { key: '/claims/received', label: '收到的申请' },
    { key: '/messages', label: '消息中心' },
    { key: '/profile', label: '个人中心' },
    { type: 'divider' },
    { key: 'logout', danger: true, label: '退出登录' },
  ]

  const handleUserMenuClick = ({ key }: { key: string }) => {
    if (key === 'logout') {
      void logout().finally(() => navigate('/'))
      return
    }
    navigate(key)
  }

  return (
    <Layout className="app-shell">
      <Header className="app-header">
        <Link className="brand" to="/">
          <span className="brand-mark" aria-hidden="true">
            🎓
          </span>
          <span>校园寻物平台</span>
        </Link>

        <Menu
          className="nav-menu"
          mode="horizontal"
          selectedKeys={[selectedKey]}
          items={navItems}
          onClick={({ key }) => navigate(key)}
        />

        <Space className="header-actions" size={8}>
          <Button
            icon={<PlusOutlined />}
            type="primary"
            onClick={() => navigate('/items/new')}
          >
            发布信息
          </Button>
          {loading ? (
            <Spin size="small" />
          ) : user ? (
            <Dropdown
              menu={{
                items: userMenuItems,
                onClick: handleUserMenuClick,
              }}
              placement="bottomRight"
            >
              <Button type="text">
                <Space>
                  <Avatar size="small" src={user.avatarUrl}>
                    {user.username.slice(0, 1)}
                  </Avatar>
                  {user.username}
                </Space>
              </Button>
            </Dropdown>
          ) : (
            <>
              <Button onClick={() => navigate('/login')}>登录</Button>
              <Button type="primary" onClick={() => navigate('/register')}>
                注册
              </Button>
            </>
          )}
        </Space>
      </Header>

      <Content>
        <main className="app-content">
          <Outlet />
        </main>
      </Content>
    </Layout>
  )
}

export default AppLayout
