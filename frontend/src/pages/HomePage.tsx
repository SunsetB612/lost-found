import {
  MessageOutlined,
  SearchOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import {
  Button,
  Card,
  Col,
  Empty,
  Input,
  Row,
  Select,
  Space,
  Typography,
} from 'antd'
import { useNavigate } from 'react-router-dom'

const { Paragraph, Text, Title } = Typography

const features = [
  {
    icon: <ThunderboltOutlined />,
    title: '多维度智能匹配',
    description: '综合类别、颜色、地点、时间和描述，主动发现潜在线索。',
  },
  {
    icon: <SafetyCertificateOutlined />,
    title: '隐私验证',
    description: '公开信息保持脱敏，认领者需要通过物品特征验证。',
  },
  {
    icon: <MessageOutlined />,
    title: '安全沟通',
    description: '认领通过后开放站内消息，避免公开手机号等联系方式。',
  },
]

function HomePage() {
  const navigate = useNavigate()

  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <div className="hero-kicker">Campus Lost & Found</div>
          <h1>让丢失的物品更快回家</h1>
          <Paragraph>
            分别发布失物和招领信息，系统自动计算匹配分数，
            再通过特征验证确认真正的主人。
          </Paragraph>
          <div className="hero-actions">
            <Button
              size="large"
              type="primary"
              onClick={() => navigate('/items/new?type=LOST')}
            >
              我丢了东西
            </Button>
            <Button
              ghost
              size="large"
              onClick={() => navigate('/items/new?type=FOUND')}
            >
              我捡到了东西
            </Button>
          </div>
        </div>
      </section>

      <section className="section">
        <Card>
          <Space wrap size={12}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索物品名称或描述"
              style={{ width: 300 }}
            />
            <Select
              defaultValue="ALL"
              options={[
                { value: 'ALL', label: '全部类型' },
                { value: 'LOST', label: '失物' },
                { value: 'FOUND', label: '招领' },
              ]}
              style={{ width: 140 }}
            />
            <Select
              defaultValue="ALL"
              options={[
                { value: 'ALL', label: '全部类别' },
                { value: 'ELECTRONICS', label: '电子设备' },
                { value: 'CARD', label: '证件卡类' },
                { value: 'BOOKS', label: '书籍资料' },
                { value: 'CLOTHING', label: '衣物配饰' },
                { value: 'OTHER', label: '其他' },
              ]}
              style={{ width: 150 }}
            />
            <Button type="primary">搜索</Button>
          </Space>
        </Card>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <Title level={2}>最新信息</Title>
            <Text type="secondary">查看校园中最近发布的失物与招领</Text>
          </div>
        </div>
        <Card>
          <Empty
            description="还没有物品信息，发布第一条失物或招领吧"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          >
            <Button type="primary" onClick={() => navigate('/items/new')}>
              发布信息
            </Button>
          </Empty>
        </Card>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <Title level={2}>平台如何帮助你</Title>
            <Text type="secondary">从发布线索到安全归还的完整闭环</Text>
          </div>
        </div>
        <Row gutter={[18, 18]}>
          {features.map((feature) => (
            <Col key={feature.title} md={8} xs={24}>
              <Card className="feature-card">
                <div className="feature-icon">{feature.icon}</div>
                <Title level={4}>{feature.title}</Title>
                <Paragraph type="secondary">{feature.description}</Paragraph>
              </Card>
            </Col>
          ))}
        </Row>
      </section>
    </>
  )
}

export default HomePage
