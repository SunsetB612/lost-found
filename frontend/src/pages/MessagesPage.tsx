import {
  EyeOutlined,
  FileTextOutlined,
  NotificationOutlined,
  PictureOutlined,
  SendOutlined,
} from '@ant-design/icons'
import {
  Alert,
  App as AntApp,
  Avatar,
  Badge,
  Button,
  Empty,
  Image,
  Input,
  Spin,
  Tag,
} from 'antd'
import dayjs from 'dayjs'
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth-context'
import ItemDetailModal from '../components/ItemDetailModal'
import { claimStatusColors, claimStatusLabels } from '../constants'
import type {
  ChatMessage,
  Conversation,
  SystemNotification,
} from '../types'

function conversationTime(value?: string) {
  if (!value) {
    return ''
  }
  const time = dayjs(value)
  return time.isSame(dayjs(), 'day')
    ? time.format('HH:mm')
    : time.format('MM-DD')
}

function messageTime(value: string) {
  const time = dayjs(value)
  return time.isSame(dayjs(), 'day')
    ? time.format('HH:mm')
    : time.format('MM-DD HH:mm')
}

function MessagesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { message } = AntApp.useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [systemNotifications, setSystemNotifications] = useState<
    SystemNotification[]
  >([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [threadLoading, setThreadLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [imageSending, setImageSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [threadError, setThreadError] = useState<string | null>(null)
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const messageEndRef = useRef<HTMLDivElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)

  const systemView = searchParams.get('view') === 'system'
  const requestedClaimId = Number(searchParams.get('claimId'))
  const activeConversation =
    systemView
      ? undefined
      : (conversations.find(
          (conversation) => conversation.claimId === requestedClaimId,
        ) ?? conversations[0])
  const selectedClaimId = activeConversation?.claimId ?? null
  const systemUnreadCount = systemNotifications.filter(
    (notification) => !notification.readAt,
  ).length
  const latestSystemNotification =
    systemNotifications[systemNotifications.length - 1]

  const selectConversation = (claimId: number) => {
    setSearchParams({ claimId: String(claimId) }, { replace: true })
    setMessages([])
    setThreadLoading(true)
    setThreadError(null)
  }

  const selectSystemNotifications = () => {
    setSearchParams({ view: 'system' }, { replace: true })
    setMessages([])
    setThreadLoading(false)
    setThreadError(null)
  }

  useEffect(() => {
    let active = true
    let initialLoad = true

    const loadConversations = async () => {
      try {
        const [conversationResponse, notificationResponse] =
          await Promise.all([
            api.get<Conversation[]>('/messages/conversations'),
            api.get<SystemNotification[]>(
              '/messages/system',
            ),
          ])
        if (active) {
          setConversations(conversationResponse.data)
          setSystemNotifications(notificationResponse.data)
          setError(null)
        }
      } catch (requestError) {
        if (active && initialLoad) {
          setError(
            getApiErrorMessage(requestError, '会话列表加载失败，请稍后重试'),
          )
        }
      } finally {
        if (active && initialLoad) {
          setLoading(false)
        }
        initialLoad = false
      }
    }

    void loadConversations()
    const handleUpdated = () => {
      void loadConversations()
    }
    window.addEventListener('messages-updated', handleUpdated)
    return () => {
      active = false
      window.removeEventListener('messages-updated', handleUpdated)
    }
  }, [])

  useEffect(() => {
    if (
      !systemView ||
      !systemNotifications.some((notification) => !notification.readAt)
    ) {
      return
    }

    let active = true
    api
      .post('/messages/system/read')
      .then(() => {
        if (!active) {
          return
        }
        const readAt = new Date().toISOString()
        setSystemNotifications((current) =>
          current.map((notification) =>
            notification.readAt
              ? notification
              : { ...notification, readAt },
          ),
        )
        window.dispatchEvent(new Event('messages-updated'))
      })
      .catch(() => {
        // 后续消息刷新时会自动重试。
      })

    return () => {
      active = false
    }
  }, [systemNotifications, systemView])

  useEffect(() => {
    if (!selectedClaimId) {
      return
    }

    let active = true

    const loadMessages = async (initialLoad: boolean) => {
      try {
        const { data } = await api.get<ChatMessage[]>(
          `/claims/${selectedClaimId}/messages`,
        )
        if (!active) {
          return
        }

        setMessages(data)
        if (initialLoad) {
          setThreadLoading(false)
        }

        const hasUnreadMessages = data.some(
          (chatMessage) =>
            chatMessage.senderId !== user?.id &&
            !chatMessage.readAt,
        )
        if (hasUnreadMessages) {
          await api.post(`/claims/${selectedClaimId}/messages/read`)
        }
        if (active && hasUnreadMessages) {
          setConversations((current) =>
            current.map((conversation) =>
              conversation.claimId === selectedClaimId
                ? { ...conversation, unreadCount: 0 }
                : conversation,
            ),
          )
          window.dispatchEvent(new Event('messages-updated'))
        }
      } catch (requestError) {
        if (active && initialLoad) {
          setThreadError(
            getApiErrorMessage(requestError, '消息加载失败，请稍后重试'),
          )
          setThreadLoading(false)
        }
      }
    }

    void loadMessages(true)
    const handleUpdated = () => {
      void loadMessages(false)
    }
    window.addEventListener('messages-updated', handleUpdated)
    return () => {
      active = false
      window.removeEventListener('messages-updated', handleUpdated)
    }
  }, [selectedClaimId, user?.id])

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ block: 'end' })
  }, [messages, selectedClaimId])

  const sendMessage = async () => {
    const content = draft.trim()
    if (!selectedClaimId || !content || sending || imageSending) {
      return
    }

    setSending(true)
    try {
      const { data } = await api.post<ChatMessage>(
        `/claims/${selectedClaimId}/messages`,
        { content },
      )
      setMessages((current) =>
        current.some((item) => item.id === data.id)
          ? current
          : [...current, data],
      )
      setConversations((current) =>
        current
          .map((conversation) =>
            conversation.claimId === selectedClaimId
              ? {
                  ...conversation,
                  latestMessage: data.content,
                  latestMessageAt: data.createdAt,
                }
              : conversation,
          )
          .sort(
            (left, right) =>
              dayjs(right.latestMessageAt).valueOf() -
              dayjs(left.latestMessageAt).valueOf(),
          ),
      )
      setDraft('')
      window.dispatchEvent(new Event('messages-updated'))
    } catch (requestError) {
      message.error(getApiErrorMessage(requestError, '消息发送失败'))
    } finally {
      setSending(false)
    }
  }

  const sendImage = async (file: File) => {
    if (!selectedClaimId || sending || imageSending) {
      return
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      message.error('仅支持 JPG、PNG 和 WebP 图片')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      message.error('图片大小不能超过 5 MB')
      return
    }

    const body = new FormData()
    body.append('image', file)
    setImageSending(true)
    try {
      const { data } = await api.post<ChatMessage>(
        `/claims/${selectedClaimId}/messages/images`,
        body,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        },
      )
      setMessages((current) =>
        current.some((item) => item.id === data.id)
          ? current
          : [...current, data],
      )
      setConversations((current) =>
        current
          .map((conversation) =>
            conversation.claimId === selectedClaimId
              ? {
                  ...conversation,
                  latestMessage: '[图片]',
                  latestMessageAt: data.createdAt,
                }
              : conversation,
          )
          .sort(
            (left, right) =>
              dayjs(right.latestMessageAt).valueOf() -
              dayjs(left.latestMessageAt).valueOf(),
          ),
      )
      window.dispatchEvent(new Event('messages-updated'))
    } catch (requestError) {
      message.error(getApiErrorMessage(requestError, '图片发送失败'))
    } finally {
      setImageSending(false)
    }
  }

  const handleImageSelection = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) {
      void sendImage(file)
    }
  }

  const handleComposerKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      void sendMessage()
    }
  }

  return (
    <div className="messages-shell">
      <aside className="conversation-panel">
        <div className="conversation-heading">
          <div>
            <h1>站内消息</h1>
            <p>查看认领通知与审核通过后的沟通消息</p>
          </div>
          {conversations.length > 0 && (
            <span>{conversations.length} 个会话</span>
          )}
        </div>

        {error && (
          <Alert
            className="message-list-error"
            message={error}
            showIcon
            type="error"
          />
        )}

        <div className="conversation-list">
          {loading ? (
            <div className="conversation-loading">
              <Spin />
            </div>
          ) : (
            <>
              <button
                className={`conversation-item system-conversation${
                  systemView ? ' active' : ''
                }`}
                onClick={selectSystemNotifications}
                type="button"
              >
                <span className="system-conversation-avatar">
                  <NotificationOutlined />
                </span>
                <span className="conversation-copy">
                  <span className="conversation-title-row">
                    <strong>系统通知</strong>
                    <time>
                      {conversationTime(
                        latestSystemNotification?.createdAt,
                      )}
                    </time>
                  </span>
                  <span className="conversation-preview">
                    {latestSystemNotification?.content || '暂无系统通知'}
                  </span>
                </span>
                {systemUnreadCount > 0 && (
                  <Badge
                    className="conversation-unread"
                    count={systemUnreadCount}
                    overflowCount={99}
                    size="small"
                  />
                )}
              </button>

              {conversations.length > 0 &&
                conversations.map((conversation) => (
                    <button
                      className={`conversation-item${
                        conversation.claimId === selectedClaimId
                          ? ' active'
                          : ''
                      }`}
                      key={conversation.claimId}
                      onClick={() =>
                        selectConversation(conversation.claimId)
                      }
                      type="button"
                    >
                      <Avatar
                        className="conversation-avatar"
                        size={44}
                        src={conversation.otherAvatarUrl}
                      >
                        {conversation.otherUsername
                          .slice(0, 1)
                          .toUpperCase()}
                      </Avatar>
                      <span className="conversation-copy">
                        <span className="conversation-title-row">
                          <strong>{conversation.otherUsername}</strong>
                          <time>
                            {conversationTime(
                              conversation.latestMessageAt,
                            )}
                          </time>
                        </span>
                        <span className="conversation-preview">
                          {conversation.latestMessage ||
                            '认领已通过，可以开始沟通归还方式'}
                        </span>
                      </span>
                      {conversation.unreadCount > 0 && (
                        <Badge
                          className="conversation-unread"
                          count={conversation.unreadCount}
                          overflowCount={99}
                          size="small"
                        />
                      )}
                    </button>
                  ))}
            </>
          )}
        </div>
      </aside>

      <section className="chat-panel">
        {systemView ? (
          <>
            <header className="chat-header system-notification-header">
              <span className="system-notification-header-icon">
                <NotificationOutlined />
              </span>
              <div className="chat-heading-copy">
                <strong>系统通知</strong>
              </div>
            </header>
            <div className="system-notification-list">
              {systemNotifications.length === 0 ? (
                <div className="chat-empty">
                  <Empty
                    description="暂无系统通知"
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                  />
                </div>
              ) : (
                [...systemNotifications].reverse().map((notification) => (
                  <button
                    className="system-notification-card"
                    key={notification.id}
                    onClick={() =>
                      navigate(`/claims/${notification.claimId}`)
                    }
                    type="button"
                  >
                    <div className="system-notification-card-head">
                      <strong>{notification.itemTitle}</strong>
                      <Tag
                        color={claimStatusColors[notification.claimStatus]}
                      >
                        {claimStatusLabels[notification.claimStatus]}
                      </Tag>
                    </div>
                    <p>{notification.content}</p>
                    <span>
                      {messageTime(notification.createdAt)}
                      <em>查看认领</em>
                    </span>
                  </button>
                ))
              )}
            </div>
          </>
        ) : !activeConversation ? (
          <div className="chat-empty">
            <Empty
              description={
                conversations.length > 0
                  ? '请选择会话查看消息'
                  : '认领申请通过后，可联系对方处理归还事宜'
              }
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            />
          </div>
        ) : (
          <>
            <header className="chat-header">
              <Avatar
                className="chat-user-avatar"
                size={42}
                src={activeConversation.otherAvatarUrl}
              >
                {activeConversation.otherUsername.slice(0, 1).toUpperCase()}
              </Avatar>
              <div className="chat-heading-copy">
                <strong>{activeConversation.otherUsername}</strong>
              </div>
              <div className="chat-header-actions">
                <Button
                  className="chat-header-action"
                  icon={<EyeOutlined />}
                  size="small"
                  onClick={() =>
                    setSelectedItemId(activeConversation.itemId)
                  }
                >
                  查看物品
                </Button>
                <Button
                  className="chat-header-action"
                  icon={<FileTextOutlined />}
                  size="small"
                  onClick={() =>
                    navigate(`/claims/${activeConversation.claimId}`)
                  }
                >
                  查看认领
                </Button>
              </div>
            </header>

            <div className="chat-message-list">
              {threadLoading ? (
                <div className="chat-loading">
                  <Spin />
                </div>
              ) : threadError ? (
                <Alert message={threadError} showIcon type="error" />
              ) : messages.length === 0 ? (
                <div className="chat-start" />
              ) : (
                messages.map((chatMessage) => {
                  if (chatMessage.messageType === 'SYSTEM') {
                    return (
                      <div
                        className="system-message"
                        key={chatMessage.id}
                      >
                        <span>{chatMessage.content}</span>
                      </div>
                    )
                  }

                  const ownMessage =
                    chatMessage.senderId === user?.id
                  return (
                    <div
                      className={`chat-message${ownMessage ? ' own' : ''}`}
                      key={chatMessage.id}
                    >
                      {!ownMessage && (
                        <Avatar
                          size={30}
                          src={chatMessage.senderAvatarUrl}
                        >
                          {chatMessage.senderUsername.slice(0, 1).toUpperCase()}
                        </Avatar>
                      )}
                      <div className="chat-message-content">
                        <span className="chat-message-meta">
                          <span className="chat-message-sender">
                            {ownMessage ? '我' : chatMessage.senderUsername}
                          </span>
                          <time>{messageTime(chatMessage.createdAt)}</time>
                        </span>
                        {chatMessage.messageType === 'IMAGE' &&
                        chatMessage.imageUrl ? (
                          <div className="chat-image-bubble">
                            <Image
                              alt="聊天图片"
                              preview
                              src={chatMessage.imageUrl}
                            />
                          </div>
                        ) : (
                          <div className="chat-bubble">
                            {chatMessage.content}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
              <div ref={messageEndRef} />
            </div>

            {activeConversation.claimStatus === 'APPROVED' ? (
              <div className="chat-composer">
                <input
                  accept="image/jpeg,image/png,image/webp"
                  className="chat-image-input"
                  onChange={handleImageSelection}
                  ref={imageInputRef}
                  type="file"
                />
                <Button
                  aria-label="发送图片"
                  disabled={sending}
                  icon={<PictureOutlined />}
                  loading={imageSending}
                  onClick={() => imageInputRef.current?.click()}
                  title="发送图片"
                />
                <Input.TextArea
                  autoSize={{ minRows: 1, maxRows: 4 }}
                  maxLength={1000}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  placeholder="输入消息，Enter 发送，Shift + Enter 换行"
                  value={draft}
                />
                <Button
                  icon={<SendOutlined />}
                  disabled={imageSending}
                  loading={sending}
                  onClick={() => void sendMessage()}
                  type="primary"
                >
                  发送
                </Button>
              </div>
            ) : (
              <div className="chat-composer-locked">
                {activeConversation.claimStatus === 'PENDING'
                  ? '认领申请正在审核中，通过后即可发送消息'
                  : activeConversation.claimStatus === 'REJECTED'
                    ? '该认领申请未通过，无法继续沟通'
                    : '该认领申请已取消，无法继续沟通'}
              </div>
            )}
          </>
        )}
      </section>

      <ItemDetailModal
        itemId={selectedItemId}
        onClose={() => setSelectedItemId(null)}
      />
    </div>
  )
}

export default MessagesPage
