import { useState } from 'react'
import { Check, CheckCircle2, Circle, CircleDot, CornerUpLeft, Play, ShieldCheck } from 'lucide-react'
import type { RunEvent, Task } from '@/types'
import { Badge, Button, Input, Select } from '@/components/ui'
import { MODEL_TIER, RUN_STATUS, SEAT_ROLES } from '@/lib/constants'
import { resolveAgentId } from '@/lib/workflow'
import { cn, timeAgo } from '@/lib/utils'
import { useLookups, useStore } from '@/store/AppStore'
import { ApprovalActions } from './ApprovalActions'

const EVENT_LABEL: Record<RunEvent['type'], string> = {
  started: 'Bắt đầu', step_done: 'Hoàn thành bước', step_failed: 'Trả lỗi', approved: 'Phê duyệt',
  auto_approved: 'Tự duyệt', rejected: 'Yêu cầu làm lại', escalated: 'Escalate', extended: 'Cho làm lại thêm',
  completed: 'Hoàn thành', cancelled: 'Dừng',
}
const EVENT_DOT: Partial<Record<RunEvent['type'], string>> = {
  approved: 'bg-emerald-500', auto_approved: 'bg-emerald-400', completed: 'bg-emerald-600',
  rejected: 'bg-rose-500', step_failed: 'bg-rose-500', escalated: 'bg-rose-600', cancelled: 'bg-slate-400',
}

/** Chọn quy trình để giao việc (dùng khi task chưa chạy quy trình) */
export function WorkflowPicker({ value, onChange, teamId }: { value: string; onChange: (id: string) => void; teamId: string | null }) {
  const { state } = useStore()
  const list = state.workflows.filter((w) => w.enabled && w.lane !== 'custom')
  const sorted = [...list].sort((a, b) => Number(b.teamId === teamId) - Number(a.teamId === teamId))
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— Không dùng quy trình —</option>
      {sorted.map((w) => <option key={w.id} value={w.id}>{w.name} · {w.stages.length} giai đoạn</option>)}
    </Select>
  )
}

