import { ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Input,
  Pagination,
  Row,
  Select,
  Spin,
} from 'antd'
import type { Dayjs } from 'dayjs'
import { useEffect, useState } from 'react'
import { api, getApiErrorMessage } from '../api/client'
import ItemCard from '../components/ItemCard'
import ItemDetailModal from '../components/ItemDetailModal'
import { categoryOptions } from '../constants'
import type { ItemSummary, PageResponse } from '../types'

interface Filters {
  q: string
  category: string
  type: 'ALL' | 'LOST' | 'FOUND'
  status: 'OPEN' | 'RESOLVED' | 'ALL'
  eventDate: Dayjs | null
}

const defaultFilters: Filters = {
  q: '',
  category: 'ALL',
  type: 'ALL',
  status: 'ALL',
  eventDate: null,
}

function HomePage() {
  const [filters, setFilters] = useState<Filters>(defaultFilters)
  const [page, setPage] = useState(0)
  const [result, setResult] = useState<PageResponse<ItemSummary> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true

    const timer = window.setTimeout(() => {
      api
        .get<PageResponse<ItemSummary>>('/items', {
          params: {
            q: filters.q.trim() || undefined,
            category:
              filters.category === 'ALL'
                ? undefined
                : filters.category,
            type: filters.type === 'ALL' ? undefined : filters.type,
            status:
              filters.status === 'ALL'
                ? undefined
                : filters.status,
            includeClaiming: filters.status === 'OPEN' ? true : undefined,
            eventDate:
              filters.eventDate?.format('YYYY-MM-DD') ?? undefined,
            page,
            size: 12,
          },
        })
        .then(({ data }) => {
          if (active) {
            setResult(data)
          }
        })
        .catch((requestError) => {
          if (active) {
            setError(getApiErrorMessage(requestError, '物品加载失败'))
          }
        })
        .finally(() => {
          if (active) {
            setLoading(false)
          }
        })
    }, 300)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [filters, page, refreshKey])

  const updateFilters = (changes: Partial<Filters>) => {
    setError(null)
    setPage(0)
    setFilters((current) => ({ ...current, ...changes }))
  }

  const resetFilters = () => {
    setError(null)
    setPage(0)
    setFilters(defaultFilters)
  }

  return (
    <>
      <Card className="search-panel">
        <div className="search-form">
          <Input
            allowClear
            className="search-keyword"
            onChange={(event) =>
              updateFilters({ q: event.target.value })
            }
            placeholder="搜索物品或地点"
            prefix={<SearchOutlined />}
            value={filters.q}
          />
          <Select
            className="search-select"
            onChange={(category) =>
              updateFilters({ category })
            }
            options={[
              { value: 'ALL', label: '全部类别' },
              ...categoryOptions,
            ]}
            value={filters.category}
          />
          <Select
            className="search-select"
            onChange={(type) =>
              updateFilters({ type })
            }
            options={[
              { value: 'ALL', label: '全部类型' },
              { value: 'LOST', label: '遗失' },
              { value: 'FOUND', label: '招领' },
            ]}
            value={filters.type}
          />
          <Select
            className="search-select"
            onChange={(status) =>
              updateFilters({ status })
            }
            options={[
              { value: 'OPEN', label: '进行中' },
              { value: 'RESOLVED', label: '已完成' },
              { value: 'ALL', label: '全部状态' },
            ]}
            value={filters.status}
          />
          <DatePicker
            allowClear
            className="search-select"
            format="YYYY-MM-DD"
            onChange={(eventDate) =>
              updateFilters({ eventDate })
            }
            placeholder="全部日期"
            value={filters.eventDate}
          />
          <Button
            className="search-reset"
            icon={<ReloadOutlined />}
            onClick={resetFilters}
          >
            重置
          </Button>
        </div>
      </Card>

      <div className="result-summary">
        找到 <strong>{result?.totalElements ?? 0}</strong> 条记录
      </div>

      {error && <Alert message={error} showIcon type="error" />}

      {loading ? (
        <div className="loading-panel">
          <Spin size="large" />
        </div>
      ) : result && result.content.length > 0 ? (
        <>
          <Row gutter={[16, 16]}>
            {result.content.map((item) => (
              <Col key={item.id} lg={6} md={8} sm={12} xs={24}>
                <ItemCard item={item} onSelect={setSelectedItemId} />
              </Col>
            ))}
          </Row>
          {result.totalPages > 1 && (
            <div className="pagination-row">
              <Pagination
                current={result.page + 1}
                onChange={(nextPage) => {
                  setLoading(true)
                  setPage(nextPage - 1)
                }}
                pageSize={result.size}
                showSizeChanger={false}
                total={result.totalElements}
              />
            </div>
          )}
        </>
      ) : (
        <Card className="empty-panel">
          <Empty
            description="暂无符合条件的信息"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        </Card>
      )}

      <ItemDetailModal
        itemId={selectedItemId}
        onChanged={() => setRefreshKey((value) => value + 1)}
        onClose={() => setSelectedItemId(null)}
      />
    </>
  )
}

export default HomePage
