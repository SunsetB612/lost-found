import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Form, Input, Typography } from 'antd'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth-context'

const { Paragraph, Title } = Typography

interface LoginValues {
  username: string
  password: string
}

function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  if (user) {
    return <Navigate replace to="/" />
  }

  const handleSubmit = async (values: LoginValues) => {
    setError(null)
    setSubmitting(true)
    try {
      await login(values.username, values.password)
      navigate(from, { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, '用户名或密码错误'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <Card className="auth-card">
        <Title className="auth-title" level={2}>
          登录
        </Title>
        <Paragraph className="auth-subtitle">
          登录后可以发布和匹配失物信息
        </Paragraph>
        {error && (
          <Alert
            closable
            message={error}
            onClose={() => setError(null)}
            showIcon
            style={{ marginBottom: 20 }}
            type="error"
          />
        )}
        <Form layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            label="用户名"
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="请输入用户名" />
          </Form.Item>
          <Form.Item
            label="密码"
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="请输入密码"
            />
          </Form.Item>
          <Button
            block
            htmlType="submit"
            loading={submitting}
            size="large"
            type="primary"
          >
            登录
          </Button>
        </Form>
        <Paragraph style={{ margin: '18px 0 0', textAlign: 'center' }}>
          还没有账号？<Link to="/register">立即注册</Link>
        </Paragraph>
      </Card>
    </div>
  )
}

export default LoginPage
