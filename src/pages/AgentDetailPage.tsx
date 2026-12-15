import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Terminal, Trash2, Wrench } from 'lucide-react'
import type { AgentStatus, Task } from '@/types'
import { Avatar, Badge, Button, Card, CardHeader, ComingSoon, EmptyState, Select } from '@/components/ui'
import { TaskCard, TeamTag } from '@/components/shared'
import { AgentFormModal } from '@/components/forms/AgentFormModal'
import { TaskFormModal } from '@/components/forms/TaskFormModal'
import { AGENT_STATUS } from '@/lib/constants'
import { formatDate } from '@/lib/utils'
import { useLookups, useStore } from '@/store/AppStore'
import { NotFoundPage } from './NotFoundPage'

export function AgentDetailPage() {
  const { agentId } = useParams()
  const navigate = useNavigate()
  const { state, dispatch } = useStore()
  const { teamById } = useLookups()
  const [editing, setEditing] = useState(false)
  const [taskModal, setTaskModal] = useState<Task | null>(null)

  const agent = state.agents.find((a) => a.id === agentId)
  if (!agent) return <NotFoundPage />
  const tasks = state.tasks.filter((t) => t.assigneeId === agent.id)
  const team = agent.teamId ? teamById.get(agent.teamId) : null

  const remove = () => {
    if (confirm(`Xoá agent ${agent.name}?`)) {
      dispatch({ type: 'agent/delete', id: agent.id })
      navigate('/agents')
    }
  }

  return (
    <>
      <Link to="/agents" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft size={16} /> Agents
      </Link>

      <Card className="mb-6 p-6">
        <div className="flex flex-wrap items-start gap-5">
          <Avatar name={agent.name} size="lg" dot={AGENT_STATUS[agent.status].dot} />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight">{agent.name}</h1>
            <p className="text-sm text-slate-500">{agent.role}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <TeamTag team={team} />
              <Badge className="bg-slate-100 font-mono text-slate-700 ring-slate-500/20">{agent.model}</Badge>
              <span className="text-xs text-slate-400">Tạo ngày {formatDate(agent.createdAt)}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Select
              className="!w-36"
              value={agent.status}
              onChange={(e) => dispatch({ type: 'agent/upsert', agent: { ...agent, status: e.target.value as AgentStatus } })}
            >
              {(Object.keys(AGENT_STATUS) as AgentStatus[]).map((s) => <option key={s} value={s}>{AGENT_STATUS[s].label}</option>)}
            </Select>
            <Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={15} /> Chỉnh sửa</Button>
            <Button variant="secondary" className="text-rose-600" onClick={remove}><Trash2 size={15} /></Button>
          </div>
        </div>
        {agent.description && <p className="mt-5 border-t border-slate-100 pt-4 text-sm text-slate-600">{agent.description}</p>}
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <div className="grid grid-cols-3 gap-4">
            <Card className="p-4"><p className="text-xs text-slate-500">Task hoàn thành</p><p className="mt-1 text-2xl font-semibold">{agent.stats.tasksCompleted}</p></Card>
            <Card className="p-4"><p className="text-xs text-slate-500">Tỉ lệ thành công</p><p className="mt-1 text-2xl font-semibold">{agent.stats.successRate}%</p></Card>
            <Card className="p-4"><p className="text-xs text-slate-500">Task đang giao</p><p className="mt-1 text-2xl font-semibold">{tasks.filter((t) => t.status !== 'done').length}</p></Card>
          </div>

          <Card>
            <CardHeader title="Công việc được giao" />
            {tasks.length === 0 ? (
              <EmptyState title="Chưa có công việc nào" />
            ) : (
              <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2">
                {tasks.map((t) => <TaskCard key={t.id} task={t} onClick={() => setTaskModal(t)} />)}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Nhật ký thực thi" subtitle="Log các lần chạy, token usage, lỗi..." action={<ComingSoon />} />
            <EmptyState icon={<Terminal />} title="Chưa kết nối runtime" description="Phần này sẽ hiển thị log khi agent được kết nối với môi trường thực thi." />
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Tools" />
            <div className="flex flex-wrap gap-2 p-5">
              {agent.tools.length ? agent.tools.map((t) => (
                <Badge key={t} className="bg-indigo-50 text-indigo-700 ring-indigo-600/20"><Wrench size={11} /> {t}</Badge>
              )) : <p className="text-sm text-slate-400">Chưa cấu hình tool nào</p>}
            </div>
          </Card>
          <Card>
            <CardHeader title="System prompt" />
            <pre className="max-h-72 overflow-auto whitespace-pre-wrap p-5 font-mono text-xs text-slate-700">{agent.systemPrompt || '— Trống —'}</pre>
          </Card>
          <Card>
            <CardHeader title="Bộ nhớ & Knowledge" action={<ComingSoon />} />
            <p className="p-5 text-sm text-slate-500">Gắn tài liệu, vector store và bộ nhớ dài hạn cho agent.</p>
          </Card>
        </div>
      </div>

      {editing && <AgentFormModal open agent={agent} onClose={() => setEditing(false)} />}
      {taskModal && <TaskFormModal open task={taskModal} onClose={() => setTaskModal(null)} />}
    </>
  )
}
