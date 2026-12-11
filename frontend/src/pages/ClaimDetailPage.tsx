import {
  ArrowLeftOutlined,
  CheckOutlined,
  EyeOutlined,
  FileTextOutlined,
} from '@ant-design/icons'
import {
  Alert,
  App,
  Button,
  Card,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth-context'
import ClaimFormModal from '../components/ClaimFormModal'
import ItemDetailModal from '../components/ItemDetailModal'
import { claimStatusColors, claimStatusLabels } from '../constants'
import type { Claim } from '../types'

const { Title } = Typography

function ClaimDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { message, modal } = App.useApp()
  const [claim, setClaim] = useState<Claim | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [acting, setActing] = useState(false)
  const [editing, setEditing] = useState(false)
  const [reapplying, setReapplying] = useState(false)
  const [viewingItemId, setViewingItemId] = useState<number | null>(null)

  const loadClaim = () => {
    setLoading(true)
    setError(null)
    api
      .get<Claim>(`/claims/${id}`)
      .then(({ data }) => setClaim(data))
      .catch((requestError) =>
        setError(getApiErrorMessage(requestError, '认领详情加载失败')),
      )
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    let active = true
    api
      .get<Claim>(`/claims/${id}`)
      .then(({ data }) => {
        if (active) {
          setClaim(data)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getApiErrorMessage(requestError, '认领详情加载失败'))
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [id])

  const act = async (
    action: 'approve' | 'reject' | 'cancel',
    reason?: string,
  ) => {
    if (!claim) {
      return
    }
    setActing(true)
    try {
      await api.post(`/claims/${claim.id}/${action}`, reason ? { reason } : {})
      message.success(
        action === 'approve'
          ? '认领申请已通过'
          : action === 'reject'
            ? '认领申请已拒绝'
            : '认领申请已取消',
      )
      loadClaim()
    } catch (requestError) {
      message.error(getApiErrorMessage(requestError, '操作失败'))
    } finally {
      setActing(false)
    }
  }

  const startReapplication = () => {
    if (!claim) {
      return
    }
    if (!claim.canRetry) {
      message.open({
        content: '申请认领次数已达到上限',
        duration: 2,
        key: 'claim-reapply-limit',
        type: 'warning',
      })
      return
    }
    setReapplying(true)
  }

  if (loading) {
    return (
      <div className="loading-panel">
        <Spin size="large" />
      </div>
    )
  }

  if (error || !claim) {
    return (
      <Card>
        <Alert message={error ?? '认领申请不存在'} showIcon type="error" />
        <Button style={{ marginTop: 16 }} onClick={() => navigate(-1)}>
          返回
        </Button>
      </Card>
    )
  }

  const isOwner = user?.id === claim.ownerId
  const isClaimant = user?.id === claim.claimantId
  const actionCardTitle =
    claim.status === 'PENDING'
      ? isOwner
        ? '申请审核'
        : '申请操作'
      : '处理结果'

  return (
    <>
      <Button
        className="back-link"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate(-1)}
        type="link"
      >
        返回
      </Button>

      <Card className="claim-summary-card">
        <div className="claim-summary-main">
          <div className="claim-summary-thumbnail">
            {claim.itemImageUrl ? (
              <img alt="" src={claim.itemImageUrl} />
            ) : (
              <FileTextOutlined />
            )}
          </div>
          <div className="claim-summary-copy">
            <div className="claim-summary-title-row">
              <Title className="claim-summary-title" level={1}>
                {claim.itemTitle}
              </Title>
              <Tag color={claimStatusColors[claim.status]}>
                {claimStatusLabels[claim.status]}
              </Tag>
            </div>
            <div className="claim-summary-meta">
              <span>
                物品发布者 <strong>{claim.ownerUsername}</strong>
              </span>
              <span>
                提交于 {dayjs(claim.createdAt).format('YYYY-MM-DD HH:mm')}
              </span>
              {claim.reviewedAt && (
                <span>
                  处理于 {dayjs(claim.reviewedAt).format('YYYY-MM-DD HH:mm')}
                </span>
              )}
            </div>
          </div>
          <Button
            className="claim-summary-action"
            icon={<EyeOutlined />}
            onClick={() => setViewingItemId(claim.itemId)}
          >
            查看物品
          </Button>
        </div>
      </Card>

      <div className="claim-detail-grid">
        <Card className="claim-answer-card" title="认领答案">
          {claim.answers.map((answer) => (
            <div className="claim-answer" key={answer.questionId}>
              <strong>{answer.questionText}</strong>
              <p>{answer.answerText}</p>
            </div>
          ))}

          <div className="claim-answer claim-note-answer">
            <strong>补充说明</strong>
            <p>{claim.note || '无'}</p>
          </div>
        </Card>

        <Card
          title={actionCardTitle}
          className={`claim-action-card ${claim.status.toLowerCase()}`}
        >
          {claim.status === 'PENDING' && (
            <div className="claim-review-steps">
              <div className="claim-review-step completed">
                <span className="claim-review-dot">1</span>
                <div>
                  <div className="claim-review-title-row">
                    <strong>申请已提交</strong>
                    <CheckOutlined
                      aria-label="已完成"
                      className="claim-review-check"
                    />
                  </div>
                  <span>
                    {isOwner ? '已收到认领申请' : '等待发布者查看'}
                  </span>
                </div>
              </div>
              <div className="claim-review-step current">
                <span className="claim-review-dot">2</span>
                <div>
                  <div className="claim-review-title-row">
                    <strong>
                      {isOwner ? '审核认领答案' : '等待审核'}
                    </strong>
                  </div>
                  <span>
                    {isOwner
                      ? '核对物品特征后选择处理结果'
                      : '发布者正在确认物品归属'}
                  </span>
                </div>
              </div>
              <div className="claim-review-step">
                <span className="claim-review-dot">3</span>
                <div>
                  <div className="claim-review-title-row">
                    <strong>沟通归还</strong>
                  </div>
                  <span>审核通过后开启站内沟通</span>
                </div>
              </div>
            </div>
          )}
          {claim.status === 'APPROVED' && (
            <div className="claim-review-steps">
              <div className="claim-review-step completed">
                <span className="claim-review-dot">1</span>
                <div>
                  <div className="claim-review-title-row">
                    <strong>申请已提交</strong>
                    <CheckOutlined
                      aria-label="已完成"
                      className="claim-review-check"
                    />
                  </div>
                  <span>认领申请已送达发布者</span>
                </div>
              </div>
              <div className="claim-review-step completed">
                <span className="claim-review-dot">2</span>
                <div>
                  <div className="claim-review-title-row">
                    <strong>审核通过</strong>
                    <CheckOutlined
                      aria-label="已完成"
                      className="claim-review-check"
                    />
                  </div>
                  <span>发布者已确认物品归属</span>
                </div>
              </div>
              <div className="claim-review-step current">
                <span className="claim-review-dot">3</span>
                <div>
                  <div className="claim-review-title-row">
                    <strong>进入沟通</strong>
                  </div>
                  <span>通过站内消息约定归还方式</span>
                </div>
              </div>
            </div>
          )}
          {(claim.status === 'REJECTED' ||
            claim.status === 'CANCELLED') && (
            <div className="claim-review-steps">
              <div className="claim-review-step completed">
                <span className="claim-review-dot">1</span>
                <div>
                  <div className="claim-review-title-row">
                    <strong>申请已提交</strong>
                    <CheckOutlined
                      aria-label="已完成"
                      className="claim-review-check"
                    />
                  </div>
                  <span>认领申请已送达发布者</span>
                </div>
              </div>
              <div className="claim-review-step error">
                <span className="claim-review-dot">2</span>
                <div>
                  <div className="claim-review-title-row">
                    <strong>
                      {claim.status === 'REJECTED'
                        ? '审核未通过'
                        : '申请已取消'}
                    </strong>
                  </div>
                  <span>
                    {claim.status === 'REJECTED'
                      ? '本次认领申请已结束'
                      : '认领人主动结束了本次申请'}
                  </span>
                </div>
              </div>
              <div
                className={`claim-review-step${
                  isClaimant && claim.canRetry ? ' current' : ''
                }`}
              >
                <span className="claim-review-dot">3</span>
                <div>
                  <div className="claim-review-title-row">
                    <strong>
                      {isClaimant ? '重新申请' : '流程结束'}
                    </strong>
                  </div>
                  <span>
                    {isClaimant
                      ? claim.canRetry
                        ? '可在申请次数上限内重新提交'
                        : '申请认领次数已达到上限'
                      : '该认领申请已处理完毕'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {claim.status === 'PENDING' && isOwner && (
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button
                block
                loading={acting}
                type="primary"
                onClick={() =>
                  modal.confirm({
                    title: '通过这份认领申请？',
                    content: '通过后，其他待处理申请会被自动拒绝',
                    okText: '确认',
                    cancelText: '取消',
                    onOk: () => act('approve'),
                  })
                }
              >
                通过认领
              </Button>
              <Button
                block
                danger
                loading={acting}
                onClick={() =>
                  modal.confirm({
                    title: '拒绝这份认领申请？',
                    okText: '确认',
                    cancelText: '取消',
                    onOk: () => act('reject', '特征验证未通过'),
                  })
                }
              >
                拒绝认领
              </Button>
            </Space>
          )}
          {claim.status === 'PENDING' && isClaimant && (
            <Space direction="vertical" size={10} style={{ width: '100%' }}>
              <Button
                block
                ghost
                type="primary"
                onClick={() => setEditing(true)}
              >
                修改申请
              </Button>
              <Button
                block
                danger
                loading={acting}
                onClick={() =>
                  modal.confirm({
                    title: '取消认领申请？',
                    okText: '确认',
                    cancelText: '返回',
                    onOk: () => act('cancel'),
                  })
                }
              >
                取消申请
              </Button>
            </Space>
          )}
          {claim.status === 'APPROVED' && (
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              <Alert
                message="认领已通过"
                showIcon
                type="success"
              />
              <Button
                block
                type="primary"
                onClick={() => navigate(`/messages?claimId=${claim.id}`)}
              >
                进入沟通
              </Button>
            </Space>
          )}
          {claim.status === 'REJECTED' && (
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Alert message="认领申请未通过" showIcon type="error" />
              {isClaimant && (
                <Button
                  block
                  ghost
                  type="primary"
                  onClick={startReapplication}
                >
                  重新申请
                </Button>
              )}
            </Space>
          )}
          {claim.status === 'CANCELLED' && (
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Alert message="认领申请已取消" showIcon type="info" />
              {isClaimant && (
                <Button
                  block
                  ghost
                  type="primary"
                  onClick={startReapplication}
                >
                  重新申请
                </Button>
              )}
            </Space>
          )}
        </Card>
      </div>

      {editing && (
        <ClaimFormModal
          claim={claim}
          itemId={claim.itemId}
          itemTitle={claim.itemTitle}
          onClose={() => setEditing(false)}
          onSubmitted={(updatedClaim) => {
            setClaim(updatedClaim)
            setEditing(false)
          }}
        />
      )}

      {reapplying && (
        <ClaimFormModal
          itemId={claim.itemId}
          itemTitle={claim.itemTitle}
          onClose={() => setReapplying(false)}
          onSubmitted={(newClaim) => {
            setReapplying(false)
            navigate(`/claims/${newClaim.id}`, { replace: true })
          }}
        />
      )}

      <ItemDetailModal
        itemId={viewingItemId}
        onClose={() => setViewingItemId(null)}
      />
    </>
  )
}

export default ClaimDetailPage
