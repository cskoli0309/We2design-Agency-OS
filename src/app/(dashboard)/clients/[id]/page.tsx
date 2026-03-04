'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Mail, Phone, FolderKanban, Building2 } from 'lucide-react'
import { Badge, projectStatusVariant, paymentVariant } from '@/components/ui/Badge'
import { formatCurrency, formatDate } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import Link from 'next/link'

type Client = {
  id: number; name: string; company?: string; email?: string; phone?: string; location?: string; acquisitionSource: string; status: string; notes?: string; createdAt: string
  projects: { id: number; projectName: string; workType: string; projectStatus: string; priority: string; dueDate?: string; payment: { finalAmount: number; amountReceived: number; paymentStatus: string } | null; tasks: { status: string }[] }[]
}

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [client, setClient] = useState<Client | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/clients/${id}`).then(r => r.json()).then(setClient).finally(() => setLoading(false))
  }, [id])

  if (loading) return <LoadingSpinner />
  if (!client) return <div className="text-center py-16 text-slate-400">Client not found.</div>

  const totalBudget = client.projects.reduce((s, p) => s + (p.payment?.finalAmount ?? 0), 0)
  const totalReceived = client.projects.reduce((s, p) => s + (p.payment?.amountReceived ?? 0), 0)

  return (
    <div className="space-y-5 fade-in max-w-5xl">
      <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="card p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{client.name}</h1>
            {client.company && <p className="text-slate-500 flex items-center gap-1 mt-1"><Building2 className="w-4 h-4" />{client.company}</p>}
          </div>
          <Badge variant={client.status === 'Active' ? 'success' : 'gray'}>{client.status}</Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          {client.email && <div className="flex items-center gap-2 text-slate-600"><Mail className="w-4 h-4 text-slate-400" />{client.email}</div>}
          {client.phone && <div className="flex items-center gap-2 text-slate-600"><Phone className="w-4 h-4 text-slate-400" />{client.phone}</div>}
          <div className="text-slate-500">Source: <span className="font-medium text-slate-700">{client.acquisitionSource}</span></div>
          <div className="text-slate-500">Since: <span className="font-medium text-slate-700">{formatDate(client.createdAt)}</span></div>
        </div>
        {client.notes && <p className="text-sm text-slate-500 mt-4 pt-4 border-t border-slate-100">{client.notes}</p>}
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center"><p className="text-2xl font-bold text-brand-600">{client.projects.length}</p><p className="text-xs text-slate-400">Projects</p></div>
        <div className="card p-4 text-center"><p className="text-2xl font-bold text-emerald-600">{formatCurrency(totalReceived)}</p><p className="text-xs text-slate-400">Received</p></div>
        <div className="card p-4 text-center"><p className="text-2xl font-bold text-amber-500">{formatCurrency(totalBudget - totalReceived)}</p><p className="text-xs text-slate-400">Pending</p></div>
      </div>

      <div className="card p-5">
        <h2 className="section-title mb-4">Projects ({client.projects.length})</h2>
        {client.projects.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <FolderKanban className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No projects yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {client.projects.map(p => (
              <Link key={p.id} href={`/projects/${p.id}`} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 hover:border-brand-200 hover:bg-brand-50/30 transition-all group">
                <div>
                  <p className="font-medium text-slate-800 group-hover:text-brand-600">{p.projectName}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="badge bg-slate-100 text-slate-600 text-xs">{p.workType}</span>
                    <span className="text-xs text-slate-400">{p.tasks.length} tasks</span>
                    {p.dueDate && <span className="text-xs text-slate-400">{formatDate(p.dueDate)}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {p.payment && <Badge variant={paymentVariant(p.payment.paymentStatus)}>{p.payment.paymentStatus}</Badge>}
                  <Badge variant={projectStatusVariant(p.projectStatus)}>{p.projectStatus}</Badge>
                  {p.payment && <span className="text-sm font-semibold text-slate-700">{formatCurrency(p.payment.finalAmount)}</span>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
