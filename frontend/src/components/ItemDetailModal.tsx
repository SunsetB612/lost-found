import {
  AimOutlined,
  EditOutlined,
  EnvironmentOutlined,
  InboxOutlined,
  LeftOutlined,
  RightOutlined,
  SearchOutlined,
  StopOutlined,
} from '@ant-design/icons'
import {
  Alert,
  App,
  Avatar,
  Button,
  Image,
  Modal,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth-context'
import ClaimFormModal from './ClaimFormModal'
import {
  categoryLabels,
  statusColors,
  statusLabels,
  typeLabels,
} from '../constants'
import type { ItemDetail, MatchGroup } from '../types'

const { Title } = Typography

interface ItemDetailModalProps {
  itemId: number | null
  onClose: () => void
  onChanged?: () => void
}

function ItemDetailModal({
  itemId,
  onClose,
  onChanged,
}: ItemDetailModalProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { message, modal } = App.useApp()
  const [item, setItem] = useState<ItemDetail | null>(null)
  const [activeImageUrl, setActiveImageUrl] = useState<string | null>(null)
  const [error, setError] = useState<{ id: number; message: string } | null>(
    null,
  )
  const [claimOpen, setClaimOpen] = useState(false)
  const [matchSummary, setMatchSummary] = useState<{
    itemId: number
    count: number
  } | null>(null)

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

  useEffect(() => {
    if (
      !item ||
      !user ||
      item.ownerId !== user.id ||
      item.status !== 'OPEN'
    ) {
      return
    }

    let active = true
    api
      .get<MatchGroup[]>('/matches', {
        params: { ownItemId: item.id },
      })
      .then(({ data }) => {
        if (active) {
          setMatchSummary({
            itemId: item.id,
            count: data.reduce(
              (total, group) => total + group.candidates.length,
              0,
            ),
          })
        }
      })
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [item, user])

  const isOwner = item && user?.id === item.ownerId
  const matchCount =
    item &&
    item.status === 'OPEN' &&
    matchSummary?.itemId === item.id
      ? matchSummary.count
      : 0
  const claimAttemptCount = item?.myClaimAttemptCount ?? 0
  const hasExistingClaim = Boolean(item?.myClaimId)
  const claimLimitReached = claimAttemptCount >= 3
  const currentError =
    error && error.id === itemId ? error.message : null
  const loading =
    itemId !== null && item?.id !== itemId && !currentError
  const imageUrls =
    item?.imageUrls && item.imageUrls.length > 0
      ? item.imageUrls
      : item?.imageUrl
        ? [item.imageUrl]
        : []
  const displayedImageUrl =
    activeImageUrl && imageUrls.includes(activeImageUrl)
      ? activeImageUrl
      : (imageUrls[0] ?? null)
  const activeImageIndex = Math.max(
    0,
    imageUrls.findIndex((imageUrl) => imageUrl === displayedImageUrl),
  )

  const showAdjacentImage = (offset: number) => {
    if (imageUrls.length < 2) {
      return
    }
    const nextIndex =
      (activeImageIndex + offset + imageUrls.length) % imageUrls.length
    setActiveImageUrl(imageUrls[nextIndex])
  }

  const showClaimFeedback = (
    type: 'info' | 'warning',
    content: string,
  ) => {
    message.open({
      content,
      duration: 2,
      key: 'claim-action-feedback',
      type,
    })
  }

  const handleClaimApplication = () => {
    if (!item) {
      return
    }
    if (hasExistingClaim && item.myClaimStatus === 'PENDING') {
      showClaimFeedback('info', '该物品的认领申请正在审核中')
      return
    }
    if (hasExistingClaim && item.myClaimStatus === 'APPROVED') {
      showClaimFeedback('info', '该物品的认领申请已通过')
      return
    }
    if (claimLimitReached) {
      showClaimFeedback('warning', '申请认领次数已达到上限')
      return
    }
    if (item.status !== 'OPEN' && item.status !== 'CLAIMING') {
      showClaimFeedback('warning', '该物品当前不能申请认领')
      return
    }
    setClaimOpen(true)
  }

  const handleClose = () => {
    setClaimOpen(false)
    onClose()
  }

  const closeItem = () => {
    if (!item) {
      return
    }
    modal.confirm({
      title: '确认关闭该信息？',
      content: '关闭后，其他用户将无法查看该信息',
      okText: '确认',
      cancelText: '取消',
      onOk: async () => {
        try {
          const { data } = await api.post<ItemDetail>(
            `/items/${item.id}/close`,
          )
          setItem(data)
          onChanged?.()
          message.success('已关闭')
        } catch (requestError) {
          message.error(getApiErrorMessage(requestError, '关闭失败'))
        }
      },
    })
  }

  const resolveItem = () => {
    if (!item) {
      return
    }
    modal.confirm({
      title: '确认已找回物品？',
      content: '确认后，该帖子将标记为已完成',
      okText: '确认',
      cancelText: '取消',
      onOk: async () => {
        try {
          const { data } = await api.post<ItemDetail>(
            `/items/${item.id}/resolve`,
          )
          setItem(data)
          onChanged?.()
          message.success('已标记为找回')
        } catch (requestError) {
          message.error(getApiErrorMessage(requestError, '操作失败'))
        }
      },
    })
  }

  const reopenItem = () => {
    if (!item) {
      return
    }
    modal.confirm({
      title: '确认恢复该信息？',
      content: '恢复后，其他用户将可以查看该信息',
      okText: '确认',
      cancelText: '取消',
      onOk: async () => {
        try {
          const { data } = await api.post<ItemDetail>(
            `/items/${item.id}/reopen`,
          )
          setItem(data)
          onChanged?.()
          message.success('已恢复展示')
        } catch (requestError) {
          message.error(getApiErrorMessage(requestError, '操作失败'))
        }
      },
    })
  }

  return (
    <>
      <Modal
        centered
        closable={false}
        className="item-detail-modal"
        destroyOnHidden
        footer={null}
        onCancel={handleClose}
        open={itemId !== null}
        width={920}
      >
        {loading ? (
          <div className="detail-modal-loading">
            <Spin size="large" />
          </div>
        ) : currentError ? (
          <Alert message={currentError} showIcon type="error" />
        ) : item ? (
          <>
            <div className="detail-modal-shell">
            <div className="detail-modal-body">
              <div className={`detail-modal-media ${item.type.toLowerCase()}`}>
                <div className="detail-modal-image-wrap">
                  {displayedImageUrl ? (
                    <Image
                      alt={item.title}
                      className="detail-modal-image"
                      preview={{ cover: false }}
                      src={displayedImageUrl}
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
                  {imageUrls.length > 1 && (
                    <>
                      <button
                        aria-label="查看上一张图片"
                        className="detail-image-nav previous"
                        onClick={() => showAdjacentImage(-1)}
                        type="button"
                      >
                        <LeftOutlined />
                      </button>
                      <button
                        aria-label="查看下一张图片"
                        className="detail-image-nav next"
                        onClick={() => showAdjacentImage(1)}
                        type="button"
                      >
                        <RightOutlined />
                      </button>
                      <span className="detail-image-count">
                        {activeImageIndex + 1} / {imageUrls.length}
                      </span>
                    </>
                  )}
                  {imageUrls.length > 1 && (
                    <div className="detail-modal-thumbnails">
                      {imageUrls.map((imageUrl, index) => (
                        <button
                          aria-label={`查看第 ${index + 1} 张图片`}
                          className={
                            imageUrl === displayedImageUrl ? 'active' : ''
                          }
                          key={imageUrl}
                          onClick={() => setActiveImageUrl(imageUrl)}
                          type="button"
                        >
                          <img alt="" src={imageUrl} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="detail-modal-content">
              <div className="detail-modal-heading">
                <div className="detail-modal-owner">
                  <Avatar size={28} src={item.ownerAvatarUrl}>
                    {item.ownerUsername.slice(0, 1).toUpperCase()}
                  </Avatar>
                  <span>{item.ownerUsername}</span>
                </div>
                <Title level={2}>{item.title}</Title>
                <div className="detail-modal-tags">
                  <Space size={8} wrap>
                    <Tag color={item.type === 'LOST' ? 'orange' : 'green'}>
                      {typeLabels[item.type]}
                    </Tag>
                    <Tag color={statusColors[item.status]}>
                      {statusLabels[item.status]}
                    </Tag>
                  </Space>
                </div>
              </div>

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
                {!user &&
                  item.type === 'FOUND' &&
                  (item.status === 'OPEN' ||
                    item.status === 'CLAIMING') && (
                    <Button
                      type="primary"
                      onClick={() => {
                        onClose()
                        navigate('/login', {
                          state: { from: '/' },
                        })
                      }}
                    >
                      登录后申请认领
                    </Button>
                  )}
                {user &&
                  !isOwner &&
                  item.type === 'FOUND' &&
                  hasExistingClaim && (
                    <Button
                      onClick={() => {
                        if (item.myClaimId) {
                          const claimPath = `/claims/${item.myClaimId}`
                          onClose()
                          if (location.pathname !== claimPath) {
                            navigate(claimPath)
                          }
                        }
                      }}
                    >
                      查看认领申请
                    </Button>
                  )}
                {user &&
                  !isOwner &&
                  item.type === 'FOUND' && (
                    <Button
                      type="primary"
                      onClick={handleClaimApplication}
                    >
                      申请认领
                    </Button>
                  )}
                {isOwner && item.status !== 'CLOSED' && (
                  <>
                    {matchCount > 0 && (
                      <Button
                        icon={<AimOutlined />}
                        onClick={() => {
                          onClose()
                          navigate(`/matches?ownItemId=${item.id}`)
                        }}
                      >
                        匹配线索 {matchCount}
                      </Button>
                    )}
                    {item.type === 'LOST' &&
                      item.status === 'OPEN' && (
                        <Button
                          type="primary"
                          onClick={resolveItem}
                        >
                          已找回
                        </Button>
                      )}
                    {item.status === 'OPEN' && (
                      <Button
                        icon={<EditOutlined />}
                        onClick={() => {
                          onClose()
                          navigate(`/items/${item.id}/edit`, {
                            state: {
                              from: `${location.pathname}${location.search}`,
                            },
                          })
                        }}
                      >
                        编辑
                      </Button>
                    )}
                    {item.status !== 'RESOLVED' && (
                      <Button
                        danger
                        icon={<StopOutlined />}
                        onClick={closeItem}
                      >
                        关闭
                      </Button>
                    )}
                  </>
                )}
                {isOwner && item.status === 'CLOSED' && (
                  <Button onClick={reopenItem}>
                    恢复信息
                  </Button>
                )}
              </div>
            </div>
          </div>
          </div>
          </>
        ) : null}
      </Modal>

      {claimOpen && item && (
        <ClaimFormModal
          itemId={item.id}
          itemTitle={item.title}
          onClose={() => setClaimOpen(false)}
          onSubmitted={(claim) => {
            setClaimOpen(false)
            onClose()
            navigate(`/claims/${claim.id}`)
          }}
        />
      )}
    </>
  )
}

export default ItemDetailModal
