'use client'
import { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { Plus, Search, Edit2, Trash2, Building2, Mail, Phone, MapPin } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { formatDate, formatCurrency } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import EmptyState from '@/components/ui/EmptyState'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Link from 'next/link'

type Client = {
  id: number; name: string; company?: string; email?: string; phone?: string; location?: string
  acquisitionSource: string; status: string; createdAt: string; notes?: string
  projects: { id: number; projectName: string; projectStatus: string; payment: { finalAmount: number; amountReceived: number; paymentStatus: string } | null }[]
}

const SOURCES = ['Referral', 'Instagram', 'Website', 'Ads', 'Other']

function ClientForm({ initial, onSave, onClose }: { initial?: Client | null; onSave: (d: Record<string, unknown>) => void; onClose: () => void }) {
  const [form, setForm] = useState<Record<string, unknown>>(initial ?? { status: 'Active', acquisitionSource: 'Other' })
  const [saving, setSaving] = useState(false)
  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm(p => ({ ...p, [k]: e.target.value }))
  async function submit() { setSaving(true); await onSave(form); setSaving(false) }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div><label className="label">Full Name *</label><input className="input" value={form.name as string ?? ''} onChange={f('name')} placeholder="Nikhil Agarwal" /></div>
      <div><label className="label">Company</label><input className="input" value={form.company as string ?? ''} onChange={f('company')} placeholder="NovaTech Solutions" /></div>
      <div><label className="label">Email</label><input className="input" type="email" value={form.email as string ?? ''} onChange={f('email')} /></div>
      <div><label className="label">Phone</label><input className="input" value={form.phone as string ?? ''} onChange={f('phone')} /></div>
      <div><label className="label">Location</label><input className="input" value={form.location as string ?? ''} onChange={f('location')} placeholder="Mumbai, India" /></div>
      <div><label className="label">Acquisition Source</label>
        <select className="input" value={form.acquisitionSource as string ?? ''} onChange={f('acquisitionSource')}>
          {SOURCES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div><label className="label">Status</label>
        <select className="input" value={form.status as string ?? ''} onChange={f('status')}>
          <option>Active</option><option>Inactive</option>
        </select>
      </div>
      <div className="md:col-span-2"><label className="label">Notes</label><textarea className="input" rows={2} value={form.notes as string ?? ''} onChange={f('notes')} /></div>
      <div className="md:col-span-2 flex justify-end gap-2">
        <button onClick={onClose} className="btn-secondary">Cancel</button>
        <button onClick={submit} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save Client'}</button>
      </div>
    </div>
  )
}

export default function ClientsPage() {
  const { data: session } = useSession()
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editClient, setEditClient] = useState<Client | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const canEdit = ['Admin', 'Manager'].includes(session?.user?.role ?? '')

  const load = useCallback(() => {
    setLoading(true)
    fetch('/api/clients').then(r => r.json()).then(setClients).finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  async function handleSave(data: Record<string, unknown>) {
    const url = editClient ? `/api/clients/${editClient.id}` : '/api/clients'
    const method = editClient ? 'PATCH' : 'POST'
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    setShowForm(false); setEditClient(null); load()
  }

  async function handleDelete() {
    if (!deleteId) return
    await fetch(`/api/clients/${deleteId}`, { method: 'DELETE' })
    setDeleteId(null); load()
  }

  const filtered = clients.filter(c =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.company ?? '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Clients</h1>
          <p className="text-sm text-slate-500 mt-0.5">{clients.length} client{clients.length !== 1 ? 's' : ''}</p>
        </div>
        {canEdit && (
          <button onClick={() => { setEditClient(null); setShowForm(true) }} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Client
          </button>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input className="input pl-9 max-w-sm" placeholder="Search clients…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? <LoadingSpinner /> : filtered.length === 0 ? (
        <EmptyState icon={Building2} title="No clients yet" description="Add your first client to get started" action={canEdit ? <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Add Client</button> : undefined} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(c => {
            const totalBudget = c.projects.reduce((s, p) => s + (p.payment?.finalAmount ?? 0), 0)
            const totalReceived = c.projects.reduce((s, p) => s + (p.payment?.amountReceived ?? 0), 0)
            const activeProjects = c.projects.filter(p => !['Completed', 'Cancelled'].includes(p.projectStatus)).length
            return (
              <div key={c.id} className="card p-5 hover:shadow-card-hover transition-shadow group">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <Link href={`/clients/${c.id}`} className="font-semibold text-slate-800 group-hover:text-brand-600 transition-colors">{c.name}</Link>
                    {c.company && <p className="text-xs text-slate-500 mt-0.5"><Building2 className="w-3 h-3 inline mr-1" />{c.company}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    <Badge variant={c.status === 'Active' ? 'success' : 'gray'}>{c.status}</Badge>
                    {canEdit && (
                      <>
                        <button onClick={() => { setEditClient(c); setShowForm(true) }} className="btn-ghost btn-sm opacity-0 group-hover:opacity-100"><Edit2 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => setDeleteId(c.id)} className="btn-ghost btn-sm text-red-400 opacity-0 group-hover:opacity-100"><Trash2 className="w-3.5 h-3.5" /></button>
                      </>
                    )}
                  </div>
                </div>
                <div className="space-y-1 text-xs text-slate-500 mb-3">
                  {c.email && <div className="flex items-center gap-1.5"><Mail className="w-3 h-3" />{c.email}</div>}
                  {c.phone && <div className="flex items-center gap-1.5"><Phone className="w-3 h-3" />{c.phone}</div>}
                </div>
                <div className="border-t border-slate-50 pt-3 grid grid-cols-3 gap-2 text-center">
                  <div><p className="text-lg font-bold text-slate-700">{c.projects.length}</p><p className="text-xs text-slate-400">Projects</p></div>
                  <div><p className="text-lg font-bold text-brand-600">{formatCurrency(totalBudget)}</p><p className="text-xs text-slate-400">Total</p></div>
                  <div><p className="text-lg font-bold text-amber-500">{formatCurrency(totalBudget - totalReceived)}</p><p className="text-xs text-slate-400">Pending</p></div>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="badge bg-slate-100 text-slate-600">{c.acquisitionSource}</span>
                  <span className="text-slate-400">{activeProjects} active</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Modal open={showForm} onClose={() => { setShowForm(false); setEditClient(null) }} title={editClient ? 'Edit Client' : 'New Client'} size="lg">
        <ClientForm initial={editClient} onSave={handleSave} onClose={() => { setShowForm(false); setEditClient(null) }} />
      </Modal>
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete client?" description="This will delete the client and all related projects." />
    </div>
  )
}
