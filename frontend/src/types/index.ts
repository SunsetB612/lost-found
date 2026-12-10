export type ItemType = 'LOST' | 'FOUND'

export type ItemStatus =
  | 'OPEN'
  | 'CLAIMING'
  | 'AWAITING_RETURN'
  | 'RESOLVED'
  | 'CLOSED'

export type ClaimStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'

export interface User {
  id: number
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
  status: ItemStatus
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
}

export interface ProfileData {
  id: number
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
  id: number
  item: ItemSummary
  totalScore: number
  reasons: string[]
}
