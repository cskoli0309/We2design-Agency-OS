'use client'
import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { UserCog, Clock, AlertTriangle, CheckCircle, Info, ChevronDown, ChevronUp } from 'lucide-react'
import { Badge, workloadVariant } from '@/components/ui/Badge'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import Link from 'next/link'

type TaskAssignment = {
  id: number; title: string; estimatedHours: number; status: string; dueDate?: string
  project: { id: number; projectName: string; projectStatus: string; priority: string; client: { name: string } }
}

type MemberCapacity = {
  id: number; name: string; email: string; department: string
  weeklyCapacityHrs: number; costRatePerHour?: number
  assigned: number; logged: number; util: number; status: string; available: number
  taskAssignments: TaskAssignment[]
}

type CapacityData = {
  members: MemberCapacity[]
  totalCapacity: number; totalAssigned: number; totalLogged: number
}

function UtilBar({ util, status }: { util: number; status: string }) {
  const color = status === 'Overloaded' ? 'bg-red-500' : status === 'Balanced' ? 'bg-emerald-500' : 'bg-blue-400'
  return (
    <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.min(100, util)}%` }} />
    </div>
  )
}

function MemberCard({ member, isMe }: { member: MemberCapacity; isMe: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const statusIcon = member.status === 'Overloaded' ? <AlertTriangle className="w-3.5 h-3.5 text-red-500" /> :
    member.status === 'Balanced' ? <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> :
    <Info className="w-3.5 h-3.5 text-blue-400" />

  return (
    <div className={`card p-5 transition-all ${isMe ? 'ring-2 ring-brand-400' : ''}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
            {member.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-semibold text-slate-800">{member.name}</p>
              {isMe && <span className="badge bg-brand-100 text-brand-700 text-xs">You</span>}
            </div>
            <p className="text-xs text-slate-400">{member.department}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {statusIcon}
          <Badge variant={workloadVariant(member.status)}>{member.status}</Badge>
        </div>
      </div>

      {/* Utilization bar */}
      <div className="mb-3">
        <div className="flex justify-between text-xs text-slate-500 mb-1.5">
          <span>Utilization</span>
          <span className="font-bold text-slate-700">{member.util}%</span>
        </div>
        <UtilBar util={member.util} status={member.status} />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="bg-slate-50 rounded-lg p-2">
          <p className="font-bold text-slate-700">{member.weeklyCapacityHrs}h</p>
          <p className="text-slate-400">Capacity</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-2">
          <p className={`font-bold ${member.assigned > member.weeklyCapacityHrs ? 'text-red-600' : 'text-brand-600'}`}>{member.assigned}h</p>
          <p className="text-slate-400">Assigned</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-2">
          <p className="font-bold text-emerald-600">{member.logged}h</p>
          <p className="text-slate-400">Logged</p>
        </div>
      </div>

      {member.assigned > member.weeklyCapacityHrs && (
        <div className="mt-3 bg-red-50 text-red-700 text-xs px-3 py-2 rounded-lg">
          ⚠ Overloaded by {member.assigned - member.weeklyCapacityHrs}h. Reassign or extend timeline.
        </div>
      )}
      {member.util < 40 && member.taskAssignments.length === 0 && (
        <div className="mt-3 bg-blue-50 text-blue-700 text-xs px-3 py-2 rounded-lg">
          💡 Underutilized — {member.available}h available this week.
        </div>
      )}

      {/* Drill-down */}
      {member.taskAssignments.length > 0 && (
        <div className="mt-3 border-t border-slate-100 pt-3">
          <button onClick={() => setExpanded(!expanded)} className="flex items-center justify-between w-full text-xs font-medium text-slate-600 hover:text-brand-600 transition-colors">
            <span>{member.taskAssignments.length} active task{member.taskAssignments.length !== 1 ? 's' : ''}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          {expanded && (
            <div className="mt-2 space-y-1.5">
              {member.taskAssignments.map(t => (
                <div key={t.id} className="flex items-start justify-between bg-slate-50 rounded-lg px-3 py-2">
                  <div>
                    <Link href={`/projects/${t.project.id}`} className="text-xs font-medium text-slate-700 hover:text-brand-600">{t.title}</Link>
                    <p className="text-xs text-slate-400">{t.project.client.name} · {t.project.projectName}</p>
                  </div>
                  <span className="text-xs text-brand-600 font-bold ml-2 flex-shrink-0">{t.estimatedHours}h</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function CapacityPage() {
  const { data: session } = useSession()
  const [data, setData] = useState<CapacityData | null>(null)
  const [loading, setLoading] = useState(true)
  const [founderView, setFounderView] = useState(false)

  useEffect(() => {
    fetch('/api/capacity').then(r => r.json()).then(setData).finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner />
  if (!data) return null

  const displayMembers = founderView
    ? data.members.filter(m => m.email === session?.user?.email)
    : data.members

  const teamUtil = data.totalCapacity > 0 ? Math.round((data.totalAssigned / data.totalCapacity) * 100) : 0
  const overloadedCount = data.members.filter(m => m.status === 'Overloaded').length
  const underCount = data.members.filter(m => m.status === 'Underutilized').length

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Capacity & Workload</h1>
          <p className="text-sm text-slate-500 mt-0.5">Team capacity vs assigned hours this week</p>
        </div>
        <button
          onClick={() => setFounderView(!founderView)}
          className={`btn-secondary ${founderView ? 'bg-brand-50 border-brand-200 text-brand-700' : ''}`}
        >
          <UserCog className="w-4 h-4" />
          {founderView ? 'Showing: My View' : 'Founder View'}
        </button>
      </div>

      {/* Team summary */}
      {!founderView && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="stat-card">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Team Capacity</p>
            <p className="text-2xl font-bold text-slate-800">{data.totalCapacity}h</p>
            <p className="text-xs text-slate-400">per week</p>
          </div>
          <div className="stat-card">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Assigned</p>
            <p className={`text-2xl font-bold ${data.totalAssigned > data.totalCapacity ? 'text-red-600' : 'text-brand-600'}`}>{data.totalAssigned}h</p>
            <p className="text-xs text-slate-400">{teamUtil}% utilization</p>
          </div>
          <div className="stat-card">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Logged</p>
            <p className="text-2xl font-bold text-emerald-600">{data.totalLogged}h</p>
            <p className="text-xs text-slate-400">this week</p>
          </div>
          <div className="stat-card">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Overloaded</p>
            <p className={`text-2xl font-bold ${overloadedCount > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{overloadedCount}</p>
            <p className="text-xs text-slate-400">{underCount} underutilized</p>
          </div>
        </div>
      )}

      {/* Team overview bar */}
      {!founderView && (
        <div className="card p-5">
          <h3 className="section-title mb-4">Team Overview</h3>
          <div className="space-y-4">
            {data.members.map(m => (
              <div key={m.id} className="flex items-center gap-4">
                <div className="w-32 text-sm font-medium text-slate-700 truncate flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold flex-shrink-0">{m.name.charAt(0)}</div>
                  {m.name.split(' ')[0]}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span>{m.department}</span>
                    <span>{m.assigned}h / {m.weeklyCapacityHrs}h</span>
                  </div>
                  <UtilBar util={m.util} status={m.status} />
                </div>
                <div className="w-24 flex items-center justify-end gap-2">
                  <Badge variant={workloadVariant(m.status)} className="text-xs">{m.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Member cards */}
      <div>
        <h3 className="section-title mb-4">
          {founderView ? `Your Workload, ${session?.user?.name?.split(' ')[0]}` : 'Team Drill-Down'}
        </h3>
        {displayMembers.length === 0 ? (
          <div className="card p-8 text-center text-slate-400">
            <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No data found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {displayMembers.map(m => (
              <MemberCard key={m.id} member={m} isMe={m.email === session?.user?.email} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