export function TaskRunPanel({ taskId }: { taskId: string }) {
  const { state, dispatch } = useStore()
  const { agentById } = useLookups()
  const task = state.tasks.find((t) => t.id === taskId) as Task | undefined
  const [pick, setPick] = useState('wf_standard')
  const [note, setNote] = useState('')
  if (!task) return null
  const run = task.run
  const wf = run ? state.workflows.find((w) => w.id === run.workflowId) : null

  if (!run || !wf || run.status === 'cancelled') {
    return (
      <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
        <p className="text-sm font-medium">Giao việc theo quy trình</p>
        <p className="mb-3 text-xs text-slate-500">
          {run?.status === 'cancelled' ? 'Quy trình trước đã bị dừng. Có thể bắt đầu lại.' : 'PM chọn quy trình — hệ thống tự chuyển việc qua từng agent và các cổng phê duyệt.'}
        </p>
        <div className="flex gap-2">
          <WorkflowPicker value={pick} onChange={setPick} teamId={task.teamId} />
          <Button disabled={!pick} onClick={() => dispatch({ type: 'run/start', taskId: task.id, workflowId: pick })}><Play size={14} /> Bắt đầu</Button>
        </div>
      </div>
    )
  }

  const active = run.status === 'running' || run.status === 'rework'
  const stageNameById = (id?: string) => wf.stages.find((s) => s.id === id)?.name
  const act = (type: 'run/completeStep' | 'run/failStep', stepId: string) => {
    dispatch({ type, taskId: task.id, stepId, note: note.trim() || undefined })
    setNote('')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">{wf.name}</p>
          <p className={cn('text-xs', run.reworkCount > wf.maxRework ? 'text-rose-600' : 'text-slate-500')}>Làm lại {run.reworkCount}/{wf.maxRework} lần{run.reworkCount > wf.maxRework && ' — vượt ngưỡng'}</p>
        </div>
        <Badge className={RUN_STATUS[run.status].badge}>{RUN_STATUS[run.status].label}</Badge>
      </div>

      {/* Stepper các giai đoạn */}
      <ol className="space-y-1">
        {wf.stages.map((stage, i) => {
          const isDone = i < run.stageIndex || run.status === 'completed'
          const isCurrent = i === run.stageIndex && run.status !== 'completed'
          return (
            <li key={stage.id} className={cn('rounded-lg px-3 py-2', isCurrent && 'bg-amber-50 ring-1 ring-amber-200')}>
              <div className="flex items-center gap-2 text-sm">
                {isDone ? <CheckCircle2 size={16} className="text-emerald-500" /> : isCurrent ? <CircleDot size={16} className="text-amber-500" /> : <Circle size={16} className="text-slate-300" />}
                {stage.kind === 'approval' && <ShieldCheck size={14} className="text-indigo-500" />}
                <span className={cn('flex-1', isDone ? 'text-slate-500' : isCurrent ? 'font-medium' : 'text-slate-400')}>{stage.name}</span>
                {stage.kind === 'work' && stage.steps.length > 1 && <span className="text-[10px] text-slate-400">song song</span>}
              </div>

              {isCurrent && stage.kind === 'work' && run.status !== 'escalated' && (
                <div className="mt-2 space-y-2 pl-6">
                  {stage.steps.map((step) => {
                    const done = run.stepsDone.includes(step.id)
                    const agentId = resolveAgentId(step, state.office)
                    const agent = agentId ? agentById.get(agentId) : null
                    return (
                      <div key={step.id} className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
                        <div className="flex flex-wrap items-center gap-2">
                          {step.role && <span className="text-[10px] font-bold uppercase" style={{ color: SEAT_ROLES[step.role].hex }}>{SEAT_ROLES[step.role].label}</span>}
                          <span className="text-sm font-medium">{step.name}</span>
                          <span className="text-xs text-slate-500">· {agent?.name ?? 'chưa có agent'}</span>
                          <Badge className={MODEL_TIER[step.modelTier].badge}>{MODEL_TIER[step.modelTier].model}</Badge>
                          <span className="text-[11px] text-slate-400">≤ {step.tokenBudget}k tokens · {step.timeoutMin}′</span>
                        </div>
                        {step.outputs.length > 0 && <p className="mt-1 text-xs text-slate-500">Bàn giao: {step.outputs.join(' · ')}</p>}
                        {done ? (
                          <p className="mt-1.5 flex items-center gap-1 text-xs text-emerald-600"><Check size={12} /> Đã bàn giao — chờ bước song song</p>
                        ) : (
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Button size="sm" disabled={!active} onClick={() => act('run/completeStep', step.id)}><Check size={13} /> Hoàn thành & bàn giao</Button>
                            {step.failTo && (
                              <Button size="sm" variant="secondary" className="text-rose-600" disabled={!active} onClick={() => act('run/failStep', step.id)}>
                                <CornerUpLeft size={13} /> Trả lỗi → {stageNameById(step.failTo)}
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                  <Input className="!py-1.5 text-xs" placeholder="Ghi chú bàn giao (tuỳ chọn)" value={note} onChange={(e) => setNote(e.target.value)} />
                </div>
              )}

              {isCurrent && stage.kind === 'approval' && (
                <div className="mt-2 space-y-2 pl-6">
                  <ul className="space-y-0.5 text-xs text-slate-600">
                    {stage.steps[0]?.checklist.map((c) => <li key={c}>☐ {c}</li>)}
                  </ul>
                  <ApprovalActions task={task} />
                </div>
              )}
              {i === run.stageIndex && run.status === 'escalated' && stage.kind === 'work' && (
                <div className="mt-2 space-y-2 pl-6">
                  <p className="text-xs text-rose-600">Đã làm lại quá {wf.maxRework} lần. Agent tạm dừng — PM quyết định cho làm lại thêm hay dừng quy trình.</p>
                  <ApprovalActions task={task} />
                </div>
              )}
            </li>
          )
        })}
      </ol>

      {/* Lịch sử */}
      <div>
        <p className="mb-2 text-xs font-medium text-slate-600">Lịch sử</p>
        <ul className="max-h-48 space-y-2 overflow-y-auto">
          {[...run.history].reverse().map((e) => (
            <li key={e.id} className="flex gap-2 text-xs">
              <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', EVENT_DOT[e.type] ?? 'bg-indigo-400')} />
              <div className="flex-1">
                <span className="font-medium text-slate-700">{EVENT_LABEL[e.type]}</span>
                {e.stageId && <span className="text-slate-500"> · {stageNameById(e.stageId)}</span>}
                <span className="text-slate-500"> · {e.by}</span>
                {e.note && <p className="italic text-slate-500">“{e.note}”</p>}
              </div>
              <span className="shrink-0 text-slate-400">{timeAgo(e.at)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
