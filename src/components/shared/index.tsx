import { Link } from 'react-router-dom'
import type { Agent, AgentStatus, Task, Team } from '@/types'
import { Avatar, Badge } from '@/components/ui'
import { AGENT_STATUS, RUN_STATUS, TASK_PRIORITY, TEAM_COLORS } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { useLookups, useStore } from '@/store/AppStore'

export function StatusBadge({ status }: { status: AgentStatus }) {
  const s = AGENT_STATUS[status]
  return (
    <Badge className={s.badge}>
      <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} />
      {s.label}
    </Badge>
  )
}

export function TeamTag({ team }: { team?: Team | null }) {
  if (!team) return <span className="text-xs text-slate-400">Chưa phân công</span>
  const c = TEAM_COLORS[team.color]
  return (
    <Link to={`/teams/${team.id}`} onClick={(e) => e.stopPropagation()} className={cn('inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium hover:underline', c.soft, c.text)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', c.bg)} />
      {team.name}
    </Link>
  )
}

export function AgentChip({ agent }: { agent?: Agent | null }) {
  if (!agent) return <span className="text-xs text-slate-400">Chưa giao</span>
  return (
    <Link to={`/agents/${agent.id}`} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-indigo-600">
      <Avatar name={agent.name} size="sm" dot={AGENT_STATUS[agent.status].dot} />
      {agent.name}
    </Link>
  )
}

export function TaskCard({ task, onClick, showTeam = true }: { task: Task; onClick?: () => void; showTeam?: boolean }) {
  const { teamById, agentById } = useLookups()
  const { state } = useStore()
  const run = task.run
  const wf = run ? state.workflows.find((w) => w.id === run.workflowId) : null
  const stage = wf && run && run.status !== 'completed' ? wf.stages[run.stageIndex] : null
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick?.())}
      className="w-full rounded-lg bg-white p-3 text-left shadow-sm ring-1 ring-slate-200 transition hover:ring-indigo-300 cursor-pointer"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-slate-900">{task.title}</p>
        <Badge className={TASK_PRIORITY[task.priority].badge}>{TASK_PRIORITY[task.priority].label}</Badge>
      </div>
      {run && wf && run.status !== 'cancelled' && (
        <div className="mb-2 flex items-center gap-1.5 text-[11px]">
          <Badge className={RUN_STATUS[run.status].badge}>{RUN_STATUS[run.status].label}</Badge>
          <span className="truncate text-slate-500">{stage?.name ?? wf.name}</span>
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        {showTeam ? <TeamTag team={task.teamId ? teamById.get(task.teamId) : null} /> : <span />}
        <AgentChip agent={task.assigneeId ? agentById.get(task.assigneeId) : null} />
      </div>
    </div>
  )
}
