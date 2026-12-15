import { ChevronRight, Play, Plus, Workflow as WorkflowIcon } from 'lucide-react'
import { Avatar, Badge, Button, Card, ComingSoon, EmptyState, PageHeader } from '@/components/ui'
import { TeamTag } from '@/components/shared'
import { TRIGGER_LABEL } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { useLookups, useStore } from '@/store/AppStore'

export function WorkflowsPage() {
  const { state, dispatch } = useStore()
  const { teamById, agentById } = useLookups()

  return (
    <>
      <PageHeader
        title="Workflows"
        description="Chuỗi các bước phối hợp giữa nhiều agents."
        actions={<Button disabled title="Workflow builder sắp ra mắt"><Plus size={16} /> Tạo workflow</Button>}
      />

      <div className="mb-6 flex items-center gap-3 rounded-xl bg-indigo-50 p-4 text-sm text-indigo-800 ring-1 ring-indigo-200">
        <WorkflowIcon size={18} className="shrink-0" />
        <span>Trình thiết kế workflow kéo-thả và engine thực thi sẽ được xây dựng ở giai đoạn tiếp theo. Hiện tại chỉ xem và bật/tắt.</span>
        <ComingSoon />
      </div>

      {state.workflows.length === 0 ? (
        <Card><EmptyState icon={<WorkflowIcon />} title="Chưa có workflow" /></Card>
      ) : (
        <div className="space-y-4">
          {state.workflows.map((w) => (
            <Card key={w.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{w.name}</h3>
                    <Badge>{TRIGGER_LABEL[w.trigger]}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{w.description}</p>
                  <div className="mt-2"><TeamTag team={w.teamId ? teamById.get(w.teamId) : null} /></div>
                </div>
                <div className="flex items-center gap-3">
                  <Button size="sm" variant="secondary" disabled title="Sắp ra mắt"><Play size={14} /> Chạy</Button>
                  <button
                    role="switch"
                    aria-checked={w.enabled}
                    onClick={() => dispatch({ type: 'workflow/toggle', id: w.id })}
                    className={cn('relative h-6 w-11 rounded-full transition-colors cursor-pointer', w.enabled ? 'bg-indigo-600' : 'bg-slate-300')}
                  >
                    <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', w.enabled ? 'left-5.5' : 'left-0.5')} />
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                {w.steps.map((s, i) => {
                  const agent = s.agentId ? agentById.get(s.agentId) : null
                  return (
                    <div key={s.id} className="flex items-center gap-2">
                      {i > 0 && <ChevronRight size={16} className="text-slate-300" />}
                      <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-[10px] font-semibold">{i + 1}</span>
                        {agent ? <Avatar name={agent.name} size="sm" /> : <span className="text-xs text-rose-500">Thiếu agent</span>}
                        <div className="leading-tight">
                          <p className="text-xs font-medium">{s.action}</p>
                          <p className="text-[11px] text-slate-500">{agent?.name ?? '—'}</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
