'use client'
import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import {
  TrendingUp, TrendingDown, Users, FolderKanban, IndianRupee,
  AlertTriangle, Clock, CheckCircle, Zap, CalendarCheck,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts'
import { Badge, projectStatusVariant, workloadVariant } from '@/components/ui/Badge'
import { formatCurrency, formatDate, daysLeft } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import Link from 'next/link'

const PIE_COLORS = ['#7c3aed', '#6d28d9', '#5b21b6', '#4c1d95', '#a78bfa', '#c4b5fd']

function MoMChip({ val }: { val: number }) {
  const up = val >= 0
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${up ? 'text-emerald-600' : 'text-red-500'}`}>
      {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      {Math.abs(val)}%
    </span>
  )
}

function StatCard({ label, value, sub, icon: Icon, color = 'text-brand-600', mom }: {
  label: string; value: string; sub?: string; icon: React.ElementType; color?: string; mom?: number
}) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</p>
          <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
          {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
        </div>
        <div className={`p-2.5 rounded-xl bg-slate-50`}>
          <Icon className={`w-5 h-5 ${color}`} />
        </div>
      </div>
      {mom !== undefined && (
        <div className="flex items-center gap-1">
          <MoMChip val={mom} />
          <span className="text-xs text-slate-400">vs last month</span>
        </div>
      )}
    </div>
  )
}

function UtilBar({ util, status }: { util: number; status: string }) {
  const color = status === 'Overloaded' ? 'bg-red-500' : status === 'Balanced' ? 'bg-emerald-500' : 'bg-blue-400'
  return (
    <div className="util-bar">
      <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${Math.min(100, util)}%` }} />
    </div>
  )
}

