import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { differenceInDays, format, parseISO, isAfter, startOfMonth, endOfMonth } from 'date-fns'
import { prisma } from './db'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '—'
  try {
    const d = typeof date === 'string' ? parseISO(date) : date
    return format(d, 'dd MMM yyyy')
  } catch {
    return '—'
  }
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function calcTimelineDays(
  start?: Date | string | null,
  end?: Date | string | null,
): number | null {
  if (!start || !end) return null
  const s = typeof start === 'string' ? parseISO(start) : start
  const e = typeof end === 'string' ? parseISO(end) : end
  return Math.max(0, differenceInDays(e, s))
}

export function isOverdue(
  dueDate?: Date | string | null,
  status?: string,
): boolean {
  if (!dueDate) return false
  if (status === 'Completed' || status === 'Cancelled') return false
  const d = typeof dueDate === 'string' ? parseISO(dueDate) : dueDate
  return isAfter(new Date(), d)
}

export function calcPaymentStatus(total: number, received: number): string {
  if (received <= 0) return 'Unpaid'
  if (received >= total) return 'Paid'
  return 'Partial'
}

export function calcRiskScore(project: {
  dueDate?: Date | string | null
  projectStatus: string
  nextFollowupDate?: Date | string | null
  payment?: { amountReceived: number; finalAmount: number } | null
  tasks?: { status: string }[]
}): number {
  let score = 0
  if (isOverdue(project.dueDate, project.projectStatus)) score += 2
  if (project.payment && project.payment.amountReceived < project.payment.finalAmount) score += 1
  if (!project.nextFollowupDate) score += 1
  if (project.tasks?.some(t => t.status === 'Blocked')) score += 1
  return score
}

export function getUtilizationStatus(pct: number): 'Overloaded' | 'Balanced' | 'Underutilized' {
  if (pct > 90) return 'Overloaded'
  if (pct >= 60) return 'Balanced'
  return 'Underutilized'
}

export function monthRange(monthsAgo = 0) {
  const d = new Date()
  d.setMonth(d.getMonth() - monthsAgo)
  return { start: startOfMonth(d), end: endOfMonth(d) }
}

export async function logActivity(
  userId: number | undefined,
  projectId: number | undefined,
  entity: string,
  entityId: number | undefined,
  action: string,
  details?: string,
) {
  await prisma.activityLog.create({
    data: {
      userId: userId ?? null,
      projectId: projectId ?? null,
      entity,
      entityId: entityId ?? null,
      action,
      details: details ?? null,
    },
  })
}

export function daysLeft(dueDate?: Date | string | null): number | null {
  if (!dueDate) return null
  const d = typeof dueDate === 'string' ? parseISO(dueDate) : dueDate
  return differenceInDays(d, new Date())
}
