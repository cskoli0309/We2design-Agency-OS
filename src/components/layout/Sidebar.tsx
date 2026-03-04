'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import {
  LayoutDashboard, Users, FolderKanban, CreditCard, UserCog,
  Building2, BarChart3, Activity, LogOut, Zap, Menu, X, Wrench,
  UserCheck,
} from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

const navLinks = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/projects', icon: FolderKanban, label: 'Projects' },
  { href: '/clients', icon: Building2, label: 'Clients' },
  { href: '/payments', icon: CreditCard, label: 'Payments' },
  { href: '/capacity', icon: UserCog, label: 'Capacity' },
  { href: '/insights', icon: BarChart3, label: 'Insights' },
  { href: '/team', icon: Users, label: 'Team' },
  { href: '/vendors', icon: Wrench, label: 'Vendors' },
  { href: '/activity', icon: Activity, label: 'Activity' },
]

function NavItem({ href, icon: Icon, label, collapsed }: { href: string; icon: React.ElementType; label: string; collapsed: boolean }) {
  const pathname = usePathname()
  const active = pathname === href || pathname.startsWith(href + '/')
  return (
    <Link
      href={href}
      className={cn('sidebar-link', active && 'active')}
      title={collapsed ? label : undefined}
    >
      <Icon className="w-4 h-4 flex-shrink-0" />
      {!collapsed && <span>{label}</span>}
    </Link>
  )
}

export default function Sidebar() {
  const { data: session } = useSession()
  const [mobileOpen, setMobileOpen] = useState(false)

  const inner = (
    <div className="h-full flex flex-col">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-5 border-b border-white/10">
        <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center flex-shrink-0">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <div className="overflow-hidden">
          <div className="text-white font-bold text-sm leading-none">AgencyOS</div>
          <div className="text-slate-500 text-xs mt-0.5">we2design</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        <p className="text-xs text-slate-600 font-semibold uppercase tracking-widest px-3 py-2">Menu</p>
        {navLinks.map(l => (
          <NavItem key={l.href} {...l} collapsed={false} />
        ))}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
          <div className="w-7 h-7 rounded-full bg-brand-500 flex items-center justify-center flex-shrink-0">
            <UserCheck className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="flex-1 overflow-hidden">
            <div className="text-white text-xs font-medium truncate">{session?.user?.name}</div>
            <div className="text-slate-500 text-xs truncate">{session?.user?.role}</div>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="sidebar-link w-full mt-1"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile toggle */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-sidebar rounded-lg text-white shadow-lg"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile sidebar */}
      <aside className={cn(
        'lg:hidden fixed inset-y-0 left-0 z-40 w-64 bg-sidebar transition-transform duration-300',
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        {inner}
      </aside>

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-sidebar fixed inset-y-0 left-0 z-30">
        {inner}
      </aside>
    </>
  )
}
