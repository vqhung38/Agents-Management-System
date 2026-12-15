import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowRight, ShieldCheck, Bot, CheckCircle2, ClipboardList, Users } from 'lucide-react'
import type { AgentStatus } from '@/types'
import { Avatar, Card, CardHeader, PageHeader } from '@/components/ui'
import { TeamTag } from '@/components/shared'
import { AGENT_STATUS, TASK_STATUS, TASK_STATUS_ORDER, TEAM_COLORS } from '@/lib/constants'
import { cn, timeAgo } from '@/lib/utils'
import { useLookups, useStore } from '@/store/AppStore'
import { ProjectSpace } from '@/components/office/ProjectSpace'
import { isPendingPM } from '@/components/workflow/ApprovalInbox'

function Stat({ label, value, icon, hint, tone }: { label: string; value: number | string; icon: React.ReactNode; hint?: string; tone: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <div className={cn('rounded-lg p-2', tone)}>{icon}</div>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </Card>
  )
}

export function DashboardPage() {
  const { state } = useStore()
  const { agentById } = useLookups()
  const { teams, agents, tasks, activities } = state

  const online = agents.filter((a) => a.status !== 'offline').length
  const errors = agents.filter((a) => a.status === 'error')
  const openTasks = tasks.filter((t) => t.status !== 'done').length
  const doneTasks = tasks.filter((t) => t.status === 'done').length
  const statusCounts = (Object.keys(AGENT_STATUS) as AgentStatus[]).map((s) => ({ s, n: agents.filter((a) => a.status === s).length }))

  return (
    <>
      <PageHeader title="Tổng quan" description={`Dự án ${state.office.projectName} — Product Manager dẫn dắt đội ngũ AI Agents.`} />

      {errors.length > 0 && (
        <div className="mb-6 flex items-start gap-3 rounded-xl bg-rose-50 p-4 ring-1 ring-rose-200">
          <AlertTriangle className="mt-0.5 shrink-0 text-rose-500" size={18} />
          <div className="text-sm">
            <p className="font-medium text-rose-800">{errors.length} agent đang gặp lỗi</p>
            <p className="text-rose-700">
              {errors.map((a, i) => (
                <span key={a.id}>
                  {i > 0 && ', '}
                  <Link to={`/agents/${a.id}`} className="underline">{a.name}</Link>
                </span>
              ))}
            </p>
          </div>
        </div>
      )}

      {state.tasks.some(isPendingPM) && (
        <Link to="/workflows" className="mb-6 flex items-center gap-3 rounded-xl bg-indigo-50 p-4 text-sm ring-1 ring-indigo-200 hover:bg-indigo-100/70">
          <ShieldCheck className="shrink-0 text-indigo-500" size={18} />
          <span className="flex-1 text-indigo-900">
            <b>{state.tasks.filter(isPendingPM).length} công việc</b> đang chờ PM phê duyệt
          </span>
          <span className="flex items-center gap-1 font-medium text-indigo-600">Mở hàng chờ <ArrowRight size={14} /></span>
        </Link>
      )}

      <ProjectSpace />

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Đội nhóm" value={teams.length} icon={<Users size={18} />} tone="bg-indigo-50 text-indigo-600" />
        <Stat label="Agents" value={agents.length} hint={`${online} đang online`} icon={<Bot size={18} />} tone="bg-emerald-50 text-emerald-600" />
        <Stat label="Công việc mở" value={openTasks} icon={<ClipboardList size={18} />} tone="bg-amber-50 text-amber-600" />
        <Stat label="Đã hoàn thành" value={doneTasks} icon={<CheckCircle2 size={18} />} tone="bg-sky-50 text-sky-600" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Teams overview */}
        <Card className="xl:col-span-2">
          <CardHeader
            title="Đội nhóm"
            subtitle="Số agent và công việc đang mở của từng team"
            action={<Link to="/teams" className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline">Xem tất cả <ArrowRight size={14} /></Link>}
          />
          <ul className="divide-y divide-slate-100">
            {teams.map((t) => {
              const members = agents.filter((a) => a.teamId === t.id)
              const open = tasks.filter((x) => x.teamId === t.id && x.status !== 'done').length
              const lead = t.leadAgentId ? agentById.get(t.leadAgentId) : null
              return (
                <li key={t.id}>
                  <Link to={`/teams/${t.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50">
                    <span className={cn('h-9 w-1.5 rounded-full', TEAM_COLORS[t.color].bg)} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{t.name}</p>
                      <p className="truncate text-xs text-slate-500">Lead: {lead?.name ?? '—'}</p>
                    </div>
                    <div className="flex -space-x-2">
                      {members.slice(0, 4).map((a) => <Avatar key={a.id} name={a.name} size="sm" />)}
                      {members.length > 4 && <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-[10px] font-medium ring-2 ring-white">+{members.length - 4}</span>}
                    </div>
                    <div className="w-20 text-right text-xs text-slate-500">{open} task mở</div>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Card>

        {/* Agent status */}
        <Card>
          <CardHeader title="Trạng thái agents" />
          <div className="space-y-3 p-5">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
              {statusCounts.map(({ s, n }) => n > 0 && (
                <div key={s} className={AGENT_STATUS[s].dot} style={{ width: `${(n / agents.length) * 100}%` }} title={`${AGENT_STATUS[s].label}: ${n}`} />
              ))}
            </div>
            {statusCounts.map(({ s, n }) => (
              <div key={s} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className={cn('h-2 w-2 rounded-full', AGENT_STATUS[s].dot)} />
                  {AGENT_STATUS[s].label}
                </span>
                <span className="font-medium">{n}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Task pipeline */}
        <Card className="xl:col-span-2">
          <CardHeader title="Tiến độ công việc" action={<Link to="/tasks" className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline">Mở bảng <ArrowRight size={14} /></Link>} />
          <div className="grid grid-cols-5 gap-3 p-5">
            {TASK_STATUS_ORDER.map((s) => {
              const n = tasks.filter((t) => t.status === s).length
              return (
                <div key={s} className="rounded-lg bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span className={cn('h-2 w-2 rounded-full', TASK_STATUS[s].color)} />
                    <span className="truncate">{TASK_STATUS[s].label}</span>
                  </div>
                  <p className="mt-1 text-2xl font-semibold">{n}</p>
                </div>
              )
            })}
          </div>
        </Card>

        {/* Activity */}
        <Card>
          <CardHeader title="Hoạt động gần đây" action={<Link to="/activity" className="text-xs font-medium text-indigo-600 hover:underline">Tất cả</Link>} />
          <ul className="space-y-3 p-5">
            {activities.slice(0, 6).map((a) => (
              <li key={a.id} className="flex gap-3 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                <div>
                  <p className="text-slate-700">{a.message}</p>
                  <p className="text-xs text-slate-400">{timeAgo(a.timestamp)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Unassigned agents */}
      {agents.some((a) => !a.teamId) && (
        <Card className="mt-6">
          <CardHeader title="Agent chưa được phân công" subtitle="Gán vào team trong trang chi tiết agent hoặc team" />
          <div className="flex flex-wrap gap-3 p-5">
            {agents.filter((a) => !a.teamId).map((a) => (
              <Link key={a.id} to={`/agents/${a.id}`} className="flex items-center gap-2 rounded-lg px-3 py-2 ring-1 ring-slate-200 hover:bg-slate-50">
                <Avatar name={a.name} size="sm" dot={AGENT_STATUS[a.status].dot} />
                <span className="text-sm font-medium">{a.name}</span>
                <TeamTag team={null} />
              </Link>
            ))}
          </div>
        </Card>
      )}
    </>
  )
}
