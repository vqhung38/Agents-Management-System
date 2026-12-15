import { useState } from 'react'
import { Inbox, ShieldCheck } from 'lucide-react'
import type { Task } from '@/types'
import { Badge, Card, CardHeader, EmptyState } from '@/components/ui'
import { AgentChip } from '@/components/shared'
import { TaskFormModal } from '@/components/forms/TaskFormModal'
import { RUN_STATUS, TASK_PRIORITY } from '@/lib/constants'
import { timeAgo } from '@/lib/utils'
import { useLookups, useStore } from '@/store/AppStore'
import { ApprovalActions } from './ApprovalActions'

export const isPendingPM = (t: Task) => t.run?.status === 'awaiting_approval' || t.run?.status === 'escalated'

/** Hàng chờ phê duyệt của PM: gom mọi việc đang chờ ở cổng PM hoặc bị escalate */
export function ApprovalInbox() {
  const { state } = useStore()
  const { agentById } = useLookups()
  const [open, setOpen] = useState<Task | null>(null)
  const pending = state.tasks.filter(isPendingPM)
  const pm = state.office.seats.pm ? agentById.get(state.office.seats.pm) : null

  return (
    <Card>
      <CardHeader
        title={<span className="flex items-center gap-2"><ShieldCheck size={16} className="text-indigo-500" /> Hàng chờ PM phê duyệt ({pending.length})</span>}
        subtitle={`Người duyệt: ${pm?.name ?? 'chưa có PM'} · việc ưu tiên thấp được tự duyệt ở cổng trung gian`}
      />
      {pending.length === 0 ? (
        <EmptyState icon={<Inbox />} title="Không có việc chờ duyệt" description="Đội đang làm việc — PM không bị chặn ở đâu cả." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {pending.map((t) => {
            const wf = state.workflows.find((w) => w.id === t.run!.workflowId)
            const stage = wf?.stages[t.run!.stageIndex]
            const last = t.run!.history.at(-1)
            const lastWork = [...t.run!.history].reverse().find((e) => e.type === 'step_done')
            return (
              <li key={t.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
                <div className="min-w-60 flex-1">
                  <button onClick={() => setOpen(t)} className="cursor-pointer text-left text-sm font-medium hover:text-indigo-600">{t.title}</button>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <Badge className={RUN_STATUS[t.run!.status].badge}>{RUN_STATUS[t.run!.status].label}</Badge>
                    <Badge className={TASK_PRIORITY[t.priority].badge}>{TASK_PRIORITY[t.priority].label}</Badge>
                    <span>{wf?.name} · <b className="font-medium text-slate-700">{stage?.name}</b></span>
                    {t.run!.reworkCount > 0 && <span className="text-orange-600">Làm lại {t.run!.reworkCount}/{wf?.maxRework}</span>}
                    {last && <span>· {timeAgo(last.at)}</span>}
                  </div>
                  {lastWork && (
                    <p className="mt-1 text-xs text-slate-500">
                      Bàn giao bởi <AgentChip agent={state.agents.find((a) => a.name === lastWork.by)} />
                      {lastWork.note && <span className="italic"> — “{lastWork.note}”</span>}
                    </p>
                  )}
                </div>
                <ApprovalActions task={t} compact />
              </li>
            )
          })}
        </ul>
      )}
      {open && <TaskFormModal open task={open} onClose={() => setOpen(null)} />}
    </Card>
  )
}
