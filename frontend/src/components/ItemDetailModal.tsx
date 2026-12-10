import {
  EnvironmentOutlined,
  InboxOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import {
  Alert,
  Button,
  Modal,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth-context'
import {
  categoryLabels,
  statusColors,
  statusLabels,
  typeLabels,
} from '../constants'
import type { ItemDetail } from '../types'

const { Paragraph, Title } = Typography

interface ItemDetailModalProps {
  itemId: number | null
  onClose: () => void
}

function ItemDetailModal({ itemId, onClose }: ItemDetailModalProps) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [item, setItem] = useState<ItemDetail | null>(null)
  const [error, setError] = useState<{ id: number; message: string } | null>(
    null,
  )

  useEffect(() => {
    if (itemId === null) {
      return
    }

    let active = true
    api
      .get<ItemDetail>(`/items/${itemId}`)
      .then(({ data }) => {
        if (active) {
          setItem(data)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError({
            id: itemId,
            message: getApiErrorMessage(requestError, '物品加载失败'),
          })
        }
      })

    return () => {
      active = false
    }
  }, [itemId, user])

  const isOwner = item && user?.username === item.ownerUsername
  const currentError =
    error && error.id === itemId ? error.message : null
  const loading =
    itemId !== null && item?.id !== itemId && !currentError

  return (
    <Modal
      centered
      closable
      className="item-detail-modal"
      destroyOnHidden
      footer={null}
      onCancel={onClose}
      open={itemId !== null}
      width={980}
    >
      {loading ? (
        <div className="detail-modal-loading">
          <Spin size="large" />
        </div>
      ) : currentError ? (
        <Alert message={currentError} showIcon type="error" />
      ) : item ? (
        <div className="detail-modal-body">
          <div className={`detail-modal-media ${item.type.toLowerCase()}`}>
            {item.imageUrl ? (
              <img
                alt={item.title}
                className="detail-modal-image"
                src={item.imageUrl}
              />
            ) : (
              <span className="detail-modal-placeholder">
                {item.type === 'LOST' ? (
                  <SearchOutlined />
                ) : (
                  <InboxOutlined />
                )}
              </span>
            )}
          </div>

          <div className="detail-modal-content">
            <Space size={8}>
              <Tag color={item.type === 'LOST' ? 'orange' : 'green'}>
                {typeLabels[item.type]}
              </Tag>
              <Tag color={statusColors[item.status]}>
                {statusLabels[item.status]}
              </Tag>
            </Space>

            <Title level={2}>{item.title}</Title>
            <Paragraph type="secondary">
              由 {item.ownerUsername} 发布
            </Paragraph>

            <div className="detail-modal-meta">
              <span className="detail-location">
                <EnvironmentOutlined />
                <span>{item.location}</span>
              </span>
              <span>
                {dayjs(item.eventTime).format('YYYY-MM-DD HH:mm')}
              </span>
            </div>

            <div className="detail-modal-fields">
              <div>
                <span>物品类别</span>
                <strong>{categoryLabels[item.category] ?? item.category}</strong>
              </div>
              <div>
                <span>颜色</span>
                <strong>{item.color || '未填写'}</strong>
              </div>
            </div>

            <div className="detail-modal-description">
              <span>物品描述</span>
              <p>{item.description}</p>
            </div>

            {isOwner && item.questions.length > 0 && (
              <div className="owner-questions">
                <strong>仅发布者可见的验证问题</strong>
                <ol>
                  {item.questions.map((question) => (
                    <li key={question}>{question}</li>
                  ))}
                </ol>
              </div>
            )}

            <div className="detail-modal-actions">
              {!isOwner && item.type === 'FOUND' && item.status === 'OPEN' && (
                <Button disabled type="primary">
                  认领功能将在下一阶段开放
                </Button>
              )}
              {isOwner && (
                <Button
                  type="primary"
                  onClick={() => {
                    onClose()
                    navigate(`/items/${item.id}`)
                  }}
                >
                  打开管理详情
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}

export default ItemDetailModal
