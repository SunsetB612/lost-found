import {
  EnvironmentOutlined,
  InboxOutlined,
  ReloadOutlined,
  SearchOutlined,
  SyncOutlined,
} from '@ant-design/icons'
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Input,
  Select,
  Spin,
  Tag,
  Typography,
} from 'antd'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import ItemDetailModal from '../components/ItemDetailModal'
import {
  categoryLabels,
  typeLabels,
} from '../constants'
import type {
  MatchCandidate,
  MatchGroup,
  MatchUpdateNotification,
} from '../types'

const { Text, Title } = Typography

type MatchFilter = {
  query: string
  ownType: 'ALL' | 'LOST' | 'FOUND'
  level: 'ALL' | 'HIGH' | 'POSSIBLE'
}

const defaultMatchFilter: MatchFilter = {
  query: '',
  ownType: 'ALL',
  level: 'ALL',
}

function MatchPage() {
  const { message, modal } = App.useApp()
  const [searchParams] = useSearchParams()
  const ownItemId = Number(searchParams.get('ownItemId')) || undefined
  const [groups, setGroups] = useState<MatchGroup[]>([])
  const [notifications, setNotifications] = useState<
    MatchUpdateNotification[]
  >([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [filters, setFilters] = useState<MatchFilter>(defaultMatchFilter)

  useEffect(() => {
    let active = true

    Promise.all([
      api.get<MatchGroup[]>('/matches', {
        params: { ownItemId },
      }),
      api.get<MatchUpdateNotification[]>('/matches/notifications'),
    ])
      .then(([groupsResponse, notificationsResponse]) => {
        if (!active) {
          return
        }
        setGroups(groupsResponse.data)
        setNotifications(notificationsResponse.data)
        return api.post('/matches/read').then(() => {
          if (active) {
            window.dispatchEvent(new Event('matches-updated'))
          }
        })
      })
      .catch((requestError) => {
        if (active) {
          setError(
            getApiErrorMessage(requestError, '匹配线索加载失败，请稍后重试'),
          )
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
  }, [ownItemId, refreshKey])

  useEffect(() => {
    const handleMatchRemoved = () => {
      setRefreshKey((value) => value + 1)
    }
    window.addEventListener('match-removed', handleMatchRemoved)
    return () => {
      window.removeEventListener('match-removed', handleMatchRemoved)
    }
  }, [])

  const dismissMatch = (match: MatchCandidate) => {
    modal.confirm({
      title: '确认忽略这条匹配？',
      content: '忽略后，这条线索将不再出现在匹配列表中',
      okText: '确认',
      cancelText: '取消',
      onOk: async () => {
        try {
          await api.post(`/matches/${match.matchId}/dismiss`)
          setGroups((current) =>
            current
              .map((group) => ({
                ...group,
                candidates: group.candidates.filter(
                  (candidate) => candidate.matchId !== match.matchId,
                ),
              }))
              .filter((group) => group.candidates.length > 0),
          )
          window.dispatchEvent(new Event('matches-updated'))
          message.success('该匹配已忽略')
        } catch (requestError) {
          message.error(getApiErrorMessage(requestError, '操作失败'))
        }
      },
    })
  }

  const query = filters.query.trim().toLowerCase()
  const filteredGroups = groups
    .filter(
      (group) =>
        filters.ownType === 'ALL' ||
        group.ownItemType === filters.ownType,
    )
    .map((group) => {
      const ownItemMatches =
        query.length > 0 &&
        group.ownItemTitle.toLowerCase().includes(query)
      const candidates = group.candidates.filter((candidate) => {
        const levelMatches =
          filters.level === 'ALL' || candidate.level === filters.level
        const textMatches =
          !query ||
          ownItemMatches ||
          candidate.item.title.toLowerCase().includes(query) ||
          candidate.item.location.toLowerCase().includes(query)
        return levelMatches && textMatches
      })
      return { ...group, candidates }
    })
    .filter((group) => group.candidates.length > 0)

  const filtersActive =
    filters.query.trim().length > 0 ||
    filters.ownType !== 'ALL' ||
    filters.level !== 'ALL'

  return (
    <div className="match-page">
      {notifications.length > 0 && (
        <div className="match-update-list">
          {notifications.map((notification) => (
            <div className="match-update-notice" key={notification.id}>
              <span className="match-update-icon">
                <SyncOutlined />
              </span>
              <div>
                <strong>{notification.content}</strong>
                <time>
                  {dayjs(notification.createdAt).format('MM-DD HH:mm')}
                </time>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="match-filter-bar">
        <Input
          allowClear
          className="match-filter-search"
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              query: event.target.value,
            }))
          }
          placeholder="搜索我的帖子或匹配线索"
          prefix={<SearchOutlined />}
          value={filters.query}
        />
        <Select
          className="match-filter-select"
          onChange={(ownType) =>
            setFilters((current) => ({ ...current, ownType }))
          }
          options={[
            { value: 'ALL', label: '全部帖子' },
            { value: 'LOST', label: '我的遗失' },
            { value: 'FOUND', label: '我的招领' },
          ]}
          value={filters.ownType}
        />
        <Select
          className="match-filter-select"
          onChange={(level) =>
            setFilters((current) => ({ ...current, level }))
          }
          options={[
            { value: 'ALL', label: '全部相关度' },
            { value: 'HIGH', label: '高度相关' },
            { value: 'POSSIBLE', label: '可能相关' },
          ]}
          value={filters.level}
        />
        <Button
          disabled={!filtersActive}
          icon={<ReloadOutlined />}
          onClick={() => setFilters(defaultMatchFilter)}
        >
          重置
        </Button>
      </div>

      {error && <Alert message={error} showIcon type="error" />}

      {loading ? (
        <div className="loading-panel">
          <Spin size="large" />
        </div>
      ) : filteredGroups.length === 0 ? (
        <Card className="empty-panel match-empty-panel">
          <Empty
            description={
              <div className="match-empty-copy">
                <strong>
                  {filtersActive
                    ? '暂无符合筛选条件的匹配线索'
                    : '暂未发现匹配线索'}
                </strong>
              </div>
            }
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        </Card>
      ) : (
        <div className="match-group-list">
          {filteredGroups.map((group) => (
            <Card className="match-group-card" key={group.ownItemId}>
              <header className="match-group-header">
                <div className="match-own-thumbnail">
                  {group.ownItemImageUrl ? (
                    <img alt="" src={group.ownItemImageUrl} />
                  ) : group.ownItemType === 'LOST' ? (
                    <SearchOutlined />
                  ) : (
                    <InboxOutlined />
                  )}
                </div>
                <div className="match-group-copy">
                  <button
                    onClick={() => setSelectedItemId(group.ownItemId)}
                    type="button"
                  >
                    {group.ownItemTitle}
                  </button>
                </div>
                <span className="match-group-count">
                  {group.candidates.length} 条线索
                </span>
              </header>

              <div className="match-candidate-list">
                {group.candidates.map((candidate) => (
                  <article
                    className="match-candidate"
                    key={candidate.matchId}
                  >
                    <button
                      className="match-candidate-thumbnail"
                      onClick={() => setSelectedItemId(candidate.item.id)}
                      type="button"
                    >
                      {candidate.item.imageUrl ? (
                        <img alt="" src={candidate.item.imageUrl} />
                      ) : candidate.item.type === 'LOST' ? (
                        <SearchOutlined />
                      ) : (
                        <InboxOutlined />
                      )}
                    </button>

                    <div className="match-candidate-main">
                      <div className="match-candidate-heading">
                        <Title
                          ellipsis={{ rows: 1 }}
                          level={3}
                          onClick={() => setSelectedItemId(candidate.item.id)}
                        >
                          {candidate.item.title}
                        </Title>
                      </div>

                      <div className="match-candidate-meta">
                        <Tag
                          color={
                            candidate.item.type === 'LOST'
                              ? 'orange'
                              : 'green'
                          }
                        >
                          {typeLabels[candidate.item.type]}
                        </Tag>
                        <Tag>
                          {categoryLabels[candidate.item.category] ??
                            candidate.item.category}
                        </Tag>
                        <Text type="secondary">
                          <EnvironmentOutlined /> {candidate.item.location}
                        </Text>
                        <Text type="secondary">
                          {dayjs(candidate.item.eventTime).format(
                            'YYYY-MM-DD HH:mm',
                          )}
                        </Text>
                      </div>

                      <div className="match-reasons">
                        {candidate.reasons.map((reason) => (
                          <span key={reason}>{reason}</span>
                        ))}
                      </div>
                    </div>

                    <div className="match-candidate-actions">
                      <span
                        className={`match-score ${candidate.level.toLowerCase()}`}
                      >
                        <strong>{candidate.score}</strong>
                        <small>
                          {candidate.level === 'HIGH'
                            ? '高度相关'
                            : '可能相关'}
                        </small>
                      </span>
                      <div className="match-actions-row">
                        <Button
                          onClick={() => setSelectedItemId(candidate.item.id)}
                          type="primary"
                        >
                          查看
                        </Button>
                        <Button
                          onClick={() => dismissMatch(candidate)}
                          type="text"
                        >
                          忽略
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      <ItemDetailModal
        itemId={selectedItemId}
        onChanged={() => {
          setLoading(true)
          setError(null)
          setRefreshKey((value) => value + 1)
        }}
        onClose={() => setSelectedItemId(null)}
      />
    </div>
  )
}

export default MatchPage
