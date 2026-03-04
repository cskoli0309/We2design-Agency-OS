'use client'
import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Zap } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await signIn('credentials', { email, password, redirect: false })
    setLoading(false)
    if (res?.error) setError('Invalid email or password')
    else router.push('/dashboard')
  }

  const quickFill = (e: string, p: string) => { setEmail(e); setPassword(p); setError('') }

  return (
    <div className="w-full max-w-md fade-in">
      {/* Brand */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 mb-4 shadow-lg">
          <Zap className="w-7 h-7 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-white">AgencyOS</h1>
        <p className="text-slate-400 text-sm mt-1">we2design · Internal Workspace</p>
      </div>

      {/* Card */}
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 shadow-2xl">
        <h2 className="text-xl font-semibold text-white mb-6">Sign in to continue</h2>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Email address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@we2design.in"
              required
              className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/40 text-sm transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/40 text-sm transition-all pr-10"
              />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-600 hover:bg-brand-500 text-white font-semibold py-2.5 rounded-lg text-sm transition-all disabled:opacity-50 mt-2 shadow-lg shadow-brand-900/30"
          >
            {loading ? 'Signing in…' : 'Sign in →'}
          </button>
        </form>

        {/* Quick login */}
        <div className="mt-6 pt-6 border-t border-white/10">
          <p className="text-xs text-slate-500 text-center mb-3">Quick login (demo)</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Chaitanya (Admin)', e: 'chaitanya@we2design.in', p: 'admin123' },
              { label: 'Gungun (Manager)', e: 'gungun@we2design.in', p: 'team123' },
              { label: 'Priya (Content)', e: 'priya@we2design.in', p: 'team123' },
              { label: 'Rahul (Social)', e: 'rahul@we2design.in', p: 'team123' },
            ].map(u => (
              <button
                key={u.e}
                onClick={() => quickFill(u.e, u.p)}
                className="text-xs text-slate-400 hover:text-brand-400 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg px-3 py-2 transition-all text-left truncate"
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
