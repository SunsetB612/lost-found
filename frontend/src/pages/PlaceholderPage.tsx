import { Card, Empty, Space, Tag, Typography } from 'antd'

const { Paragraph, Title } = Typography

interface PlaceholderPageProps {
  title: string
  description: string
}

function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <Card>
      <Space direction="vertical" size={20} style={{ width: '100%' }}>
        <Tag color="blue">功能建设中</Tag>
        <div>
          <Title level={2}>{title}</Title>
          <Paragraph type="secondary">{description}</Paragraph>
        </div>
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
      </Space>
    </Card>
  )
}

export default PlaceholderPage
