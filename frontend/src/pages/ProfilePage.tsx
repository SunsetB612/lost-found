import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  InboxOutlined,
  SendOutlined,
  SyncOutlined,
} from '@ant-design/icons'
import {
  Alert,
  Avatar,
  Card,
  Col,
  Collapse,
  Empty,
  Row,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import ItemCard from '../components/ItemCard'
import ItemDetailModal from '../components/ItemDetailModal'
import { claimStatusColors, claimStatusLabels } from '../constants'
import type { Claim, ItemDetail, ProfileData } from '../types'

const { Text, Title } = Typography

type MetricTone = 'blue' | 'orange' | 'green' | 'cyan' | 'purple'

interface ProfileMetricProps {
  icon: ReactNode
  title: string
  value: number
  tone: MetricTone
}

function ProfileMetric({ icon, title, value, tone }: ProfileMetricProps) {
  return (
    <div className="profile-metric">
      <span className={`profile-metric-icon ${tone}`}>{icon}</span>
      <div>
        <span className="profile-metric-title">{title}</span>
        <strong>{value}</strong>
      </div>
    </div>
  )
}

function ProfilePage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [items, setItems] = useState<ItemDetail[]>([])
  const [submittedClaims, setSubmittedClaims] = useState<Claim[]>([])
  const [receivedClaims, setReceivedClaims] = useState<Claim[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true

    Promise.all([
      api.get<ProfileData>('/profile'),
      api.get<ItemDetail[]>('/items/mine'),
      api.get<Claim[]>('/claims/mine'),
      api.get<Claim[]>('/claims/received'),
    ])
      .then(
        ([
          profileResponse,
          itemsResponse,
          submittedResponse,
          receivedResponse,
        ]) => {
          if (active) {
            setProfile(profileResponse.data)
            setItems(itemsResponse.data)
            setSubmittedClaims(submittedResponse.data)
            setReceivedClaims(receivedResponse.data)
          }
        },
      )
      .catch((requestError) => {
        if (active) {
          setError(getApiErrorMessage(requestError, '个人中心加载失败'))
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
  }, [refreshKey])

  return (
    <>
      {error && <Alert message={error} showIcon type="error" />}

      {loading ? (
        <div className="loading-panel">
          <Spin size="large" />
        </div>
      ) : profile ? (
        <>
          <Row gutter={[16, 16]} align="stretch">
            <Col lg={7} md={8} xs={24}>
              <Card className="profile-summary-card">
                <div className="profile-header">
                  <Avatar size={64} src={profile.avatarUrl}>
                    {profile.username.slice(0, 1).toUpperCase()}
                  </Avatar>
                  <div className="profile-copy">
                    <Title level={2}>{profile.username}</Title>
                    <Space size={8} wrap>
                      <Tag
                        color={
                          profile.status === 'ACTIVE' ? 'green' : 'red'
                        }
                      >
                        {profile.status === 'ACTIVE' ? '账号正常' : '账号已禁用'}
                      </Tag>
                      <Text type="secondary">
                        加入于 {dayjs(profile.createdAt).format('YYYY-MM-DD')}
                      </Text>
                    </Space>
                  </div>
                </div>
              </Card>
            </Col>

            <Col lg={17} md={16} xs={24}>
              <Card className="profile-overview-card" title="数据概况">
                <div className="profile-metrics-section">
                  <div className="profile-metrics-title">发布数据</div>
                  <div className="profile-metric-grid publishing">
                    <ProfileMetric
                      icon={<FileTextOutlined />}
                      title="发布总数"
                      tone="blue"
                      value={profile.publishedItems}
                    />
                    <ProfileMetric
                      icon={<InboxOutlined />}
                      title="遗失信息"
                      tone="orange"
                      value={profile.lostItems}
                    />
                    <ProfileMetric
                      icon={<InboxOutlined />}
                      title="招领信息"
                      tone="green"
                      value={profile.foundItems}
                    />
                    <ProfileMetric
                      icon={<ClockCircleOutlined />}
                      title="进行中"
                      tone="cyan"
                      value={profile.activeItems}
                    />
                    <ProfileMetric
                      icon={<CheckCircleOutlined />}
                      title="已完成"
                      tone="green"
                      value={profile.resolvedItems}
                    />
                  </div>
                </div>

                <div className="profile-metrics-section">
                  <div className="profile-metrics-title">认领数据</div>
                  <div className="profile-metric-grid claims">
                    <ProfileMetric
                      icon={<SyncOutlined />}
                      title="待处理申请"
                      tone="orange"
                      value={
                        profile.pendingSubmittedClaims +
                        profile.pendingReceivedClaims
                      }
                    />
                    <ProfileMetric
                      icon={<SendOutlined />}
                      title="我申请的认领"
                      tone="blue"
                      value={profile.submittedClaims}
                    />
                    <ProfileMetric
                      icon={<CheckCircleOutlined />}
                      title="已通过的认领"
                      tone="green"
                      value={profile.approvedClaims}
                    />
                    <ProfileMetric
                      icon={<InboxOutlined />}
                      title="收到的申请"
                      tone="purple"
                      value={profile.receivedClaims}
                    />
                  </div>
                </div>
              </Card>
            </Col>
          </Row>

          <Collapse
            className="profile-collapse"
            defaultActiveKey={['items']}
            items={[
              {
                key: 'items',
                label: (
                  <span className="profile-section-label">
                    我的发布
                    <Tag>{items.length}</Tag>
                  </span>
                ),
                children:
                  items.length > 0 ? (
                    <Row gutter={[16, 16]}>
                      {items.map((item) => (
                        <Col
                          key={item.id}
                          lg={6}
                          md={8}
                          sm={12}
                          xs={24}
                        >
                          <ItemCard
                            item={item}
                            onSelect={setSelectedItemId}
                          />
                        </Col>
                      ))}
                    </Row>
                  ) : (
                    <Empty
                      description="还没有发布信息"
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                    />
                  ),
              },
              {
                key: 'claims',
                label: (
                  <span className="profile-section-label">
                    我发起的认领
                    <Tag>{submittedClaims.length}</Tag>
                  </span>
                ),
                children: (
                  <ClaimRows
                    claims={submittedClaims}
                    emptyText="还没有发起过认领"
                    mode="mine"
                    onOpen={(claimId) => navigate(`/claims/${claimId}`)}
                  />
                ),
              },
              {
                key: 'received',
                label: (
                  <span className="profile-section-label">
                    收到的申请
                    <Tag>{receivedClaims.length}</Tag>
                  </span>
                ),
                children: (
                  <ClaimRows
                    claims={receivedClaims}
                    emptyText="暂时没有收到认领申请"
                    mode="received"
                    onOpen={(claimId) => navigate(`/claims/${claimId}`)}
                  />
                ),
              },
            ]}
          />
        </>
      ) : null}

      <ItemDetailModal
        itemId={selectedItemId}
        onChanged={() => {
          setLoading(true)
          setError(null)
          setRefreshKey((value) => value + 1)
        }}
        onClose={() => setSelectedItemId(null)}
      />
    </>
  )
}

interface ClaimRowsProps {
  claims: Claim[]
  mode: 'mine' | 'received'
  emptyText: string
  onOpen: (claimId: number) => void
}

function ClaimRows({
  claims,
  mode,
  emptyText,
  onOpen,
}: ClaimRowsProps) {
  if (claims.length === 0) {
    return (
      <Empty
        description={emptyText}
        image={Empty.PRESENTED_IMAGE_SIMPLE}
      />
    )
  }

  return (
    <div className="profile-claim-list">
      {claims.map((claim) => (
        <Card
          className="claim-row-card"
          hoverable
          key={claim.id}
          onClick={() => onOpen(claim.id)}
        >
          <div className="claim-row-main">
            <div>
              <h3>{claim.itemTitle}</h3>
              <p>
                {mode === 'mine'
                  ? `发布者：${claim.ownerUsername}`
                  : `申请人：${claim.claimantUsername}`}
                <span> · </span>
                {dayjs(claim.createdAt).format('YYYY-MM-DD HH:mm')}
              </p>
              {claim.note && (
                <div className="claim-note">{claim.note}</div>
              )}
            </div>
            <Tag color={claimStatusColors[claim.status]}>
              {claimStatusLabels[claim.status]}
            </Tag>
          </div>
        </Card>
      ))}
    </div>
  )
}

export default ProfilePage
