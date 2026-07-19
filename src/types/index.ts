import type { UserRole } from "@prisma/client"

export type { UserRole }

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  message?: string
  error?: {
    code: string
    message: string
  }
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export interface SessionUser {
  id: string
  email: string
  name: string | null
  image: string | null
  role: UserRole
  isVerified: boolean
}

export interface UserProfile {
  id: string
  email: string
  name: string | null
  image: string | null
  role: UserRole
  isVerified: boolean
  isActive: boolean
  createdAt: Date
  lastLoginAt: Date | null
  settings: {
    theme: string
    emailNotifications: boolean
    twoFactorEnabled: boolean
    locale: string
  }
}

export interface SessionInfo {
  id: string
  ipAddress: string | null
  userAgent: string | null
  createdAt: Date
  expires: Date
  isActive: boolean
}

export interface AuditLogEntry {
  id: string
  action: string
  entity: string | null
  entityId: string | null
  metadata: unknown
  ipAddress: string | null
  userAgent: string | null
  createdAt: Date
  user: {
    id: string
    email: string
    name: string | null
  } | null
}

export interface AdminUser {
  id: string
  uid: number
  email: string
  name: string | null
  image: string | null
  role: UserRole
  isActive: boolean
  isVerified: boolean
  createdAt: Date
  lastLoginAt: Date | null
  bannedAt: Date | null
  banReason: string | null
}