export default function DashboardPage() {
  const { data: session } = useSession()
  const [data, setData] = useState<Record<string, unknown> | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard').then(r => r.json()).then(setData).finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner />
  if (!data) return null

  const d = data as {
    revenueThis: number; revenueLast: number; revenueMoM: number
    newClientsThis: number; newClientsLast: number
    completedThis: number; completedLast: number
    leads: number; inDiscussion: number; activeProjects: number; totalClients: number
    totalBudget: number; totalReceived: number; totalPending: number
    upcomingPayments: Array<{ id: number; project: { projectName: string; client: { name: string } }; finalAmount: number; amountReceived: number; expectedPaymentDate: string }>
    dueThisWeek: Array<{ id: number; projectName: string; client: { name: string }; projectStatus: string; payment: { paymentStatus: string } | null }>
    blockedTasks: number; noFollowup: number
    workload: Array<{ id: number; name: string; department: string; capacity: number; assigned: number; logged: number; util: number; status: string }>
    monthlyRevenue: Array<{ month: string; received: number; total: number }>
    overdueProjects: Array<{ id: number; projectName: string; client: { name: string }; dueDate: string }>
  }

  const workloadDeptData = d.workload.reduce<Record<string, number>>((acc, m) => {
    acc[m.department] = (acc[m.department] ?? 0) + m.assigned
    return acc
  }, {})
  const deptChartData = Object.entries(workloadDeptData).map(([dept, hours]) => ({ dept, hours }))

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {session?.user?.name?.split(' ')[0]} 👋</h1>
          <p className="text-slate-500 text-sm mt-1">Here&apos;s your agency overview for today</p>
        </div>
        <div className="flex gap-2">
          <Link href="/projects" className="btn-primary">
            <Zap className="w-4 h-4" /> New Project
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Revenue (This Month)" value={formatCurrency(d.revenueThis)} sub={`Last: ${formatCurrency(d.revenueLast)}`} icon={IndianRupee} color="text-brand-600" mom={d.revenueMoM} />
        <StatCard label="Active Projects" value={d.activeProjects.toString()} sub={`${d.leads} leads · ${d.inDiscussion} discussing`} icon={FolderKanban} color="text-blue-600" />
        <StatCard label="Total Clients" value={d.totalClients.toString()} sub={`+${d.newClientsThis} this month`} icon={Users} color="text-emerald-600" mom={d.newClientsLast > 0 ? Math.round(((d.newClientsThis - d.newClientsLast) / d.newClientsLast) * 100) : 0} />
        <StatCard label="Revenue Pending" value={formatCurrency(d.totalPending)} sub={`Received: ${formatCurrency(d.totalReceived)}`} icon={IndianRupee} color="text-amber-600" />
      </div>

      {/* Alerts */}
      {(d.overdueProjects.length > 0 || d.blockedTasks > 0 || d.noFollowup > 0) && (
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-slate-700">Action Required</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {d.overdueProjects.length > 0 && (
              <Link href="/projects?status=Active" className="flex items-center gap-1.5 bg-red-50 text-red-700 text-xs font-medium px-3 py-1.5 rounded-full hover:bg-red-100 transition-colors">
                <AlertTriangle className="w-3 h-3" /> {d.overdueProjects.length} overdue project{d.overdueProjects.length > 1 ? 's' : ''}
              </Link>
            )}
            {d.blockedTasks > 0 && (
              <Link href="/projects" className="flex items-center gap-1.5 bg-orange-50 text-orange-700 text-xs font-medium px-3 py-1.5 rounded-full hover:bg-orange-100 transition-colors">
                <Clock className="w-3 h-3" /> {d.blockedTasks} blocked task{d.blockedTasks > 1 ? 's' : ''}
              </Link>
            )}
            {d.noFollowup > 0 && (
              <Link href="/projects" className="flex items-center gap-1.5 bg-amber-50 text-amber-700 text-xs font-medium px-3 py-1.5 rounded-full hover:bg-amber-100 transition-colors">
                <CalendarCheck className="w-3 h-3" /> {d.noFollowup} without follow-up
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Revenue chart */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="section-title mb-4">Revenue (6 months)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={d.monthlyRevenue} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="received" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Received" />
              <Bar dataKey="total" fill="#ddd6fe" radius={[4, 4, 0, 0]} name="Total Budget" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Dept workload */}
        <div className="card p-5">
          <h3 className="section-title mb-4">Team Load by Dept</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={deptChartData} dataKey="hours" nameKey="dept" cx="50%" cy="50%" outerRadius={70} label={({ dept, percent }) => `${dept} ${Math.round(percent * 100)}%`} labelLine={false} fontSize={10}>
                {deptChartData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Legend iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Team Workload */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Team Workload This Week</h3>
          <Link href="/capacity" className="text-xs text-brand-600 font-medium hover:underline">View full →</Link>
        </div>
        <div className="space-y-3">
          {d.workload.map(m => (
            <div key={m.id} className="flex items-center gap-4">
              <div className="w-28 text-sm font-medium text-slate-700 truncate">{m.name}</div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-400">{m.assigned}h / {m.capacity}h</span>
                  <Badge variant={workloadVariant(m.status)}>{m.status}</Badge>
                </div>
                <UtilBar util={m.util} status={m.status} />
              </div>
              <div className="w-12 text-right text-sm font-bold text-slate-600">{m.util}%</div>
            </div>
          ))}
          {d.workload.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No team members found.</p>}
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Due this week */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Due This Week</h3>
            <span className="badge bg-brand-50 text-brand-700">{d.dueThisWeek.length}</span>
          </div>
          {d.dueThisWeek.length === 0 ? (
            <div className="text-center py-6 text-slate-400">
              <CheckCircle className="w-8 h-8 mx-auto mb-2 text-emerald-400" />
              <p className="text-sm font-medium">No projects due this week 🎉</p>
            </div>
          ) : (
            <div className="space-y-2">
              {d.dueThisWeek.map(p => (
                <Link key={p.id} href={`/projects/${p.id}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors group">
                  <div>
                    <p className="text-sm font-medium text-slate-700 group-hover:text-brand-600">{p.projectName}</p>
                    <p className="text-xs text-slate-400">{p.client.name}</p>
                  </div>
                  <Badge variant={projectStatusVariant(p.projectStatus)}>{p.projectStatus}</Badge>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming payments */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Upcoming Payments</h3>
            <Link href="/payments" className="text-xs text-brand-600 font-medium hover:underline">View all →</Link>
          </div>
          {d.upcomingPayments.length === 0 ? (
            <div className="text-center py-6 text-slate-400">
              <IndianRupee className="w-8 h-8 mx-auto mb-2 text-emerald-400" />
              <p className="text-sm font-medium">No payments due soon 🎉</p>
            </div>
          ) : (
            <div className="space-y-2">
              {d.upcomingPayments.map(p => {
                const pending = p.finalAmount - p.amountReceived
                const dl = daysLeft(p.expectedPaymentDate)
                return (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors">
                    <div>
                      <p className="text-sm font-medium text-slate-700">{p.project.projectName}</p>
                      <p className="text-xs text-slate-400">{p.project.client.name} · Due {formatDate(p.expectedPaymentDate)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-amber-600">{formatCurrency(pending)}</p>
                      <p className="text-xs text-slate-400">{dl !== null ? `${dl}d left` : ''}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
