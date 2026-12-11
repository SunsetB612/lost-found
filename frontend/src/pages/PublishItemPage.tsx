import {
  CloseOutlined,
  DeleteOutlined,
  PlusOutlined,
} from '@ant-design/icons'
import {
  App,
  Button,
  Card,
  DatePicker,
  Form,
  Image,
  Input,
  Select,
  Space,
  Upload,
} from 'antd'
import type { UploadFile } from 'antd'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { useEffect, useState } from 'react'
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import {
  categoryOptions,
} from '../constants'
import type { ItemDetail, ItemType, MatchGroup } from '../types'

interface PublishValues {
  type: ItemType
  title: string
  description: string
  category: string
  color: string
  location: string
  eventTime: Dayjs
  images?: UploadFile[]
  questions?: string[]
}

interface UploadThumbnailProps {
  file: UploadFile
  onRemove: () => void
}

interface ImageUploadFieldProps {
  value?: UploadFile[]
  onChange?: (files: UploadFile[]) => void
}

function UploadThumbnail({ file, onRemove }: UploadThumbnailProps) {
  const previewUrl = file.thumbUrl || file.url

  return (
    <div className="publish-image-item">
      {previewUrl ? (
        <Image alt="" preview src={previewUrl} />
      ) : (
        <span className="publish-image-unavailable">无法预览</span>
      )}
      <button
        aria-label="删除图片"
        className="publish-image-remove"
        onClick={onRemove}
        type="button"
      >
        <CloseOutlined />
      </button>
    </div>
  )
}

function ImageUploadField({
  value = [],
  onChange,
}: ImageUploadFieldProps) {
  const updateFiles = (files: UploadFile[]) => {
    onChange?.(
      files.map((file) => {
        if (file.thumbUrl || file.url || !file.originFileObj) {
          return file
        }
        return {
          ...file,
          thumbUrl: URL.createObjectURL(file.originFileObj),
        }
      }),
    )
  }

  const removeFile = (file: UploadFile) => {
    if (file.thumbUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(file.thumbUrl)
    }
    updateFiles(value.filter((item) => item.uid !== file.uid))
  }

  return (
    <div className="publish-image-grid">
      {value.map((file) => (
        <UploadThumbnail
          file={file}
          key={file.uid}
          onRemove={() => removeFile(file)}
        />
      ))}
      {value.length < 5 && (
        <Upload
          accept=".jpg,.jpeg,.png,.webp"
          beforeUpload={() => false}
          className="publish-image-add-upload"
          fileList={value}
          maxCount={5}
          multiple
          onChange={({ fileList }) => updateFiles(fileList)}
          showUploadList={false}
        >
          <button className="publish-image-add" type="button">
            <PlusOutlined />
            <span>{value.length === 0 ? '上传图片' : '添加图片'}</span>
            <small>最多 5 张</small>
          </button>
        </Upload>
      )}
    </div>
  )
}

