import {
  ArrowLeftOutlined,
  EditOutlined,
  EnvironmentOutlined,
} from '@ant-design/icons'
import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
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

function ItemDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { message, modal } = App.useApp()
  const [item, setItem] = useState<ItemDetail | null>(null)
  const [error, setError] = useState<{ id: string; message: string } | null>(
    null,
  )

  useEffect(() => {
    let active = true

    api
      .get<ItemDetail>(`/items/${id}`)
      .then(({ data }) => {
        if (active) {
          setItem(data)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError({
            id: id ?? '',
            message: getApiErrorMessage(requestError, '物品加载失败'),
          })
        }
      })

    return () => {
      active = false
    }
  }, [id, user])

  const currentError = error && error.id === id ? error.message : null
  const loading = item?.id !== Number(id) && !currentError

  if (loading) {
    return (
      <div className="loading-panel">
        <Spin size="large" />
      </div>
    )
  }

  if (currentError || !item) {
    return (
      <Card>
        <Alert message={currentError ?? '物品不存在'} showIcon type="error" />
        <Button style={{ marginTop: 16 }} onClick={() => navigate('/')}>
          返回首页
        </Button>
      </Card>
    )
  }

  const isOwner = user?.username === item.ownerUsername
  const showClaimPanel =
    !isOwner && item.type === 'FOUND' && item.status === 'OPEN'
  const showOwnerQuestionPanel =
    isOwner && item.type === 'FOUND' && item.questions.length > 0
  const showSidePanel = showClaimPanel || showOwnerQuestionPanel

  const closeItem = () => {
    modal.confirm({
      title: '关闭这条发布？',
      content: '关闭后将不再展示在默认的进行中列表中。',
      okText: '确认关闭',
      cancelText: '取消',
      onOk: async () => {
        try {
          const { data } = await api.post<ItemDetail>(`/items/${item.id}/close`)
          setItem(data)
          message.success('已关闭')
        } catch (requestError) {
          message.error(getApiErrorMessage(requestError, '关闭失败'))
        }
      },
    })
  }

  return (
    <>
      <Link className="back-link" to="/">
        <ArrowLeftOutlined /> 返回广场
      </Link>

      <div className="detail-page-heading">
        <div>
          <Space size={8}>
            <Tag color={item.type === 'LOST' ? 'orange' : 'green'}>
              {typeLabels[item.type]}
            </Tag>
            <Tag color={statusColors[item.status]}>
              {statusLabels[item.status]}
            </Tag>
          </Space>
          <Title level={1}>{item.title}</Title>
          <Paragraph type="secondary">
            由 {item.ownerUsername} 发布
          </Paragraph>
        </div>
        {isOwner && item.status !== 'CLOSED' && (
          <Space>
            <Button
              icon={<EditOutlined />}
              onClick={() => navigate(`/items/${item.id}/edit`)}
            >
              编辑
            </Button>
            <Button danger onClick={closeItem}>
              关闭帖子
            </Button>
          </Space>
        )}
      </div>

      <div
        className={`detail-layout${showSidePanel ? '' : ' detail-layout-single'}`}
      >
        <Card className="detail-main-card">
          <div className="detail-media">
            {item.imageUrl ? (
              <img
                alt={item.title}
                className="detail-image"
                src={item.imageUrl}
              />
            ) : (
              <div
                className={`detail-image-placeholder ${item.type.toLowerCase()}`}
              >
                <span>{typeLabels[item.type]}</span>
              </div>
            )}
          </div>

          <div className="detail-info">
            <Descriptions column={1} size="middle">
              <Descriptions.Item label="物品类别">
                {categoryLabels[item.category] ?? item.category}
              </Descriptions.Item>
              <Descriptions.Item label="颜色">
                {item.color || '未填写'}
              </Descriptions.Item>
              <Descriptions.Item label="地点">
                <span className="detail-location">
                  <EnvironmentOutlined />
                  <span>{item.location}</span>
                </span>
              </Descriptions.Item>
              <Descriptions.Item
                label={item.type === 'LOST' ? '丢失时间' : '拾取时间'}
              >
                {dayjs(item.eventTime).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="公开描述">
                {item.description}
              </Descriptions.Item>
            </Descriptions>
          </div>
        </Card>

        {showSidePanel && (
          <Card
            className="detail-side-card"
            title={showClaimPanel ? '申请认领' : '认领验证问题'}
          >
            {showClaimPanel && (
              <>
                <Paragraph type="secondary">
                  这件物品正在寻找失主。认领开放后，需要先回答发布者设置的验证问题。
                </Paragraph>
                <Button block disabled type="primary">
                  认领功能将在下一阶段开放
                </Button>
              </>
            )}

            {showOwnerQuestionPanel && (
            <div className="owner-questions">
              <strong>仅发布者可见</strong>
              <ol>
                {item.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ol>
            </div>
            )}
          </Card>
        )}
      </div>
    </>
  )
}

export default ItemDetailPage
