import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { Alert, App, Button, Card, Form, Input, Typography } from 'antd'
import { Link } from 'react-router-dom'

const { Paragraph, Title } = Typography

function LoginPage() {
  const { message } = App.useApp()

  return (
    <div className="auth-page">
      <Card className="auth-card">
        <Title className="auth-title" level={2}>
          登录
        </Title>
        <Paragraph className="auth-subtitle">
          登录后可以发布和匹配失物信息
        </Paragraph>
        <Alert
          showIcon
          message="登录接口将在下一阶段接入"
          style={{ marginBottom: 20 }}
          type="info"
        />
        <Form
          layout="vertical"
          onFinish={() => message.success('登录表单校验通过')}
        >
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
          <Button block htmlType="submit" size="large" type="primary">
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
