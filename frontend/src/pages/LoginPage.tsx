import { LockOutlined, MailOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Form, Input, Typography } from 'antd'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth-context'
import AuthPageLayout from '../components/AuthPageLayout'

const { Paragraph, Title } = Typography

interface LoginValues {
  email: string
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
    return <Navigate replace to={from} />
  }

  const handleSubmit = async (values: LoginValues) => {
    setError(null)
    setSubmitting(true)
    try {
      await login(values.email, values.password)
      navigate(from, { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, '邮箱或密码错误'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthPageLayout>
      <Card className="auth-card">
        <Title className="auth-title" level={2}>
          欢迎回来
        </Title>
        <Paragraph className="auth-subtitle">
          使用注册邮箱和密码登录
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
            label="邮箱"
            name="email"
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '请输入正确的邮箱地址' },
            ]}
          >
            <Input
              autoComplete="email"
              prefix={<MailOutlined />}
              placeholder="请输入邮箱地址"
            />
          </Form.Item>
          <Form.Item
            label="密码"
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              autoComplete="current-password"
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
          还没有账号？
          <Link state={location.state} to="/register">
            立即注册
          </Link>
        </Paragraph>
      </Card>
    </AuthPageLayout>
  )
}

export default LoginPage
