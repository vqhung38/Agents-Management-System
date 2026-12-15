import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bot, ClipboardList, Crown, Plus, Users, Workflow } from 'lucide-react'
import { Avatar, Button, Card, EmptyState, PageHeader } from '@/components/ui'
import { TeamFormModal } from '@/components/forms/TeamFormModal'
import { AGENT_STATUS, TEAM_COLORS } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { useLookups, useStore } from '@/store/AppStore'

export function TeamsPage() {
  const { state } = useStore()
  const { agentById } = useLookups()
  const [creating, setCreating] = useState(false)

  return (
    <>
      <PageHeader
        title="Đội nhóm"
        description="Tổ chức agents thành các team theo chức năng."
        actions={<Button onClick={() => setCreating(true)}><Plus size={16} /> Tạo team</Button>}
      />

      {state.teams.length === 0 ? (
        <Card>
          <EmptyState icon={<Users />} title="Chưa có team nào" description="Tạo team đầu tiên để bắt đầu tổ chức agents." action={<Button onClick={() => setCreating(true)}><Plus size={16} /> Tạo team</Button>} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {state.teams.map((t) => {
            const members = state.agents.filter((a) => a.teamId === t.id)
            const openTasks = state.tasks.filter((x) => x.teamId === t.id && x.status !== 'done').length
            const workflows = state.workflows.filter((w) => w.teamId === t.id).length
            const lead = t.leadAgentId ? agentById.get(t.leadAgentId) : null
            const c = TEAM_COLORS[t.color]
            return (
              <Link key={t.id} to={`/teams/${t.id}`}>
                <Card className="h-full overflow-hidden transition hover:shadow-md hover:ring-slate-300">
                  <div className={cn('h-1.5', c.bg)} />
                  <div className="p-5">
                    <div className="flex items-start gap-3">
                      <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg', c.soft, c.text)}><Users size={20} /></div>
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold">{t.name}</h3>
                        <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{t.description || 'Chưa có mô tả'}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 text-xs text-slate-600">
                      <Crown size={14} className="text-amber-500" />
                      Lead: <span className="font-medium">{lead?.name ?? 'Chưa chọn'}</span>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex -space-x-2">
                        {members.slice(0, 5).map((a) => <Avatar key={a.id} name={a.name} size="sm" dot={AGENT_STATUS[a.status].dot} />)}
                        {members.length === 0 && <span className="text-xs text-slate-400">Chưa có thành viên</span>}
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
                      <div><Bot size={14} className="mx-auto mb-1" /><span className="font-semibold text-slate-900">{members.length}</span> agents</div>
                      <div><ClipboardList size={14} className="mx-auto mb-1" /><span className="font-semibold text-slate-900">{openTasks}</span> task mở</div>
                      <div><Workflow size={14} className="mx-auto mb-1" /><span className="font-semibold text-slate-900">{workflows}</span> workflows</div>
                    </div>
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>
      )}

      {creating && <TeamFormModal open onClose={() => setCreating(false)} />}
    </>
  )
}
