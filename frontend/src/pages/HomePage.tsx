import { SearchOutlined } from '@ant-design/icons'
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Input,
  Pagination,
  Row,
  Select,
  Spin,
} from 'antd'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import ItemCard from '../components/ItemCard'
import ItemDetailModal from '../components/ItemDetailModal'
import PageHeading from '../components/PageHeading'
import { categoryOptions } from '../constants'
import type { ItemSummary, PageResponse } from '../types'

interface Filters {
  q: string
  category: string
  type: 'ALL' | 'LOST' | 'FOUND'
  status: 'OPEN' | 'RESOLVED' | 'ALL'
}

const defaultFilters: Filters = {
  q: '',
  category: 'ALL',
  type: 'ALL',
  status: 'ALL',
}

function HomePage() {
  const navigate = useNavigate()
  const [filters, setFilters] = useState<Filters>(defaultFilters)
  const [appliedFilters, setAppliedFilters] =
    useState<Filters>(defaultFilters)
  const [page, setPage] = useState(0)
  const [result, setResult] = useState<PageResponse<ItemSummary> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true

    api
      .get<PageResponse<ItemSummary>>('/items', {
        params: {
          q: appliedFilters.q || undefined,
          category:
            appliedFilters.category === 'ALL'
              ? undefined
              : appliedFilters.category,
          type: appliedFilters.type === 'ALL' ? undefined : appliedFilters.type,
          status:
            appliedFilters.status === 'ALL'
              ? undefined
              : appliedFilters.status,
          includeClaiming: appliedFilters.status === 'OPEN' ? true : undefined,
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

    return () => {
      active = false
    }
  }, [appliedFilters, page, refreshKey])

  const applySearch = () => {
    setLoading(true)
    setError(null)
    setPage(0)
    setAppliedFilters({ ...filters })
  }

  return (
    <>
      <PageHeading
        description="按物品、地点或日期寻找线索；未公开的验证细节和联系方式不会出现在公开列表。"
        title="校园寻物"
      />

      <Card className="search-panel">
        <div className="search-form">
          <Input
            allowClear
            className="search-keyword"
            onChange={(event) =>
              setFilters((current) => ({ ...current, q: event.target.value }))
            }
            onPressEnter={applySearch}
            placeholder="搜索物品、地点或日期"
            prefix={<SearchOutlined />}
            value={filters.q}
          />
          <Select
            className="search-select"
            onChange={(category) =>
              setFilters((current) => ({ ...current, category }))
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
              setFilters((current) => ({ ...current, type }))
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
              setFilters((current) => ({ ...current, status }))
            }
            options={[
              { value: 'OPEN', label: '进行中' },
              { value: 'RESOLVED', label: '已完成' },
              { value: 'ALL', label: '全部状态' },
            ]}
            value={filters.status}
          />
          <Button
            className="search-submit"
            type="primary"
            onClick={applySearch}
          >
            检索
          </Button>
        </div>
      </Card>

      <div className="result-summary">找到 {result?.totalElements ?? 0} 条记录</div>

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
            description={
              <span>
                暂无符合条件的信息
                <br />
                换个关键词，或发布一条新的遗失／招领信息。
              </span>
            }
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          >
            <Button type="primary" onClick={() => navigate('/items/new')}>
              发布信息
            </Button>
          </Empty>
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
