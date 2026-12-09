import {
  FileTextOutlined,
  HomeOutlined,
  MessageOutlined,
  PlusOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { Button, Layout, Menu, Space } from 'antd'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'

const { Header, Content, Footer } = Layout

const navItems = [
  { key: '/', icon: <HomeOutlined />, label: '首页' },
  { key: '/matches', icon: <ThunderboltOutlined />, label: '智能匹配' },
  { key: '/my/items', icon: <FileTextOutlined />, label: '我的发布' },
  { key: '/messages', icon: <MessageOutlined />, label: '消息' },
]

function AppLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const selectedKey =
    navItems
      .filter(
        (item) =>
          item.key === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(item.key),
      )
      .at(-1)?.key ?? '/'

  return (
    <Layout className="app-shell">
      <Header className="app-header">
        <Link className="brand" to="/">
          <span className="brand-mark">
            <ThunderboltOutlined />
          </span>
          <span>Lost & Found</span>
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
          <Button onClick={() => navigate('/login')}>登录</Button>
          <Button type="text" onClick={() => navigate('/register')}>
            注册
          </Button>
        </Space>
      </Header>

      <Content>
        <main className="app-content">
          <Outlet />
        </main>
      </Content>

      <Footer className="app-footer">
        Lost & Found · 校园失物智能匹配平台
      </Footer>
    </Layout>
  )
}

export default AppLayout
