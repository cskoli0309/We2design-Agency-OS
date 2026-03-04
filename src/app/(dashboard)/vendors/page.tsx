'use client'
import { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { Plus, Edit2, Star, Wrench, Mail, Phone } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { formatCurrency } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import ConfirmDialog from '@/components/ui/ConfirmDialog'

type Vendor = {
  id: number; name: string; role: string; email?: string; phone?: string
  rateType: string; rateValue: number; reliabilityScore: number; active: boolean; notes?: string
  _count: { projects: number; vendorTasks: number }
}

const ROLES = ['Website Developer', 'Agency', 'Freelancer']

function StarRating({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} className={`w-3.5 h-3.5 ${i <= score ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`} />
      ))}
    </div>
  )
}

export default function VendorsPage() {
  const { data: session } = useSession()
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editVendor, setEditVendor] = useState<Vendor | null>(null)
  const [deactivateId, setDeactivateId] = useState<number | null>(null)
  const [form, setForm] = useState<Record<string, unknown>>({})
  const [saving, setSaving] = useState(false)
  const canManage = ['Admin', 'Manager'].includes(session?.user?.role ?? '')

  const load = useCallback(() => {
    fetch('/api/vendors').then(r => r.json()).then(setVendors).finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  function openEdit(v: Vendor) {
    setEditVendor(v)
    setForm({ name: v.name, role: v.role, email: v.email ?? '', phone: v.phone ?? '', rateType: v.rateType, rateValue: v.rateValue, reliabilityScore: v.reliabilityScore, notes: v.notes ?? '', active: v.active })
    setShowForm(true)
  }

  function openNew() {
    setEditVendor(null)
    setForm({ role: 'Website Developer', rateType: 'Fixed', rateValue: 0, reliabilityScore: 3, active: true })
    setShowForm(true)
  }

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }))

  async function save() {
    setSaving(true)
    const url = editVendor ? `/api/vendors/${editVendor.id}` : '/api/vendors'
    const method = editVendor ? 'PATCH' : 'POST'
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, rateValue: +form.rateValue!, reliabilityScore: +form.reliabilityScore! }) })
    setSaving(false); setShowForm(false); setEditVendor(null); load()
  }

  async function deactivate() {
    if (!deactivateId) return
    await fetch(`/api/vendors/${deactivateId}`, { method: 'DELETE' })
    setDeactivateId(null); load()
  }

  const active = vendors.filter(v => v.active)

  return (
    <div className="space-y-5 fade-in">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Vendors / Outsource</h1>
          <p className="text-sm text-slate-500 mt-0.5">{active.length} active vendor{active.length !== 1 ? 's' : ''}</p>
        </div>
        {canManage && (
          <button onClick={openNew} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Vendor
          </button>
        )}
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {vendors.filter(v => v.active).map(v => (
            <div key={v.id} className="card p-5 group">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                    {v.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">{v.name}</p>
                    <p className="text-xs text-slate-400">{v.role}</p>
                  </div>
                </div>
                {canManage && (
                  <button onClick={() => openEdit(v)} className="btn-ghost btn-sm opacity-0 group-hover:opacity-100 transition-opacity">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <StarRating score={v.reliabilityScore} />

              <div className="space-y-1.5 mt-3 text-xs text-slate-500">
                {v.email && <div className="flex items-center gap-1.5"><Mail className="w-3 h-3" />{v.email}</div>}
                {v.phone && <div className="flex items-center gap-1.5"><Phone className="w-3 h-3" />{v.phone}</div>}
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-50 text-center text-xs">
                <div>
                  <p className="font-bold text-slate-700">{formatCurrency(v.rateValue)}</p>
                  <p className="text-slate-400">{v.rateType}</p>
                </div>
                <div>
                  <p className="font-bold text-brand-600">{v._count.projects}</p>
                  <p className="text-slate-400">Projects</p>
                </div>
                <div>
                  <p className="font-bold text-slate-600">{v._count.vendorTasks}</p>
                  <p className="text-slate-400">Tasks</p>
                </div>
              </div>

              {v.notes && <p className="mt-3 pt-3 border-t border-slate-50 text-xs text-slate-400">{v.notes}</p>}

              {canManage && (
                <button onClick={() => setDeactivateId(v.id)} className="mt-3 text-xs text-red-400 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100">
                  Deactivate
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={showForm} onClose={() => { setShowForm(false); setEditVendor(null) }}
        title={editVendor ? 'Edit Vendor' : 'Add Vendor'}
        footer={
          <>
            <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            <button onClick={save} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Name *</label><input className="input" value={form.name as string ?? ''} onChange={f('name')} /></div>
          <div><label className="label">Role</label>
            <select className="input" value={form.role as string ?? ''} onChange={f('role')}>
              {ROLES.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div><label className="label">Reliability (1-5)</label>
            <select className="input" value={form.reliabilityScore as string ?? ''} onChange={f('reliabilityScore')}>
              {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} {'⭐'.repeat(n)}</option>)}
            </select>
          </div>
          <div><label className="label">Email</label><input className="input" type="email" value={form.email as string ?? ''} onChange={f('email')} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone as string ?? ''} onChange={f('phone')} /></div>
          <div><label className="label">Rate Type</label>
            <select className="input" value={form.rateType as string ?? ''} onChange={f('rateType')}>
              <option>Fixed</option><option>Hourly</option>
            </select>
          </div>
          <div><label className="label">Rate (₹)</label><input className="input" type="number" value={form.rateValue as string ?? ''} onChange={f('rateValue')} /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea className="input" rows={2} value={form.notes as string ?? ''} onChange={f('notes')} /></div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deactivateId} onClose={() => setDeactivateId(null)} onConfirm={deactivate}
        title="Deactivate vendor?" description="They will be removed from active vendor list." confirmLabel="Deactivate" />
    </div>
  )
}
