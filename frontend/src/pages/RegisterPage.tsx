import { LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Form, Input, Typography } from 'antd'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth-context'
import AuthPageLayout from '../components/AuthPageLayout'

const { Paragraph, Title } = Typography

interface RegisterValues {
  email: string
  username: string
  password: string
  confirmPassword: string
}

function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const from = (location.state as { from?: string } | null)?.from ?? '/'

  if (user) {
    return <Navigate replace to={from} />
  }

  const handleSubmit = async (values: RegisterValues) => {
    setError(null)
    setSubmitting(true)
    try {
      await register(values)
      navigate(from, { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, '注册失败，请稍后重试'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthPageLayout>
      <Card className="auth-card">
        <Title className="auth-title" level={2}>
          创建你的账号
        </Title>
        <Paragraph className="auth-subtitle">
          使用邮箱注册账号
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
            label="用户名"
            name="username"
            rules={[
              {
                validator: (_, value?: string) => {
                  const username = value?.trim() ?? ''
                  if (!username) {
                    return Promise.reject(new Error('请输入用户名'))
                  }
                  if (!/^[\p{L}\p{N}_]{2,50}$/u.test(username)) {
                    return Promise.reject(
                      new Error(
                        '用户名需为 2-50 个字符，可包含中文、字母、数字和下划线',
                      ),
                    )
                  }
                  return Promise.resolve()
                },
              },
            ]}
          >
            <Input
              autoComplete="nickname"
              prefix={<UserOutlined />}
              placeholder="请输入用户名"
            />
          </Form.Item>
          <Form.Item
            label="密码"
            name="password"
            rules={[
              { required: true, message: '请输入密码' },
              { min: 6, message: '密码至少 6 位' },
            ]}
          >
            <Input.Password
              autoComplete="new-password"
              prefix={<LockOutlined />}
              placeholder="至少 6 位"
            />
          </Form.Item>
          <Form.Item
            dependencies={['password']}
            label="确认密码"
            name="confirmPassword"
            rules={[
              { required: true, message: '请再次输入密码' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('password') === value) {
                    return Promise.resolve()
                  }
                  return Promise.reject(
                    new Error('两次输入的密码不一致'),
                  )
                },
              }),
            ]}
          >
            <Input.Password
              autoComplete="new-password"
              prefix={<LockOutlined />}
              placeholder="再次输入密码"
            />
          </Form.Item>
          <Button
            block
            htmlType="submit"
            loading={submitting}
            size="large"
            type="primary"
          >
            注册并登录
          </Button>
        </Form>
        <Paragraph style={{ margin: '18px 0 0', textAlign: 'center' }}>
          已有账号？
          <Link state={location.state} to="/login">
            返回登录
          </Link>
        </Paragraph>
      </Card>
    </AuthPageLayout>
  )
}

export default RegisterPage
