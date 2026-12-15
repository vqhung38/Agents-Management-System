import { ArrowRight, Clock, Coins, CornerUpLeft, GitFork, ShieldCheck, Zap } from 'lucide-react'
import type { Workflow, WorkflowStep } from '@/types'
import { Avatar, Badge } from '@/components/ui'
import { MODEL_TIER, SEAT_ROLES } from '@/lib/constants'
import { resolveAgentId } from '@/lib/workflow'
import { cn } from '@/lib/utils'
import { useLookups, useStore } from '@/store/AppStore'

/** Sơ đồ quy trình: các giai đoạn theo chiều ngang, bước song song xếp chồng, cổng PM dạng khiên */
export function PipelineView({ workflow, selectedStepId, onSelectStep, activeStageIndex }: {
  workflow: Workflow
  selectedStepId?: string | null
  onSelectStep?: (step: WorkflowStep) => void
  activeStageIndex?: number
}) {
  const stageName = (id?: string) => workflow.stages.find((s) => s.id === id)?.name ?? '—'

  return (
    <div className="flex items-stretch gap-2 overflow-x-auto pb-2">
      {workflow.stages.map((stage, i) => {
        const active = activeStageIndex === i
        return (
          <div key={stage.id} className="flex items-stretch gap-2">
            {i > 0 && <div className="flex items-center text-slate-300"><ArrowRight size={18} /></div>}
            {stage.kind === 'approval' ? (
              <button
                onClick={() => onSelectStep?.(stage.steps[0]!)}
                className={cn(
                  'flex w-44 shrink-0 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-3 py-4 text-center transition',
                  selectedStepId === stage.steps[0]?.id ? 'border-indigo-500 bg-indigo-50' : 'border-indigo-200 bg-indigo-50/40 hover:border-indigo-400',
                  active && 'ring-2 ring-amber-400 ring-offset-2',
                )}
              >
                <ShieldCheck className="text-indigo-500" size={26} />
                <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-500">Cổng PM</p>
                <p className="text-sm font-semibold text-slate-800">{stage.name}</p>
                <p className="mt-2 flex items-center gap-1 text-[11px] text-rose-600"><CornerUpLeft size={12} /> Từ chối → {stageName(stage.rejectTo)}</p>
                {stage.autoApprove === 'low_priority' && (
                  <Badge className="mt-1.5 bg-emerald-50 text-emerald-700 ring-emerald-600/20"><Zap size={10} /> Tự duyệt nếu ưu tiên thấp</Badge>
                )}
              </button>
            ) : (
              <div className={cn('flex w-60 shrink-0 flex-col rounded-2xl bg-slate-50 p-2.5 ring-1 ring-slate-200', active && 'ring-2 ring-amber-400')}>
                <div className="mb-2 flex items-center justify-between px-1">
                  <p className="text-xs font-semibold text-slate-700">{i + 1}. {stage.name}</p>
                  {stage.steps.length > 1 && <Badge className="bg-amber-50 text-amber-700 ring-amber-600/20"><GitFork size={10} /> Song song</Badge>}
                </div>
                <div className="flex flex-1 flex-col gap-2">
                  {stage.steps.map((step) => (
                    <StepCard key={step.id} step={step} selected={selectedStepId === step.id} onClick={() => onSelectStep?.(step)} failToName={step.failTo ? stageName(step.failTo) : undefined} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function StepCard({ step, selected, onClick, failToName }: { step: WorkflowStep; selected: boolean; onClick: () => void; failToName?: string }) {
  const { state } = useStore()
  const { agentById } = useLookups()
  const agentId = resolveAgentId(step, state.office)
  const agent = agentId ? agentById.get(agentId) : null
  const role = step.role ? SEAT_ROLES[step.role] : null
  const tier = MODEL_TIER[step.modelTier]
  return (
    <button
      onClick={onClick}
      className={cn('w-full cursor-pointer rounded-xl bg-white p-2.5 text-left shadow-sm ring-1 transition', selected ? 'ring-2 ring-indigo-500' : 'ring-slate-200 hover:ring-indigo-300')}
      style={{ borderLeft: `4px solid ${role?.hex ?? '#94a3b8'}` }}
    >
      {role && <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: role.hex }}>{role.label}</p>}
      <p className="text-sm font-medium leading-snug text-slate-800">{step.name}</p>
      <div className="mt-2 flex items-center gap-1.5">
        {agent ? <Avatar name={agent.name} size="sm" /> : null}
        <span className={cn('text-xs', agent ? 'text-slate-600' : 'text-rose-500')}>{agent?.name ?? 'Chưa có agent'}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
        <Badge className={tier.badge}>{tier.label}</Badge>
        <span className="flex items-center gap-0.5"><Coins size={11} />{step.tokenBudget}k</span>
        <span className="flex items-center gap-0.5"><Clock size={11} />{step.timeoutMin}′</span>
      </div>
      {failToName && <p className="mt-1.5 flex items-center gap-1 text-[11px] text-rose-600"><CornerUpLeft size={11} /> Lỗi → {failToName}</p>}
    </button>
  )
}
