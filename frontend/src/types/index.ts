export type ItemType = 'LOST' | 'FOUND'

export type ItemStatus =
  | 'OPEN'
  | 'CLAIMING'
  | 'RESOLVED'
  | 'CLOSED'

export type ClaimStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'

export type MessageType = 'TEXT' | 'IMAGE' | 'SYSTEM'

export interface User {
  id: number
  email: string
  username: string
  avatarUrl?: string
  status: 'ACTIVE' | 'DISABLED'
}

export interface ItemSummary {
  id: number
  title: string
  description: string
  type: ItemType
  category: string
  color?: string
  location: string
  eventTime: string
  imageUrl?: string
  imageUrls?: string[]
  status: ItemStatus
  myClaimId?: number
  myClaimStatus?: ClaimStatus
  myClaimAttemptCount?: number
  createdAt: string
}

export interface ItemDetail extends ItemSummary {
  ownerId: number
  ownerUsername: string
  ownerAvatarUrl?: string
  questions: string[]
  updatedAt: string
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface ClaimQuestion {
  id: number
  questionText: string
}

export interface ClaimAnswer {
  questionId: number
  questionText: string
  answerText: string
}

export interface Claim {
  id: number
  itemId: number
  itemTitle: string
  itemImageUrl?: string
  ownerId: number
  ownerUsername: string
  claimantId: number
  claimantUsername: string
  note?: string
  status: ClaimStatus
  rejectReason?: string
  answers: ClaimAnswer[]
  reviewedAt?: string
  createdAt: string
  attemptCount: number
  canRetry: boolean
}

export interface Conversation {
  claimId: number
  itemId: number
  itemTitle: string
  itemImageUrl?: string
  otherUserId: number
  otherUsername: string
  otherAvatarUrl?: string
  latestMessage?: string
  latestMessageAt?: string
  unreadCount: number
  claimStatus: ClaimStatus
}

export interface ChatMessage {
  id: number
  claimId: number
  senderId: number
  senderUsername: string
  senderAvatarUrl?: string
  content: string
  imageUrl?: string
  messageType: MessageType
  readAt?: string
  createdAt: string
}

export interface SystemNotification {
  id: number
  claimId: number
  itemId: number
  itemTitle: string
  itemImageUrl?: string
  content: string
  claimStatus: ClaimStatus
  readAt?: string
  createdAt: string
}

export interface UnreadCount {
  unreadCount: number
}

export interface ProfileData {
  id: number
  email: string
  username: string
  avatarUrl?: string
  status: 'ACTIVE' | 'DISABLED'
  createdAt: string
  publishedItems: number
  lostItems: number
  foundItems: number
  activeItems: number
  resolvedItems: number
  submittedClaims: number
  pendingSubmittedClaims: number
  approvedClaims: number
  receivedClaims: number
  pendingReceivedClaims: number
}

export interface MatchCandidate {
  matchId: number
  item: ItemSummary
  score: number
  level: 'HIGH' | 'POSSIBLE'
  reasons: string[]
}

export interface MatchGroup {
  ownItemId: number
  ownItemTitle: string
  ownItemType: ItemType
  ownItemImageUrl?: string
  candidates: MatchCandidate[]
}

export interface MatchUnreadCount {
  unreadCount: number
}

export interface MatchUpdateNotification {
  id: number
  content: string
  readAt?: string
  createdAt: string
}
