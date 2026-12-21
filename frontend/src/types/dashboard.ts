export type OrderStatus =
  | 'PENDING_ADMIN_REVIEW'
  | 'UNDER_REVIEW'
  | 'WAITING_FOR_CUSTOMER_APPROVAL'
  | 'CONFIRMED'
  | 'RIDER_ASSIGNED'
  | 'OUT_FOR_DELIVERY'
  | 'REACHED_CUSTOMER'
  | 'DELIVERED'
  | 'DELIVERY_FAILED'
  | 'CANCELLED'

export interface WeeklyOrderPoint {
  date: string
  day: string
  count: number
}

export interface AdminRecentOrder {
  id: string
  orderNumber: string
  status: OrderStatus
  updatedAt: string
  customerName: string | null
}

export interface RefillDuePreviewItem {
  customerId: string
  customerName: string
  orderNumber: string
  medicinesText: string
}

export interface AdminSummary {
  totalCustomers: number
  totalOrders: number
  newRequests: number
  underReview: number
  awaitingApproval: number
  confirmedOrders?: number
  activeRiders: number
  availableRiders?: number
  inactiveRiders: number
  assignedDeliveries: number
  outForDelivery?: number
  deliveredOrders: number
  failedDeliveries: number
  todayRevenuePaise: number
  pendingPayments: number
  cashSettlementPendingPaise?: number
  weeklyOrderVolume?: WeeklyOrderPoint[]
  refillReminderDays?: number
  refillReminderMinutes?: number | null
  refillDueCount?: number
  refillDuePreview?: RefillDuePreviewItem[]
  recentOrders?: AdminRecentOrder[]
}

export interface RecentOrder {
  id: string
  orderNumber: string
  status: OrderStatus
  createdAt: string
}

export interface CustomerSummary {
  totalOrders: number
  activeOrders: number
  pendingApprovals: number
  completedDeliveries: number
  weeklyOrderVolume?: WeeklyOrderPoint[]
  recentOrders: RecentOrder[]
}

export interface RiderSummary {
  assignedDeliveries: number
  pendingDeliveries: number
  outForDelivery: number
  completedDeliveries: number
  failedDeliveries: number
  cashCollectedPaise: number
  cashSettlementPendingPaise: number
}

export interface AppNotification {
  id: string
  type: string
  title: string
  message: string
  orderId: string | null
  isRead: boolean
  createdAt: string
}
