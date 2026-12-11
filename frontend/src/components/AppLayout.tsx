import {
  AimOutlined,
  HomeOutlined,
  MessageOutlined,
  PlusOutlined,
} from '@ant-design/icons'
import {
  App as AntApp,
  Avatar,
  Badge,
  Button,
  Dropdown,
  Layout,
  Menu,
  Spin,
} from 'antd'
import type { MenuProps } from 'antd'
import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../auth-context'
import { useRealtimeEvents } from '../realtime'
import type { MatchUnreadCount, UnreadCount } from '../types'

const { Header, Content } = Layout

function AppLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, loading, logout } = useAuth()
  const { message } = AntApp.useApp()
  const [unreadCount, setUnreadCount] = useState(0)
  const [matchUnreadCount, setMatchUnreadCount] = useState(0)
  useRealtimeEvents(Boolean(user))
  const navItems = [
    { key: '/', icon: <HomeOutlined />, label: '首页' },
    {
      key: '/matches',
      icon: (
        <Badge
          count={matchUnreadCount}
          offset={[4, -2]}
          overflowCount={99}
          size="small"
        >
          <AimOutlined />
        </Badge>
      ),
      label: '匹配',
    },
  ]
  const selectedKey =
    navItems
      .filter(
        (item) =>
          item.key === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(item.key),
      )
      .at(-1)?.key ?? '/'

  useEffect(() => {
    if (!user) {
      return
    }

    let active = true
    const loadUnreadCount = () => {
      api
        .get<UnreadCount>('/messages/unread-count')
        .then(({ data }) => {
          if (active) {
            setUnreadCount(data.unreadCount)
          }
        })
        .catch(() => {
          if (active) {
            setUnreadCount(0)
          }
        })
    }
    const handleMessagesUpdated = () => loadUnreadCount()

    loadUnreadCount()
    window.addEventListener('messages-updated', handleMessagesUpdated)

    return () => {
      active = false
      window.removeEventListener('messages-updated', handleMessagesUpdated)
    }
  }, [user, location.pathname])

  useEffect(() => {
    if (!user) {
      return
    }

    const handleMatchRemoved = () => {
      message.info({
        key: 'match-removed',
        content: '匹配线索有更新',
        duration: 2,
      })
    }
    window.addEventListener('match-removed', handleMatchRemoved)
    return () => {
      window.removeEventListener('match-removed', handleMatchRemoved)
    }
  }, [message, user])

  useEffect(() => {
    if (!user) {
      return
    }

    let active = true
    const loadMatchUnreadCount = () => {
      api
        .get<MatchUnreadCount>('/matches/unread-count')
        .then(({ data }) => {
          if (active) {
            setMatchUnreadCount(data.unreadCount)
          }
        })
        .catch(() => {
          if (active) {
            setMatchUnreadCount(0)
          }
        })
    }
    const handleMatchesUpdated = () => loadMatchUnreadCount()

    loadMatchUnreadCount()
    window.addEventListener('matches-updated', handleMatchesUpdated)

    return () => {
      active = false
      window.removeEventListener('matches-updated', handleMatchesUpdated)
    }
  }, [user, location.pathname])

  const userMenuItems: MenuProps['items'] = [
    { key: '/profile', label: '个人中心' },
    { type: 'divider' },
    { key: 'logout', danger: true, label: '退出登录' },
  ]

  const publishMenuItems: MenuProps['items'] = [
    { key: 'LOST', label: '发布遗失' },
    { key: 'FOUND', label: '发布招领' },
  ]

  const handleUserMenuClick = ({ key }: { key: string }) => {
    if (key === 'logout') {
      void logout().finally(() => navigate('/login', { replace: true }))
      return
    }
    navigate(key)
  }

  return (
    <Layout className="app-shell inner-page">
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

        <div className="header-actions">
          {user && (
            <div className="header-action-group">
              <Dropdown
                menu={{
                  items: publishMenuItems,
                  onClick: ({ key }) => navigate(`/items/new?type=${key}`),
                }}
                placement="bottomLeft"
              >
                <Button
                  className="header-publish-button"
                  icon={<PlusOutlined />}
                  type="primary"
                >
                  发布
                </Button>
              </Dropdown>
              <Button
                aria-label="消息中心"
                className="header-message-button"
                icon={
                  <Badge
                    count={unreadCount}
                    offset={[2, -1]}
                    overflowCount={99}
                    size="small"
                  >
                    <MessageOutlined />
                  </Badge>
                }
                onClick={() => navigate('/messages')}
              >
                <span className="header-message-text">消息</span>
              </Button>
            </div>
          )}
          {user && <span className="header-action-divider" />}
          <div className="header-auth-group">
            {loading ? (
              <Spin size="small" />
            ) : user ? (
              <Dropdown
                menu={{
                  items: userMenuItems,
                  onClick: handleUserMenuClick,
                }}
                placement="bottomLeft"
              >
                <Button className="header-user-button" type="text">
                  <Avatar size={28} src={user.avatarUrl}>
                    {user.username.slice(0, 1)}
                  </Avatar>
                  <span className="header-username">{user.username}</span>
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
          </div>
        </div>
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
