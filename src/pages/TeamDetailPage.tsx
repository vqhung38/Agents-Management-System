import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Bot, Crown, Pencil, Plus, Trash2, UserMinus, Workflow } from 'lucide-react'
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Select } from '@/components/ui'
import { StatusBadge, TaskCard } from '@/components/shared'
import { TeamFormModal } from '@/components/forms/TeamFormModal'
import { AgentFormModal } from '@/components/forms/AgentFormModal'
import { TaskFormModal } from '@/components/forms/TaskFormModal'
import { AGENT_STATUS, TEAM_COLORS, TRIGGER_LABEL } from '@/lib/constants'
import { cn, formatDate } from '@/lib/utils'
import { useStore } from '@/store/AppStore'
import type { Task } from '@/types'
import { NotFoundPage } from './NotFoundPage'

export function TeamDetailPage() {
  const { teamId } = useParams()
  const navigate = useNavigate()
  const { state, dispatch } = useStore()
  const [editing, setEditing] = useState(false)
  const [creatingAgent, setCreatingAgent] = useState(false)
  const [taskModal, setTaskModal] = useState<{ task?: Task } | null>(null)

  const team = state.teams.find((t) => t.id === teamId)
  if (!team) return <NotFoundPage />

  const members = state.agents.filter((a) => a.teamId === team.id)
  const available = state.agents.filter((a) => a.teamId !== team.id)
  const tasks = state.tasks.filter((t) => t.teamId === team.id)
  const workflows = state.workflows.filter((w) => w.teamId === team.id)
  const c = TEAM_COLORS[team.color]

  const remove = () => {
    if (confirm(`Xoá team "${team.name}"? Các agent sẽ trở về trạng thái chưa phân công.`)) {
      dispatch({ type: 'team/delete', id: team.id })
      navigate('/teams')
    }
  }

  return (
    <>
      <Link to="/teams" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft size={16} /> Đội nhóm
      </Link>

      <Card className="mb-6 overflow-hidden">
        <div className={cn('h-2', c.bg)} />
        <div className="flex flex-wrap items-start justify-between gap-4 p-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{team.name}</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">{team.description || 'Chưa có mô tả'}</p>
            <p className="mt-3 text-xs text-slate-400">Tạo ngày {formatDate(team.createdAt)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={15} /> Chỉnh sửa</Button>
            <Button variant="secondary" className="text-rose-600" onClick={remove}><Trash2 size={15} /> Xoá</Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Members */}
        <Card className="xl:col-span-2">
          <CardHeader
            title={`Thành viên (${members.length})`}
            action={
              <div className="flex gap-2">
                <Select
                  className="!w-48 !py-1.5 text-xs"
                  value=""
                  onChange={(e) => e.target.value && dispatch({ type: 'agent/assign', agentId: e.target.value, teamId: team.id })}
                >
                  <option value="">+ Thêm agent có sẵn</option>
                  {available.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}{a.teamId ? ' (đang ở team khác)' : ''}</option>
                  ))}
                </Select>
                <Button size="sm" onClick={() => setCreatingAgent(true)}><Plus size={14} /> Agent mới</Button>
              </div>
            }
          />
          {members.length === 0 ? (
            <EmptyState icon={<Bot />} title="Team chưa có thành viên" description="Thêm agent có sẵn hoặc tạo agent mới cho team." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {members.map((a) => {
                const isLead = team.leadAgentId === a.id
                return (
                  <li key={a.id} className="flex items-center gap-4 px-5 py-3">
                    <Avatar name={a.name} dot={AGENT_STATUS[a.status].dot} />
                    <div className="min-w-0 flex-1">
                      <Link to={`/agents/${a.id}`} className="flex items-center gap-2 text-sm font-medium hover:text-indigo-600">
                        {a.name}
                        {isLead && <Badge className="bg-amber-50 text-amber-700 ring-amber-600/20"><Crown size={11} /> Lead</Badge>}
                      </Link>
                      <p className="text-xs text-slate-500">{a.role} · {a.model}</p>
                    </div>
                    <StatusBadge status={a.status} />
                    <div className="flex gap-1">
                      {!isLead && (
                        <Button size="sm" variant="ghost" title="Đặt làm lead" onClick={() => dispatch({ type: 'team/upsert', team: { ...team, leadAgentId: a.id } })}>
                          <Crown size={14} />
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" title="Gỡ khỏi team" onClick={() => dispatch({ type: 'agent/assign', agentId: a.id, teamId: null })}>
                        <UserMinus size={14} />
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        {/* Workflows */}
        <Card>
          <CardHeader title="Workflows" action={<Link to="/workflows" className="text-xs font-medium text-indigo-600 hover:underline">Quản lý</Link>} />
          {workflows.length === 0 ? (
            <EmptyState icon={<Workflow />} title="Chưa có workflow" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {workflows.map((w) => (
                <li key={w.id} className="px-5 py-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{w.name}</p>
                    <span className={cn('h-2 w-2 rounded-full', w.enabled ? 'bg-emerald-500' : 'bg-slate-300')} />
                  </div>
                  <p className="text-xs text-slate-500">{TRIGGER_LABEL[w.trigger]} · {w.stages.length} giai đoạn</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Tasks */}
        <Card className="xl:col-span-3">
          <CardHeader title={`Công việc (${tasks.length})`} action={<Button size="sm" onClick={() => setTaskModal({})}><Plus size={14} /> Tạo task</Button>} />
          {tasks.length === 0 ? (
            <EmptyState title="Chưa có công việc" />
          ) : (
            <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2 xl:grid-cols-3">
              {tasks.map((t) => <TaskCard key={t.id} task={t} showTeam={false} onClick={() => setTaskModal({ task: t })} />)}
            </div>
          )}
        </Card>
      </div>

      {editing && <TeamFormModal open team={team} onClose={() => setEditing(false)} />}
      {creatingAgent && <AgentFormModal open defaultTeamId={team.id} onClose={() => setCreatingAgent(false)} />}
      {taskModal && <TaskFormModal open task={taskModal.task} defaults={{ teamId: team.id }} onClose={() => setTaskModal(null)} />}
    </>
  )
}
