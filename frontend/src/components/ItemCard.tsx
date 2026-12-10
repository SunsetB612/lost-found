import {
  EnvironmentOutlined,
  InboxOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import { Card, Space, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  categoryLabels,
  statusColors,
  statusLabels,
  typeLabels,
} from '../constants'
import type { ItemSummary } from '../types'

const { Paragraph, Text, Title } = Typography

interface ItemCardProps {
  item: ItemSummary
  action?: ReactNode
  onSelect?: (itemId: number) => void
}

function ItemCard({ item, action, onSelect }: ItemCardProps) {
  const navigate = useNavigate()

  const openItem = () => {
    if (onSelect) {
      onSelect(item.id)
      return
    }
    navigate(`/items/${item.id}`)
  }

  return (
    <Card
      className="item-card"
      hoverable
      onClick={openItem}
    >
      <div className={`item-cover ${item.type.toLowerCase()}`}>
        {item.imageUrl ? (
          <img alt={item.title} src={item.imageUrl} />
        ) : (
          <span className="item-cover-icon">
            {item.type === 'LOST' ? <SearchOutlined /> : <InboxOutlined />}
          </span>
        )}
        <Tag
          className="item-type-tag"
          color={item.type === 'LOST' ? 'orange' : 'green'}
        >
          {typeLabels[item.type]}
        </Tag>
      </div>

      <div className="item-card-body">
        <div className="item-card-heading">
          <Title ellipsis={{ rows: 1 }} level={4}>
            {item.title}
          </Title>
          <Tag color={statusColors[item.status]}>{statusLabels[item.status]}</Tag>
        </div>
        <Paragraph
          className="item-description"
          ellipsis={{ rows: 2 }}
          type="secondary"
        >
          {item.description}
        </Paragraph>
        <Text className="item-meta" type="secondary">
          <EnvironmentOutlined /> {item.location}
        </Text>
        <Text className="item-meta" type="secondary">
          {dayjs(item.eventTime).format('YYYY-MM-DD HH:mm')}
        </Text>
        <div className="item-card-foot">
          <Space size={8}>
            <Tag>{categoryLabels[item.category] ?? item.category}</Tag>
            {item.color && <Tag>{item.color}</Tag>}
          </Space>
          {action && (
            <div onClick={(event) => event.stopPropagation()}>{action}</div>
          )}
        </div>
      </div>
    </Card>
  )
}

export default ItemCard