function PublishItemPage() {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const { id } = useParams()
  const { message, notification } = App.useApp()
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [loadingItem, setLoadingItem] = useState(Boolean(id))
  const isEditing = Boolean(id)
  const returnPath =
    (location.state as { from?: string } | null)?.from ?? '/'
  const initialType = isEditing
    ? 'LOST'
    : searchParams.get('type') === 'FOUND'
      ? 'FOUND'
      : 'LOST'
  const itemType = Form.useWatch('type', form) ?? initialType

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
        if (data.status !== 'OPEN') {
          message.warning('当前状态的信息不能修改')
          navigate(returnPath, { replace: true })
          return
        }
        const imageUrls =
          data.imageUrls && data.imageUrls.length > 0
            ? data.imageUrls
            : data.imageUrl
              ? [data.imageUrl]
              : []
        form.setFieldsValue({
          type: data.type,
          title: data.title,
          description: data.description,
          category: data.category,
          color: data.color,
          location: data.location,
          eventTime: dayjs(data.eventTime),
          questions: data.questions,
          images: imageUrls.map((imageUrl, index) => ({
            name: `原有图片 ${index + 1}`,
            status: 'done' as const,
            uid: `existing-image-${index}`,
            url: imageUrl,
          })),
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
  }, [form, id, message, navigate, returnPath])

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
      body.append('color', values.color)

      values.images?.forEach((file) => {
        if (file.originFileObj) {
          body.append('images', file.originFileObj)
        } else if (file.url) {
          body.append('retainedImageUrls', file.url)
        }
      })
      if (isEditing) {
        body.append('imagesSpecified', 'true')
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
      const { data: savedItem } = await request
      window.dispatchEvent(new Event('matches-updated'))
      if (isEditing) {
        message.success('修改成功')
      } else {
        let matchCount = 0
        try {
          const { data: matchGroups } = await api.get<MatchGroup[]>(
            '/matches',
            { params: { ownItemId: savedItem.id } },
          )
          matchCount = matchGroups.reduce(
            (total, group) => total + group.candidates.length,
            0,
          )
        } catch {
          // Publishing remains successful when match refresh fails.
        }

        if (matchCount > 0) {
          notification.success({
            key: `publish-match-${savedItem.id}`,
            message: '发布成功',
            description: `已为这条信息找到 ${matchCount} 条可能相关的线索`,
            duration: 6,
            btn: (
              <Button
                onClick={() =>
                  navigate(`/matches?ownItemId=${savedItem.id}`)
                }
                size="small"
                type="primary"
              >
                查看匹配
              </Button>
            ),
          })
        } else {
          message.success('发布成功')
        }
      }
      navigate(returnPath, { replace: true })
    } catch (requestError) {
      message.error(getApiErrorMessage(requestError, '发布失败，请稍后重试'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="publish-page">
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
        <Form.Item hidden name="type">
          <Input />
        </Form.Item>

        <Form.Item
          label="物品标题"
          name="title"
          rules={[{ required: true, message: '请输入物品标题' }]}
        >
          <Input
            maxLength={50}
            placeholder="例如：黑色耳机盒"
            showCount
          />
        </Form.Item>

        <Form.Item
          label="物品类别"
          name="category"
          rules={[{ required: true, message: '请选择物品类别' }]}
        >
          <Select options={categoryOptions} placeholder="请选择" />
        </Form.Item>

        <Form.Item
          label="颜色"
          name="color"
          rules={[{ required: true, message: '请填写颜色' }]}
        >
          <Input
            allowClear
            maxLength={30}
            placeholder="请填写颜色"
          />
        </Form.Item>

        <Form.Item
          label={itemType === 'LOST' ? '遗失地点' : '拾获地点'}
          name="location"
          rules={[{ required: true, message: '请填写地点' }]}
        >
          <Input
            allowClear
            maxLength={100}
            placeholder={
              itemType === 'LOST' ? '请填写遗失地点' : '请填写拾获地点'
            }
          />
        </Form.Item>

        <Form.Item
          label={itemType === 'LOST' ? '丢失时间' : '捡到时间'}
          name="eventTime"
          rules={[{ required: true, message: '请选择时间' }]}
        >
          <DatePicker
            disabledDate={(date) => date.isAfter(dayjs())}
            format="YYYY-MM-DD HH:mm"
            onOpenChange={(open) => {
              if (open && !form.getFieldValue('eventTime')) {
                form.setFieldValue('eventTime', dayjs())
              }
            }}
            showNow={false}
            showTime
            style={{ width: '100%' }}
          />
        </Form.Item>

        <Form.Item
          label="物品描述"
          name="description"
          rules={[{ required: true, message: '请填写物品描述' }]}
        >
          <Input.TextArea
            maxLength={500}
            placeholder={
              itemType === 'LOST'
                ? '描述物品外观、特征和遗失经过，请勿公开用于验证归属的私密细节'
                : '描述物品外观、特征和拾获经过，请勿公开用于验证归属的私密细节'
            }
            rows={5}
            showCount
          />
        </Form.Item>

        <Form.Item
          label="物品图片"
          name="images"
        >
          <ImageUploadField />
        </Form.Item>

        {itemType === 'FOUND' && (
          <Card
            size="small"
            title="认领验证问题"
            style={{ marginBottom: 24 }}
            type="inner"
          >
            <p className="privacy-hint">
              验证问题仅在申请认领时展示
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
