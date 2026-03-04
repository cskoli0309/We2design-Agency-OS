'use client'
import { useEffect, useState } from 'react'
import { Activity, User, FolderKanban, CreditCard, CheckSquare, Wrench } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import Link from 'next/link'

type Log = {
  id: number; entity: string; entityId?: number; action: string; details?: string; createdAt: string
  user?: { id: number; name: string; department: string }
  project?: { id: number; projectName: string }
}

const ENTITY_ICONS: Record<string, React.ElementType> = {
  Project: FolderKanban, Payment: CreditCard, Task: CheckSquare, User: User, Client: User, Vendor: Wrench,
}

const ACTION_COLORS: Record<string, string> = {
  Created: 'bg-emerald-500', Updated: 'bg-blue-500', Deleted: 'bg-red-500',
  'Status Changed': 'bg-brand-500', Deactivated: 'bg-slate-400',
}

export default function ActivityPage() {
  const [logs, setLogs] = useState<Log[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/activity?limit=100').then(r => r.json()).then(setLogs).finally(() => setLoading(false))
  }, [])

  // Group by date
  const grouped: Record<string, Log[]> = {}
  logs.forEach(l => {
    const date = new Date(l.createdAt).toDateString()
    if (!grouped[date]) grouped[date] = []
    grouped[date].push(l)
  })

  return (
    <div className="space-y-5 fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Activity Log</h1>
        <p className="text-sm text-slate-500 mt-0.5">Everything that happened in your workspace</p>
      </div>

      {loading ? <LoadingSpinner /> : logs.length === 0 ? (
        <div className="card p-12 text-center">
          <Activity className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">No activity yet</p>
          <p className="text-slate-400 text-sm mt-1">Actions will appear here as your team works.</p>
        </div>
      ) : (
        Object.entries(grouped).map(([date, entries]) => (
          <div key={date}>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">{date}</p>
            <div className="card overflow-hidden">
              <div className="divide-y divide-slate-50">
                {entries.map(log => {
                  const Icon = ENTITY_ICONS[log.entity] ?? Activity
                  const dotColor = ACTION_COLORS[log.action] ?? 'bg-slate-300'
                  return (
                    <div key={log.id} className="flex items-start gap-4 p-4 hover:bg-slate-50/50 transition-colors">
                      {/* Timeline dot + icon */}
                      <div className="flex flex-col items-center flex-shrink-0 mt-0.5">
                        <div className={`w-2 h-2 rounded-full ${dotColor}`} />
                      </div>
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-4 h-4 text-slate-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium text-slate-800 text-sm">{log.user?.name ?? 'System'}</span>
                          <span className={`badge text-xs ${dotColor.replace('bg-', 'bg-').replace('500', '100')} ${dotColor.replace('bg-', 'text-').replace('500', '700')}`}>{log.action}</span>
                          <span className="text-sm text-slate-500">{log.entity.toLowerCase()}</span>
                          {log.project && (
                            <Link href={`/projects/${log.project.id}`} className="text-sm text-brand-600 hover:underline font-medium">
                              {log.project.projectName}
                            </Link>
                          )}
                        </div>
                        {log.details && <p className="text-xs text-slate-400 mt-0.5">{log.details}</p>}
                      </div>
                      <time className="text-xs text-slate-400 flex-shrink-0">
                        {new Date(log.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </time>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
