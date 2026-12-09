export type ItemType = 'LOST' | 'FOUND'

export type ItemStatus = 'OPEN' | 'CLAIMING' | 'RESOLVED' | 'CLOSED'

export type ClaimStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'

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

export interface MatchCandidate {
  id: number
  item: ItemSummary
  totalScore: number
  reasons: string[]
}
