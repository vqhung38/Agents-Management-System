import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Activity, Bell, Bot, ClipboardList, LayoutDashboard, Menu, Search, Settings, Users, Workflow, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useStore } from '@/store/AppStore'

const NAV = [
  { to: '/', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/teams', label: 'Đội nhóm', icon: Users },
  { to: '/agents', label: 'Agents', icon: Bot },
  { to: '/tasks', label: 'Công việc', icon: ClipboardList },
  { to: '/workflows', label: 'Workflows', icon: Workflow },
  { to: '/activity', label: 'Nhật ký', icon: Activity },
]

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { state } = useStore()
  const counts: Record<string, number> = {
    '/teams': state.teams.length,
    '/agents': state.agents.length,
    '/tasks': state.tasks.filter((t) => t.status !== 'done').length,
    '/workflows': state.workflows.length,
  }
  return (
    <div className="flex h-full flex-col bg-slate-900 text-slate-300">
      <div className="flex h-16 items-center gap-2.5 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-white">
          <Bot size={18} />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-white">Agent Hub</p>
          <p className="text-[11px] text-slate-400">Quản lý đội nhóm Agents</p>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-3 py-4">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive ? 'bg-slate-800 text-white' : 'hover:bg-slate-800/60 hover:text-white',
              )
            }
          >
            <Icon size={18} />
            <span className="flex-1">{label}</span>
            {counts[to] !== undefined && (
              <span className="rounded-full bg-slate-700/70 px-2 py-0.5 text-[11px] text-slate-300">{counts[to]}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-800 px-3 py-3">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
            cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium', isActive ? 'bg-slate-800 text-white' : 'hover:bg-slate-800/60 hover:text-white')
          }
        >
          <Settings size={18} /> Cài đặt
        </NavLink>
      </div>
    </div>
  )
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <Sidebar />
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative h-full w-64">
            <button className="absolute right-3 top-5 text-slate-400" onClick={() => setMobileOpen(false)} aria-label="Đóng menu">
              <X size={18} />
            </button>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:px-8">
          <button className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Mở menu">
            <Menu size={20} />
          </button>
          <div className="relative max-w-md flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              placeholder="Tìm kiếm team, agent, task... (sắp ra mắt)"
              className="w-full rounded-lg bg-slate-100 py-2 pl-9 pr-3 text-sm outline-none placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Thông báo">
              <Bell size={18} />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">AD</div>
          </div>
        </header>

        <main key={location.pathname} className="flex-1 overflow-y-auto px-4 py-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
