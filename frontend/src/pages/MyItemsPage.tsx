import { PlusOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Col, Empty, Row, Spin } from 'antd'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import ItemCard from '../components/ItemCard'
import ItemDetailModal from '../components/ItemDetailModal'
import PageHeading from '../components/PageHeading'
import type { ItemDetail } from '../types'

function MyItemsPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<ItemDetail[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true
    api
      .get<ItemDetail[]>('/items/mine')
      .then(({ data }) => {
        if (active) {
          setItems(data)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getApiErrorMessage(requestError, '发布记录加载失败'))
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
      <PageHeading
        actions={
          <>
            <Button
              type="primary"
              onClick={() => navigate('/items/new?type=LOST')}
            >
              发布遗失
            </Button>
            <Button onClick={() => navigate('/items/new?type=FOUND')}>
              发布招领
            </Button>
          </>
        }
        description="管理你发布的遗失和招领信息，并查看当前处理状态。"
        title="我的发布"
      />

      {error && <Alert message={error} showIcon type="error" />}

      {loading ? (
        <div className="loading-panel">
          <Spin size="large" />
        </div>
      ) : items.length > 0 ? (
        <Row gutter={[16, 16]}>
          {items.map((item) => (
            <Col key={item.id} lg={6} md={8} sm={12} xs={24}>
              <ItemCard item={item} onSelect={setSelectedItemId} />
            </Col>
          ))}
        </Row>
      ) : (
        <Card className="empty-panel">
          <Empty description="还没有发布信息">
            <Button
              icon={<PlusOutlined />}
              type="primary"
              onClick={() => navigate('/items/new')}
            >
              发布第一条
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

export default MyItemsPage
