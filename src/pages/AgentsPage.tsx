import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bot, Plus, Search } from 'lucide-react'
import type { AgentStatus } from '@/types'
import { Avatar, Button, Card, EmptyState, Input, PageHeader, Select } from '@/components/ui'
import { StatusBadge, TeamTag } from '@/components/shared'
import { AgentFormModal } from '@/components/forms/AgentFormModal'
import { AGENT_STATUS } from '@/lib/constants'
import { useLookups, useStore } from '@/store/AppStore'

export function AgentsPage() {
  const { state } = useStore()
  const { teamById } = useLookups()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<AgentStatus | ''>('')
  const [team, setTeam] = useState('')

  const agents = useMemo(
    () =>
      state.agents.filter((a) => {
        if (q && !`${a.name} ${a.role}`.toLowerCase().includes(q.toLowerCase())) return false
        if (status && a.status !== status) return false
        if (team === '__none' ? a.teamId : team && a.teamId !== team) return false
        return true
      }),
    [state.agents, q, status, team],
  )

  return (
    <>
      <PageHeader
        title="Agents"
        description="Danh sách toàn bộ agents, cấu hình model và công cụ."
        actions={<Button onClick={() => setCreating(true)}><Plus size={16} /> Tạo agent</Button>}
      />

      <Card>
        <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4">
          <div className="relative min-w-56 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" placeholder="Tìm theo tên hoặc vai trò..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select className="!w-44" value={status} onChange={(e) => setStatus(e.target.value as AgentStatus | '')}>
            <option value="">Mọi trạng thái</option>
            {(Object.keys(AGENT_STATUS) as AgentStatus[]).map((s) => <option key={s} value={s}>{AGENT_STATUS[s].label}</option>)}
          </Select>
          <Select className="!w-48" value={team} onChange={(e) => setTeam(e.target.value)}>
            <option value="">Mọi team</option>
            <option value="__none">Chưa phân công</option>
            {state.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </div>

        {agents.length === 0 ? (
          <EmptyState icon={<Bot />} title="Không tìm thấy agent" description="Thử thay đổi bộ lọc hoặc tạo agent mới." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Agent</th>
                  <th className="px-5 py-3">Team</th>
                  <th className="px-5 py-3">Model</th>
                  <th className="px-5 py-3">Trạng thái</th>
                  <th className="px-5 py-3 text-right">Task hoàn thành</th>
                  <th className="px-5 py-3 text-right">Tỉ lệ thành công</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {agents.map((a) => (
                  <tr key={a.id} className="cursor-pointer hover:bg-slate-50" onClick={() => navigate(`/agents/${a.id}`)}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={a.name} dot={AGENT_STATUS[a.status].dot} />
                        <div>
                          <p className="font-medium">{a.name}</p>
                          <p className="text-xs text-slate-500">{a.role}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}><TeamTag team={a.teamId ? teamById.get(a.teamId) : null} /></td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-600">{a.model}</td>
                    <td className="px-5 py-3"><StatusBadge status={a.status} /></td>
                    <td className="px-5 py-3 text-right tabular-nums">{a.stats.tasksCompleted.toLocaleString('vi-VN')}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{a.stats.successRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {creating && <AgentFormModal open onClose={() => setCreating(false)} />}
    </>
  )
}
