import { useMemo, useState } from 'react'
import { Clock, Coins, GitFork, Lightbulb, ShieldCheck, Workflow as WorkflowIcon } from 'lucide-react'
import type { Task, WorkflowStep } from '@/types'
import { Badge, Card, CardHeader, EmptyState, PageHeader } from '@/components/ui'
import { AgentChip, TeamTag } from '@/components/shared'
import { TaskFormModal } from '@/components/forms/TaskFormModal'
import { PipelineView } from '@/components/workflow/PipelineView'
import { ApprovalInbox } from '@/components/workflow/ApprovalInbox'
import { LANE_LABEL, MODEL_TIER, OPTIMIZATION_PRINCIPLES, RUN_STATUS, SEAT_ROLES, TRIGGER_LABEL } from '@/lib/constants'
import { resolveAgentId, workflowStats } from '@/lib/workflow'
import { cn } from '@/lib/utils'
import { useLookups, useStore } from '@/store/AppStore'

const fmtMin = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}′` : ''}` : `${m}′`)

export function WorkflowsPage() {
  const { state, dispatch } = useStore()
  const { teamById, agentById } = useLookups()
  const [selectedId, setSelectedId] = useState(state.workflows[0]?.id ?? '')
  const [step, setStep] = useState<WorkflowStep | null>(null)
  const [openTask, setOpenTask] = useState<Task | null>(null)

  const wf = state.workflows.find((w) => w.id === selectedId) ?? state.workflows[0]
  const stats = useMemo(() => (wf ? workflowStats(wf) : null), [wf])
  const runs = wf ? state.tasks.filter((t) => t.run?.workflowId === wf.id) : []

  if (!wf || !stats) {
    return (<><PageHeader title="Quy trình làm việc" /><Card><EmptyState icon={<WorkflowIcon />} title="Chưa có quy trình" /></Card></>)
  }
  const saved = Math.round((1 - stats.criticalPathMin / stats.sequentialMin) * 100)
  const stepAgentId = step ? resolveAgentId(step, state.office) : null

  return (
    <>
      <PageHeader title="Quy trình làm việc" description="PM giao việc → đội AI Agents thực hiện theo giai đoạn → PM phê duyệt. Tối ưu thời gian bằng song song hoá, tối ưu tài nguyên bằng ngân sách & chọn model theo độ khó." />

      <ApprovalInbox />

      {/* Chọn quy trình */}
      <div className="mt-6 mb-4 flex flex-wrap gap-2">
        {state.workflows.map((w) => (
          <button
            key={w.id}
            onClick={() => { setSelectedId(w.id); setStep(null) }}
            className={cn('flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ring-inset transition',
              w.id === wf.id ? 'bg-indigo-600 text-white ring-indigo-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50')}
          >
            <span className={cn('h-1.5 w-1.5 rounded-full', w.enabled ? 'bg-emerald-400' : 'bg-slate-300')} />
            {w.name}
          </button>
        ))}
      </div>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{wf.name}</h2>
              <Badge>{LANE_LABEL[wf.lane]}</Badge>
              <Badge>{TRIGGER_LABEL[wf.trigger]}</Badge>
            </div>
            <p className="mt-1 max-w-3xl text-sm text-slate-500">{wf.description}</p>
            <div className="mt-2"><TeamTag team={wf.teamId ? teamById.get(wf.teamId) : null} /></div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            {wf.enabled ? 'Đang bật' : 'Đang tắt'}
            <button
              role="switch"
              aria-checked={wf.enabled}
              onClick={() => dispatch({ type: 'workflow/toggle', id: wf.id })}
              className={cn('relative h-6 w-11 cursor-pointer rounded-full transition-colors', wf.enabled ? 'bg-indigo-600' : 'bg-slate-300')}
            >
              <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', wf.enabled ? 'left-5.5' : 'left-0.5')} />
            </button>
          </label>
        </div>

        {/* Chỉ số */}
        <div className="grid grid-cols-2 gap-px border-b border-slate-100 bg-slate-100 md:grid-cols-4">
          {[
            { icon: <WorkflowIcon size={15} />, label: 'Giai đoạn', value: `${stats.stages}`, hint: `${stats.steps} bước công việc` },
            { icon: <ShieldCheck size={15} />, label: 'Cổng PM', value: `${stats.gates}`, hint: `Làm lại tối đa ${wf.maxRework} lần` },
            { icon: <Coins size={15} />, label: 'Ngân sách token', value: `${stats.tokenBudget}k`, hint: 'Tổng trần của mọi bước' },
            { icon: <Clock size={15} />, label: 'Thời gian tối đa', value: fmtMin(stats.criticalPathMin), hint: saved > 0 ? `Nhanh hơn ${saved}% nhờ song song (tuần tự: ${fmtMin(stats.sequentialMin)})` : 'Chạy tuần tự' },
          ].map((k) => (
            <div key={k.label} className="bg-white p-4">
              <p className="flex items-center gap-1.5 text-xs text-slate-500">{k.icon}{k.label}</p>
              <p className="mt-1 text-xl font-semibold">{k.value}</p>
              <p className="text-[11px] text-slate-400">{k.hint}</p>
            </div>
          ))}
        </div>

        <div className="p-5">
          <PipelineView workflow={wf} selectedStepId={step?.id} onSelectStep={(s) => setStep((cur) => (cur?.id === s.id ? null : s))} />
          <p className="mt-2 text-xs text-slate-400">Bấm vào một bước để xem đầu ra bàn giao và checklist.</p>
        </div>

        {step && (
          <div className="grid grid-cols-1 gap-5 border-t border-slate-100 bg-slate-50/60 p-5 md:grid-cols-3">
            <div>
              {step.role && <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: SEAT_ROLES[step.role].hex }}>{SEAT_ROLES[step.role].label}</p>}
              <p className="font-semibold">{step.name}</p>
              {step.description && <p className="mt-1 text-sm text-slate-600">{step.description}</p>}
              <div className="mt-3 space-y-1 text-xs text-slate-600">
                <p>Agent: <AgentChip agent={stepAgentId ? agentById.get(stepAgentId) : null} /></p>
                <p>Model: <b className="font-mono">{MODEL_TIER[step.modelTier].model}</b> — {MODEL_TIER[step.modelTier].hint}</p>
                <p>Trần: {step.tokenBudget}k tokens · {step.timeoutMin} phút</p>
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-700">Đầu ra bàn giao</p>
              <ul className="space-y-1 text-sm text-slate-600">{step.outputs.map((o) => <li key={o}>→ {o}</li>)}</ul>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-700">Checklist (Definition of Done)</p>
              <ul className="space-y-1 text-sm text-slate-600">{step.checklist.map((c) => <li key={c}>☑ {c}</li>)}</ul>
            </div>
          </div>
        )}
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title={`Công việc đang chạy theo "${wf.name}" (${runs.length})`} />
          {runs.length === 0 ? (
            <EmptyState title="Chưa có công việc nào" description="Tạo công việc và chọn quy trình này để bắt đầu." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {runs.map((t) => {
                const r = t.run!
                const stage = wf.stages[r.stageIndex]
                return (
                  <li key={t.id}>
                    <button onClick={() => setOpenTask(t)} className="flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-left hover:bg-slate-50">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{t.title}</p>
                        <p className="text-xs text-slate-500">{r.status === 'completed' ? 'Đã qua mọi giai đoạn' : stage?.name}</p>
                      </div>
                      {/* tiến độ */}
                      <div className="hidden w-32 sm:block">
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full bg-indigo-500" style={{ width: `${(Math.min(r.stageIndex, wf.stages.length) / wf.stages.length) * 100}%` }} />
                        </div>
                      </div>
                      <Badge className={RUN_STATUS[r.status].badge}>{RUN_STATUS[r.status].label}</Badge>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title={<span className="flex items-center gap-2"><Lightbulb size={16} className="text-amber-500" /> Nguyên tắc tối ưu</span>} />
          <ul className="space-y-3 p-5">
            {OPTIMIZATION_PRINCIPLES.map((p, i) => (
              <li key={p.title} className="flex gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[10px] font-semibold text-indigo-600">{i + 1}</span>
                <div>
                  <p className="text-sm font-medium">{p.title}</p>
                  <p className="text-xs text-slate-500">{p.desc}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 border-t border-slate-100 px-5 py-3">
            {Object.values(MODEL_TIER).map((t) => <Badge key={t.model} className={t.badge}><GitFork size={10} className="rotate-90" /> {t.label}: {t.model}</Badge>)}
          </div>
        </Card>
      </div>

      {openTask && <TaskFormModal open task={openTask} onClose={() => setOpenTask(null)} />}
    </>
  )
}
