import { ArrowLeftOutlined } from '@ant-design/icons'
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
import { useNavigate, useParams } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth-context'
import { claimStatusColors, claimStatusLabels } from '../constants'
import type { Claim } from '../types'

const { Paragraph, Title } = Typography

function ClaimDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { message, modal } = App.useApp()
  const [claim, setClaim] = useState<Claim | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [acting, setActing] = useState(false)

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

  const isOwner = user?.username === claim.ownerUsername
  const isClaimant = user?.username === claim.claimantUsername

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

      <div className="claim-detail-heading">
        <div>
          <Tag color={claimStatusColors[claim.status]}>
            {claimStatusLabels[claim.status]}
          </Tag>
          <Title level={1}>{claim.itemTitle}</Title>
          <Paragraph type="secondary">
            申请人 {claim.claimantUsername} · 发布者 {claim.ownerUsername}
          </Paragraph>
        </div>
      </div>

      <div className="claim-detail-grid">
        <Card title="认领答案">
          {claim.answers.map((answer) => (
            <div className="claim-answer" key={answer.questionId}>
              <strong>{answer.questionText}</strong>
              <p>{answer.answerText}</p>
            </div>
          ))}

          <Descriptions column={1} style={{ marginTop: 20 }}>
            <Descriptions.Item label="补充说明">
              {claim.note || '无'}
            </Descriptions.Item>
            <Descriptions.Item label="提交时间">
              {dayjs(claim.createdAt).format('YYYY-MM-DD HH:mm')}
            </Descriptions.Item>
            {claim.reviewedAt && (
              <Descriptions.Item label="处理时间">
                {dayjs(claim.reviewedAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
            )}
            {claim.rejectReason && (
              <Descriptions.Item label="拒绝原因">
                {claim.rejectReason}
              </Descriptions.Item>
            )}
          </Descriptions>
        </Card>

        <Card title="处理进度" className="claim-action-card">
          <Paragraph>
            当前状态：
            <Tag color={claimStatusColors[claim.status]}>
              {claimStatusLabels[claim.status]}
            </Tag>
          </Paragraph>

          {claim.status === 'PENDING' && isOwner && (
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button
                block
                loading={acting}
                type="primary"
                onClick={() =>
                  modal.confirm({
                    title: '通过这份认领申请？',
                    content: '通过后，其他待处理申请会被自动拒绝。',
                    okText: '确认通过',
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
                    okText: '确认拒绝',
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
            <Button
              block
              danger
              loading={acting}
              onClick={() =>
                modal.confirm({
                  title: '取消认领申请？',
                  okText: '确认取消',
                  cancelText: '返回',
                  onOk: () => act('cancel'),
                })
              }
            >
              取消申请
            </Button>
          )}

          {claim.status === 'APPROVED' && (
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              <Alert
                message="认领已通过"
                description="双方可以进入站内消息约定归还方式。"
                showIcon
                type="success"
              />
              <Button
                block
                type="primary"
                onClick={() => navigate(`/messages?claimId=${claim.id}`)}
              >
                进入消息
              </Button>
            </Space>
          )}
          {claim.status === 'REJECTED' && (
            <Alert
              message="认领未通过"
              description={claim.rejectReason || '发布者拒绝了本次申请。'}
              showIcon
              type="error"
            />
          )}
          {claim.status === 'CANCELLED' && (
            <Alert message="认领申请已取消" showIcon type="info" />
          )}
        </Card>
      </div>
    </>
  )
}

export default ClaimDetailPage
