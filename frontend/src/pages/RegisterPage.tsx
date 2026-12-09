import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Form, Input, Typography } from 'antd'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth-context'

const { Paragraph, Title } = Typography

interface RegisterValues {
  username: string
  password: string
}

function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    return <Navigate replace to="/" />
  }

  const handleSubmit = async (values: RegisterValues) => {
    setError(null)
    setSubmitting(true)
    try {
      await register(values)
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, '注册失败，请稍后重试'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <Card className="auth-card">
        <Title className="auth-title" level={2}>
          创建账号
        </Title>
        <Paragraph className="auth-subtitle">
          一个账号既可以发布失物，也可以发布招领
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
            rules={[
              { required: true, message: '请输入用户名' },
              { min: 3, message: '用户名至少 3 位' },
              {
                pattern: /^[A-Za-z0-9_]+$/,
                message: '只能包含字母、数字和下划线',
              },
            ]}
          >
            <Input prefix={<UserOutlined />} placeholder="设置登录用户名" />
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
              prefix={<LockOutlined />}
              placeholder="至少 6 位"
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
          已有账号？<Link to="/login">返回登录</Link>
        </Paragraph>
      </Card>
    </div>
  )
}

export default RegisterPage
