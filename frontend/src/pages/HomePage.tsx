import { SearchOutlined } from '@ant-design/icons'
import {
  Button,
  Card,
  Empty,
  Input,
  Select,
  Space,
  Typography,
} from 'antd'
import { useNavigate } from 'react-router-dom'
import PageHeading from '../components/PageHeading'

const { Text } = Typography

function HomePage() {
  const navigate = useNavigate()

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
        description="按物品、地点或日期寻找线索；未公开的验证细节和联系方式不会出现在公开列表。"
        title="校园寻物"
      />

      <p className="overview-line">
        进行中的遗失 <strong>0</strong>
        <span>·</span>
        进行中的招领 <strong>0</strong>
        <span>·</span>
        已完成归还 <strong>0</strong>
      </p>

      <Card className="search-panel">
        <Space size={10} wrap>
          <Input
            allowClear
            placeholder="搜索物品、地点或日期"
            prefix={<SearchOutlined />}
            style={{ width: 280 }}
          />
          <Select
            defaultValue="ALL"
            options={[
              { value: 'ALL', label: '全部类别' },
              { value: 'ELECTRONICS', label: '电子设备' },
              { value: 'CARD', label: '证件卡类' },
              { value: 'BOOKS', label: '书籍资料' },
              { value: 'CLOTHING', label: '衣物配饰' },
              { value: 'KEY', label: '钥匙' },
              { value: 'OTHER', label: '其他' },
            ]}
            style={{ width: 140 }}
          />
          <Select
            defaultValue="ALL"
            options={[
              { value: 'ALL', label: '全部类型' },
              { value: 'LOST', label: '遗失' },
              { value: 'FOUND', label: '招领' },
            ]}
            style={{ width: 130 }}
          />
          <Select
            defaultValue="OPEN"
            options={[
              { value: 'OPEN', label: '进行中' },
              { value: 'RESOLVED', label: '已完成' },
              { value: 'ALL', label: '全部状态' },
            ]}
            style={{ width: 130 }}
          />
          <Button type="primary">检索</Button>
        </Space>
      </Card>

      <div className="result-summary">
        <Text type="secondary">找到 0 条记录</Text>
      </div>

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
    </>
  )
}

export default HomePage
