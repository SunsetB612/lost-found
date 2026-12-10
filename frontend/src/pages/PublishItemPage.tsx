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
import type { Dayjs } from 'dayjs'
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import PageHeading from '../components/PageHeading'
import {
  categoryOptions,
  colorOptions,
  locationOptions,
} from '../constants'
import type { ItemDetail, ItemType } from '../types'

interface PublishValues {
  type: ItemType
  title: string
  description: string
  category: string
  color?: string
  location: string
  eventTime: Dayjs
  images?: UploadFile[]
  questions?: string[]
}

function PublishItemPage() {
  const [searchParams] = useSearchParams()
  const { id } = useParams()
  const { message } = App.useApp()
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [loadingItem, setLoadingItem] = useState(Boolean(id))
  const isEditing = Boolean(id)
  const initialType = isEditing
    ? 'LOST'
    : searchParams.get('type') === 'FOUND'
      ? 'FOUND'
      : 'LOST'
  const itemType = Form.useWatch('type', form) ?? initialType
  const uploadFileList =
    Form.useWatch<UploadFile[]>('images', form) ?? []

  useEffect(() => {
    if (!id) {
      return
    }

    let active = true
    api
      .get<ItemDetail>(`/items/${id}`)
      .then(({ data }) => {
        if (!active) {
          return
        }
        form.setFieldsValue({
          type: data.type,
          title: data.title,
          description: data.description,
          category: data.category,
          color: data.color,
          location: data.location,
          eventTime: dayjs(data.eventTime),
          questions: data.questions,
          images: [],
        })
      })
      .catch((requestError) => {
        message.error(getApiErrorMessage(requestError, '物品加载失败'))
        navigate('/', { replace: true })
      })
      .finally(() => {
        if (active) {
          setLoadingItem(false)
        }
      })

    return () => {
      active = false
    }
  }, [form, id, message, navigate])

  const handleSubmit = async (values: PublishValues) => {
    setSubmitting(true)
    try {
      const body = new FormData()
      body.append('title', values.title)
      body.append('description', values.description)
      body.append('type', values.type)
      body.append('category', values.category)
      body.append('location', values.location)
      body.append('eventTime', values.eventTime.format('YYYY-MM-DDTHH:mm:ss'))
      if (values.color) {
        body.append('color', values.color)
      }

      const image = values.images?.[0]?.originFileObj
      if (image) {
        body.append('image', image)
      }

      if (values.type === 'FOUND') {
        values.questions
          ?.filter((question) => question.trim())
          .forEach((question) => body.append('questions', question.trim()))
      }

      const request = isEditing
        ? api.put<ItemDetail>(`/items/${id}`, body, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          })
        : api.post<ItemDetail>('/items', body, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          })
      const { data } = await request
      message.success(isEditing ? '修改成功' : '发布成功')
      navigate(`/items/${data.id}`, { replace: true })
    } catch (requestError) {
      message.error(getApiErrorMessage(requestError, '发布失败，请稍后重试'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="publish-page">
      <PageHeading
        description="公开信息用于检索和匹配；只有真实失主知道的细节应放入认领验证问题。"
        title={
          isEditing
            ? '编辑物品信息'
            : itemType === 'LOST'
              ? '发布遗失信息'
              : '发布招领信息'
        }
      />
      <Card className="publish-card">
        {loadingItem ? (
          <div className="loading-panel">
            <span>正在加载...</span>
          </div>
        ) : (
        <Form
          form={form}
          initialValues={{ type: initialType, images: [] }}
          layout="vertical"
          onFinish={handleSubmit}
        >
        {isEditing && (
          <p className="privacy-hint">
            不重新选择图片时，将保留原有物品图片。
          </p>
        )}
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
            <Form.List initialValue={['']} name="questions">
              {(fields, { add, remove }) => (
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  {fields.map(({ key, name }) => (
                    <div className="question-row" key={key}>
                      <Form.Item
                        name={name}
                        rules={[
                          { required: true, message: '请输入验证问题' },
                        ]}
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
                    </div>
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

        <Button
          block
          htmlType="submit"
          loading={submitting}
          size="large"
          type="primary"
        >
          {isEditing
            ? '保存修改'
            : itemType === 'LOST'
              ? '发布遗失信息'
              : '发布招领信息'}
        </Button>
        </Form>
        )}
      </Card>
    </div>
  )
}

export default PublishItemPage
