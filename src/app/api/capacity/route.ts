import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { startOfWeek, endOfWeek } from 'date-fns'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 })
  const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 })

  const members = await prisma.user.findMany({
    where: { active: true },
    select: {
      id: true, name: true, email: true, department: true,
      weeklyCapacityHrs: true, costRatePerHour: true,
      taskAssignments: {
        where: { status: { notIn: ['Done'] } },
        select: {
          id: true, title: true, estimatedHours: true, status: true, dueDate: true,
          project: {
            select: {
              id: true, projectName: true, projectStatus: true, priority: true,
              client: { select: { name: true } },
            },
          },
        },
      },
    },
    orderBy: { name: 'asc' },
  })

  const weeklyLogs = await prisma.timeLog.groupBy({
    by: ['userId'],
    where: { date: { gte: weekStart, lte: weekEnd } },
    _sum: { hours: true },
  })

  const data = members.map(m => {
    const assigned = m.taskAssignments.reduce((s, t) => s + t.estimatedHours, 0)
    const logged = weeklyLogs.find(l => l.userId === m.id)?._sum.hours ?? 0
    const util = m.weeklyCapacityHrs > 0 ? (assigned / m.weeklyCapacityHrs) * 100 : 0
    const status = util > 90 ? 'Overloaded' : util >= 60 ? 'Balanced' : 'Underutilized'
    const available = Math.max(0, m.weeklyCapacityHrs - assigned)
    return { ...m, assigned, logged, util: Math.round(util), status, available }
  })

  const totalCapacity = members.reduce((s, m) => s + m.weeklyCapacityHrs, 0)
  const totalAssigned = data.reduce((s, m) => s + m.assigned, 0)
  const totalLogged = data.reduce((s, m) => s + m.logged, 0)

  return NextResponse.json({ members: data, totalCapacity, totalAssigned, totalLogged })
}
