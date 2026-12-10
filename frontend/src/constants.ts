import type { ClaimStatus, ItemStatus, ItemType } from './types'

export const categoryOptions = [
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

export const categoryLabels = Object.fromEntries(
  categoryOptions.map((option) => [option.value, option.label]),
) as Record<string, string>

export const colorOptions = [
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

export const locationOptions = [
  '教学楼',
  '图书馆',
  '食堂',
  '宿舍区',
  '体育场',
  '校门',
  '其他',
].map((value) => ({ value, label: value }))

export const typeLabels: Record<ItemType, string> = {
  LOST: '遗失',
  FOUND: '招领',
}

export const statusLabels: Record<ItemStatus, string> = {
  OPEN: '进行中',
  CLAIMING: '认领中',
  AWAITING_RETURN: '待归还',
  RESOLVED: '已完成',
  CLOSED: '已关闭',
}

export const statusColors: Record<ItemStatus, string> = {
  OPEN: 'green',
  CLAIMING: 'blue',
  AWAITING_RETURN: 'gold',
  RESOLVED: 'cyan',
  CLOSED: 'default',
}

export const claimStatusLabels: Record<ClaimStatus, string> = {
  PENDING: '等待审核',
  APPROVED: '已通过',
  REJECTED: '已拒绝',
  CANCELLED: '已取消',
}

export const claimStatusColors: Record<ClaimStatus, string> = {
  PENDING: 'processing',
  APPROVED: 'success',
  REJECTED: 'error',
  CANCELLED: 'default',
}
