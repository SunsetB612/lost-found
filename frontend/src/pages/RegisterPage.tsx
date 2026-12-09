import { LockOutlined, SmileOutlined, UserOutlined } from '@ant-design/icons'
import { Alert, App, Button, Card, Form, Input, Typography } from 'antd'
import { Link } from 'react-router-dom'

const { Paragraph, Title } = Typography

function RegisterPage() {
  const { message } = App.useApp()

  return (
    <div className="auth-page">
      <Card className="auth-card">
        <Title className="auth-title" level={2}>
          创建账号
        </Title>
        <Paragraph className="auth-subtitle">
          一个账号既可以发布失物，也可以发布招领
        </Paragraph>
        <Alert
          showIcon
          message="注册接口将在下一阶段接入"
          style={{ marginBottom: 20 }}
          type="info"
        />
        <Form
          layout="vertical"
          onFinish={() => message.success('注册表单校验通过')}
        >
          <Form.Item
            label="用户名"
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="设置登录用户名" />
          </Form.Item>
          <Form.Item
            label="昵称"
            name="nickname"
            rules={[{ required: true, message: '请输入昵称' }]}
          >
            <Input prefix={<SmileOutlined />} placeholder="其他人看到的名字" />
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
          <Button block htmlType="submit" size="large" type="primary">
            注册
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
