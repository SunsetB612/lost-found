import {
  ArrowRightOutlined,
  CameraOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  EditOutlined,
  FileTextOutlined,
  InboxOutlined,
  LoadingOutlined,
} from '@ant-design/icons'
import {
  Alert,
  App as AntApp,
  Avatar,
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  Modal,
  Row,
  Segmented,
  Spin,
  Tag,
  Typography,
} from 'antd'
import dayjs from 'dayjs'
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth-context'
import ItemCard from '../components/ItemCard'
import ItemDetailModal from '../components/ItemDetailModal'
import { claimStatusColors, claimStatusLabels } from '../constants'
import type { Claim, ItemDetail, ProfileData } from '../types'

const { Title } = Typography

type MetricTone = 'blue' | 'orange' | 'green' | 'cyan' | 'purple'
type ProfileSection = 'items' | 'claims' | 'received'

interface UsernameFormValues {
  username: string
}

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
  const [searchParams, setSearchParams] = useSearchParams()
  const { refresh } = useAuth()
  const { message } = AntApp.useApp()
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [items, setItems] = useState<ItemDetail[]>([])
  const [submittedClaims, setSubmittedClaims] = useState<Claim[]>([])
  const [receivedClaims, setReceivedClaims] = useState<Claim[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [usernameModalOpen, setUsernameModalOpen] = useState(false)
  const [usernameSaving, setUsernameSaving] = useState(false)
  const [avatarSaving, setAvatarSaving] = useState(false)
  const [usernameForm] = Form.useForm<UsernameFormValues>()
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const sectionParam = searchParams.get('section')
  const activeSection: ProfileSection =
    sectionParam === 'claims' || sectionParam === 'received'
      ? sectionParam
      : 'items'

  const selectSection = (section: ProfileSection) => {
    const nextParams = new URLSearchParams(searchParams)
    if (section === 'items') {
      nextParams.delete('section')
    } else {
      nextParams.set('section', section)
    }
    setSearchParams(nextParams, { replace: true })
  }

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

  const openUsernameEditor = () => {
    usernameForm.resetFields()
    usernameForm.setFieldsValue({ username: profile?.username ?? '' })
    setUsernameModalOpen(true)
  }

  const saveUsername = async ({ username: value }: UsernameFormValues) => {
    const username = value.trim()
    if (username === profile?.username) {
      setUsernameModalOpen(false)
      return
    }

    setUsernameSaving(true)
    try {
      const { data } = await api.put<ProfileData>('/profile/username', {
        username,
      })
      setProfile(data)
      setUsernameModalOpen(false)
      await refresh()
      message.success('用户名已更新')
    } catch (requestError) {
      message.error(getApiErrorMessage(requestError, '用户名修改失败'))
    } finally {
      setUsernameSaving(false)
    }
  }

  const uploadAvatar = async (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      message.error('仅支持 JPG、PNG 和 WebP 图片')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      message.error('头像大小不能超过 5 MB')
      return
    }

    const body = new FormData()
    body.append('avatar', file)
    setAvatarSaving(true)
    try {
      const { data } = await api.post<ProfileData>('/profile/avatar', body, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      setProfile(data)
      await refresh()
      message.success('头像已更新')
    } catch (requestError) {
      message.error(getApiErrorMessage(requestError, '头像上传失败'))
    } finally {
      setAvatarSaving(false)
    }
  }

  const handleAvatarSelection = (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) {
      void uploadAvatar(file)
    }
  }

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
                  <div className="profile-avatar-editor">
                    <Avatar size={72} src={profile.avatarUrl}>
                      {profile.username.slice(0, 1).toUpperCase()}
                    </Avatar>
                    <button
                      aria-label="更换头像"
                      className="profile-avatar-overlay"
                      disabled={avatarSaving}
                      onClick={() => avatarInputRef.current?.click()}
                      type="button"
                    >
                      {avatarSaving ? (
                        <LoadingOutlined spin />
                      ) : (
                        <CameraOutlined />
                      )}
                      <span>{avatarSaving ? '上传中' : '更换头像'}</span>
                    </button>
                    <input
                      accept="image/jpeg,image/png,image/webp"
                      className="profile-avatar-input"
                      onChange={handleAvatarSelection}
                      ref={avatarInputRef}
                      type="file"
                    />
                  </div>
                  <div className="profile-copy">
                    <div className="profile-name-row">
                      <Title level={2}>{profile.username}</Title>
                      <Button
                        aria-label="修改用户名"
                        className="profile-username-edit"
                        icon={<EditOutlined />}
                        onClick={openUsernameEditor}
                        size="small"
                        type="text"
                      />
                    </div>
                    <div className="profile-email-row">
                      <span aria-hidden="true" className="profile-email-emoji">
                        📧
                      </span>
                      <span>{profile.email}</span>
                    </div>
                  </div>
                </div>
              </Card>
            </Col>

            <Col lg={17} md={16} xs={24}>
              <Card className="profile-overview-card">
                <div className="profile-overview-heading">
                  <strong>数据概况</strong>
                </div>
                <div className="profile-metric-grid compact">
                  <ProfileMetric
                    icon={<FileTextOutlined />}
                    title="发布总数"
                    tone="blue"
                    value={profile.publishedItems}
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
                  <ProfileMetric
                    icon={<InboxOutlined />}
                    title="待处理申请"
                    tone="orange"
                    value={
                      profile.pendingSubmittedClaims +
                      profile.pendingReceivedClaims
                    }
                  />
                </div>
              </Card>
            </Col>
          </Row>

          <Card className="profile-content-card">
            <div className="profile-content-switcher">
              <Segmented
                onChange={(value) =>
                  selectSection(value as ProfileSection)
                }
                options={[
                  {
                    value: 'items',
                    label: (
                      <span className="profile-section-label">
                        发布记录
                        <Tag>{items.length}</Tag>
                      </span>
                    ),
                  },
                  {
                    value: 'claims',
                    label: (
                      <span className="profile-section-label">
                        认领记录
                        <Tag>{submittedClaims.length}</Tag>
                      </span>
                    ),
                  },
                  {
                    value: 'received',
                    label: (
                      <span className="profile-section-label">
                        审核记录
                        <Tag>{receivedClaims.length}</Tag>
                      </span>
                    ),
                  },
                ]}
                value={activeSection}
              />
            </div>

            {activeSection === 'items' &&
              (items.length > 0 ? (
                <Row gutter={[16, 16]}>
                  {items.map((item) => (
                    <Col key={item.id} lg={6} md={8} sm={12} xs={24}>
                      <ItemCard
                        item={item}
                        onSelect={setSelectedItemId}
                      />
                    </Col>
                  ))}
                </Row>
              ) : (
                <div className="profile-empty-state">
                  <Empty
                    description="还没有发布信息"
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                  />
                </div>
              ))}

            {activeSection === 'claims' && (
              <ClaimRows
                claims={submittedClaims}
                emptyText="还没有发起认领"
                mode="mine"
                onOpen={(claimId) => navigate(`/claims/${claimId}`)}
              />
            )}

            {activeSection === 'received' && (
              <ClaimRows
                claims={receivedClaims}
                emptyText="还没有收到申请"
                mode="received"
                onOpen={(claimId) => navigate(`/claims/${claimId}`)}
              />
            )}
          </Card>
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

      <Modal
        centered
        destroyOnHidden
        forceRender
        okText="保存"
        cancelText="取消"
        confirmLoading={usernameSaving}
        onCancel={() => setUsernameModalOpen(false)}
        onOk={() => usernameForm.submit()}
        open={usernameModalOpen}
        title="修改用户名"
      >
        <Form
          form={usernameForm}
          layout="vertical"
          onFinish={saveUsername}
        >
          <Form.Item
            name="username"
            rules={[
              {
                validator: (_, value?: string) => {
                  const username = value?.trim() ?? ''
                  if (!username) {
                    return Promise.reject(new Error('请输入用户名'))
                  }
                  if (!/^[\p{L}\p{N}_]{2,50}$/u.test(username)) {
                    return Promise.reject(
                      new Error(
                        '用户名需为 2-50 个字符，可包含中文、字母、数字和下划线',
                      ),
                    )
                  }
                  return Promise.resolve()
                },
              },
            ]}
          >
            <Input
              maxLength={50}
              onPressEnter={() => usernameForm.submit()}
              placeholder="请输入新的用户名"
              showCount
            />
          </Form.Item>
        </Form>
      </Modal>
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
      <div className="profile-empty-state">
        <Empty
          description={emptyText}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </div>
    )
  }

  return (
    <div className="profile-claim-list">
      {claims.map((claim) => (
        <Card
          className={`claim-row-card ${mode}`}
          hoverable
          key={claim.id}
          onClick={() => onOpen(claim.id)}
        >
          <div className="claim-row-main">
            <div className="claim-row-thumbnail">
              {claim.itemImageUrl ? (
                <img alt="" src={claim.itemImageUrl} />
              ) : (
                <FileTextOutlined />
              )}
            </div>
            <div className="claim-row-copy">
              <div className="claim-row-heading">
                <h3>{claim.itemTitle}</h3>
                <Tag color={claimStatusColors[claim.status]}>
                  {claimStatusLabels[claim.status]}
                </Tag>
              </div>
              <div className="claim-row-meta">
                <span>
                  {mode === 'mine'
                    ? `物品发布者：${claim.ownerUsername}`
                    : `申请人：${claim.claimantUsername}`}
                </span>
                <span>
                  {dayjs(claim.createdAt).format('YYYY-MM-DD HH:mm')}
                </span>
              </div>
            </div>
            <ArrowRightOutlined className="claim-row-arrow" />
          </div>
        </Card>
      ))}
    </div>
  )
}

export default ProfilePage
