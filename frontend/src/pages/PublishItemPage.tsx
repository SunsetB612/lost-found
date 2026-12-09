import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  Radio,
  Row,
  Select,
  Space,
  Upload,
} from 'antd'
import type { UploadFile } from 'antd'
import dayjs from 'dayjs'
import { useSearchParams } from 'react-router-dom'
import PageHeading from '../components/PageHeading'

const categoryOptions = [
  { value: 'ELECTRONICS', label: '电子设备' },
  { value: 'CARD', label: '证件卡类' },
  { value: 'BOOKS', label: '书籍资料' },
  { value: 'CLOTHING', label: '衣物配饰' },
  { value: 'KEY', label: '钥匙' },
  { value: 'BAG', label: '包袋' },
  { value: 'UMBRELLA', label: '雨具' },
  { value: 'SPORTS', label: '运动用品' },
  { value: 'OTHER', label: '其他' },
]

const colorOptions = [
  '黑色',
  '白色',
  '灰色',
  '红色',
  '蓝色',
  '绿色',
  '黄色',
  '棕色',
  '粉色',
  '紫色',
  '多色',
].map((value) => ({ value, label: value }))

const locationOptions = [
  '教学楼',
  '图书馆',
  '食堂',
  '宿舍区',
  '体育场',
  '校门',
  '其他',
].map((value) => ({ value, label: value }))

function PublishItemPage() {
  const [searchParams] = useSearchParams()
  const { message } = App.useApp()
  const [form] = Form.useForm()
  const initialType = searchParams.get('type') === 'FOUND' ? 'FOUND' : 'LOST'
  const itemType = Form.useWatch('type', form) ?? initialType
  const uploadFileList =
    Form.useWatch<UploadFile[]>('images', form) ?? []

  return (
    <div className="publish-page">
      <PageHeading
        description="公开信息用于检索和匹配；只有真实失主知道的细节应放入认领验证问题。"
        title={itemType === 'LOST' ? '发布遗失信息' : '发布招领信息'}
      />
      <Card className="publish-card">
        <Form
          form={form}
          initialValues={{ type: initialType, images: [] }}
          layout="vertical"
          onFinish={() =>
            message.info('发布接口将在物品模块阶段接入')
          }
        >
        <Form.Item label="信息类型" name="type">
          <Radio.Group buttonStyle="solid">
            <Radio.Button value="LOST">我丢了东西</Radio.Button>
            <Radio.Button value="FOUND">我捡到了东西</Radio.Button>
          </Radio.Group>
        </Form.Item>

        <div className="form-section-heading">
          <h2>公开信息</h2>
          <p>以下内容会用于列表展示、搜索和匹配。</p>
        </div>

        <Row gutter={18}>
          <Col md={16} xs={24}>
            <Form.Item
              label="物品标题"
              name="title"
              rules={[{ required: true, message: '请输入物品标题' }]}
            >
              <Input
                maxLength={120}
                placeholder={
                  itemType === 'LOST'
                    ? '例如：寻找黑色耳机盒'
                    : '例如：捡到一个黑色耳机盒'
                }
                showCount
              />
            </Form.Item>
          </Col>
          <Col md={8} xs={24}>
            <Form.Item
              label="物品类别"
              name="category"
              rules={[{ required: true, message: '请选择物品类别' }]}
            >
              <Select options={categoryOptions} placeholder="请选择" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={18}>
          <Col md={8} xs={24}>
            <Form.Item label="颜色" name="color">
              <Select
                allowClear
                options={colorOptions}
                placeholder="请选择颜色"
              />
            </Form.Item>
          </Col>
          <Col md={8} xs={24}>
            <Form.Item
              label="校园地点"
              name="location"
              rules={[{ required: true, message: '请选择地点' }]}
            >
              <Select options={locationOptions} placeholder="请选择地点" />
            </Form.Item>
          </Col>
          <Col md={8} xs={24}>
            <Form.Item
              label={itemType === 'LOST' ? '丢失时间' : '捡到时间'}
              name="eventTime"
              rules={[{ required: true, message: '请选择时间' }]}
            >
              <DatePicker
                disabledDate={(date) => date.isAfter(dayjs())}
                format="YYYY-MM-DD HH:mm"
                showTime
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          label="公开描述"
          name="description"
          rules={[{ required: true, message: '请填写物品描述' }]}
        >
          <Input.TextArea
            maxLength={1000}
            placeholder="描述物品外观、特征和发现经过，请勿公开用于验证归属的私密细节"
            rows={5}
            showCount
          />
        </Form.Item>

        <Form.Item
          getValueFromEvent={(event) => event?.fileList}
          label="物品图片"
          name="images"
          valuePropName="fileList"
        >
          <Upload
            beforeUpload={() => false}
            fileList={uploadFileList}
            listType="picture-card"
            maxCount={1}
          >
            {uploadFileList.length >= 1 ? null : (
              <div>
                <PlusOutlined />
                <div style={{ marginTop: 8 }}>上传图片</div>
              </div>
            )}
          </Upload>
        </Form.Item>

        {itemType === 'FOUND' && (
          <Card
            size="small"
            title="认领验证问题"
            style={{ marginBottom: 24 }}
            type="inner"
          >
            <p className="privacy-hint">
              这些问题只在用户申请认领时展示，不会出现在公开详情页。
            </p>
            <Form.List initialValue={[{}]} name="questions">
              {(fields, { add, remove }) => (
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  {fields.map(({ key, name }) => (
                    <Space align="start" key={key} style={{ width: '100%' }}>
                      <Form.Item
                        name={name}
                        rules={[
                          { required: true, message: '请输入验证问题' },
                        ]}
                        style={{ flex: 1, marginBottom: 0 }}
                      >
                        <Input placeholder="例如：耳机盒内部是什么颜色？" />
                      </Form.Item>
                      {fields.length > 1 && (
                        <Button
                          danger
                          icon={<DeleteOutlined />}
                          onClick={() => remove(name)}
                          type="text"
                        />
                      )}
                    </Space>
                  ))}
                  <Button
                    block
                    icon={<PlusOutlined />}
                    onClick={() => add()}
                    type="dashed"
                  >
                    添加问题
                  </Button>
                </Space>
              )}
            </Form.List>
          </Card>
        )}

        <Button block size="large" type="primary" htmlType="submit">
          {itemType === 'LOST' ? '发布遗失信息' : '发布招领信息'}
        </Button>
        </Form>
      </Card>
    </div>
  )
}

export default PublishItemPage
