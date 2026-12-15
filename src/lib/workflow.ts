/**
 * Workflow engine — các hàm thuần (pure) điều khiển vòng đời một công việc chạy theo quy trình.
 *
 * Vòng đời:
 *   start → [stage work: các bước song song] → [cổng PM] → ... → completed
 *   - Cổng PM: approve → stage tiếp theo | reject → quay về `rejectTo` (tính 1 lần làm lại)
 *   - Bước kiểm tra có `failTo`: trả việc về stage trước mà không cần PM (tính 1 lần làm lại)
 *   - Vượt `maxRework` → escalated: PM quyết định cho làm lại thêm hoặc dừng
 *   - Cổng `autoApprove: 'low_priority'` tự duyệt cho task ưu tiên thấp
 */
import type { Agent, ID, Office, RunEvent, Task, TaskRun, Workflow, WorkflowStage, WorkflowStep } from '@/types'
import { now, uid } from './utils'

export interface EngineCtx {
  office: Office
  agents: Agent[]
}

export const resolveAgentId = (step: WorkflowStep, office: Office): ID | null =>
  step.agentId ?? (step.role ? office.seats[step.role] : null)

const agentName = (id: ID | null, ctx: EngineCtx) => ctx.agents.find((a) => a.id === id)?.name ?? 'Chưa có agent'
const pmName = (ctx: EngineCtx) => `PM ${agentName(ctx.office.seats.pm, ctx)}`

const ev = (e: Omit<RunEvent, 'id' | 'at'>): RunEvent => ({ id: uid('ev'), at: now(), ...e })

const stageIndexById = (wf: Workflow, id?: ID) => Math.max(0, wf.stages.findIndex((s) => s.id === id))

/** Bước đầu tiên chưa xong trong stage hiện tại */
export function pendingSteps(task: Task, wf: Workflow): WorkflowStep[] {
  const run = task.run
  if (!run || run.status === 'completed' || run.status === 'cancelled') return []
  const stage = wf.stages[run.stageIndex]
  return stage ? stage.steps.filter((s) => !run.stepsDone.includes(s.id)) : []
}

/** Đưa task vào stage `index`, xử lý tự duyệt và cập nhật trạng thái Kanban + người phụ trách */
function enterStage(task: Task, wf: Workflow, index: number, ctx: EngineCtx, history: RunEvent[], rework: boolean, reworkCount: number): Task {
  if (index >= wf.stages.length) {
    const run: TaskRun = { ...task.run!, stageIndex: wf.stages.length, stepsDone: [], reworkCount, status: 'completed', returnTo: undefined, history: [...history, ev({ type: 'completed', stageId: null, by: 'Hệ thống' })] }
    return { ...task, status: 'done', run }
  }
  const stage = wf.stages[index]!
  if (stage.kind === 'approval' && stage.autoApprove === 'low_priority' && task.priority === 'low') {
    const h = [...history, ev({ type: 'auto_approved', stageId: stage.id, by: 'Hệ thống', note: 'Ưu tiên thấp — tự động duyệt' })]
    return enterStage(task, wf, index + 1, ctx, h, false, reworkCount)
  }
  const first = stage.steps[0]
  const run: TaskRun = {
    workflowId: wf.id,
    stageIndex: index,
    stepsDone: [],
    reworkCount,
    status: stage.kind === 'approval' ? 'awaiting_approval' : rework ? 'rework' : 'running',
    history,
  }
  return {
    ...task,
    status: stage.kind === 'approval' ? 'review' : 'in_progress',
    assigneeId: first ? resolveAgentId(first, ctx.office) : task.assigneeId,
    run,
  }
}

export function startRun(task: Task, wf: Workflow, ctx: EngineCtx): Task {
  const history = [ev({ type: 'started', stageId: wf.stages[0]?.id ?? null, by: pmName(ctx), note: `Giao việc theo quy trình "${wf.name}"` })]
  return enterStage({ ...task, run: { workflowId: wf.id, stageIndex: 0, stepsDone: [], reworkCount: 0, status: 'running', history } }, wf, 0, ctx, history, false, 0)
}

export function completeStep(task: Task, wf: Workflow, stepId: ID, ctx: EngineCtx, note?: string): Task {
  const run = task.run
  if (!run || (run.status !== 'running' && run.status !== 'rework')) return task
  const stage = wf.stages[run.stageIndex]
  const step = stage?.steps.find((s) => s.id === stepId)
  if (!stage || stage.kind !== 'work' || !step || run.stepsDone.includes(stepId)) return task

  const stepsDone = [...run.stepsDone, stepId]
  const history = [...run.history, ev({ type: 'step_done', stageId: stage.id, stepId, by: agentName(resolveAgentId(step, ctx.office), ctx), note })]
  if (stepsDone.length < stage.steps.length) {
    // Còn bước song song chưa xong → chuyển người phụ trách sang bước còn lại
    const next = stage.steps.find((s) => !stepsDone.includes(s.id))!
    return { ...task, assigneeId: resolveAgentId(next, ctx.office), run: { ...run, stepsDone, history } }
  }
  return enterStage(task, wf, run.stageIndex + 1, ctx, history, false, run.reworkCount)
}

/** Tăng số lần làm lại; nếu vượt ngưỡng thì escalate lên PM thay vì vòng lặp vô hạn (tốn token) */
function sendBack(task: Task, wf: Workflow, targetIndex: number, ctx: EngineCtx, history: RunEvent[]): Task {
  const run = task.run!
  const reworkCount = run.reworkCount + 1
  if (reworkCount > wf.maxRework) {
    const stage = wf.stages[run.stageIndex]!
    return {
      ...task,
      status: 'review',
      assigneeId: ctx.office.seats.pm,
      run: {
        ...run,
        reworkCount,
        status: 'escalated',
        returnTo: targetIndex,
        history: [...history, ev({ type: 'escalated', stageId: stage.id, by: 'Hệ thống', note: `Vượt quá ${wf.maxRework} lần làm lại — cần PM quyết định` })],
      },
    }
  }
  return enterStage(task, wf, targetIndex, ctx, history, true, reworkCount)
}

export function failStep(task: Task, wf: Workflow, stepId: ID, ctx: EngineCtx, note?: string): Task {
  const run = task.run
  if (!run || (run.status !== 'running' && run.status !== 'rework')) return task
  const stage = wf.stages[run.stageIndex]
  const step = stage?.steps.find((s) => s.id === stepId)
  if (!stage || !step?.failTo) return task
  const history = [...run.history, ev({ type: 'step_failed', stageId: stage.id, stepId, by: agentName(resolveAgentId(step, ctx.office), ctx), note })]
  return sendBack(task, wf, stageIndexById(wf, step.failTo), ctx, history)
}

export function approve(task: Task, wf: Workflow, ctx: EngineCtx, note?: string): Task {
  const run = task.run
  if (!run || run.status !== 'awaiting_approval') return task
  const stage = wf.stages[run.stageIndex]!
  const history = [...run.history, ev({ type: 'approved', stageId: stage.id, by: pmName(ctx), note })]
  return enterStage(task, wf, run.stageIndex + 1, ctx, history, false, run.reworkCount)
}

export function reject(task: Task, wf: Workflow, ctx: EngineCtx, note?: string): Task {
  const run = task.run
  if (!run || run.status !== 'awaiting_approval') return task
  const stage = wf.stages[run.stageIndex]!
  const history = [...run.history, ev({ type: 'rejected', stageId: stage.id, by: pmName(ctx), note })]
  const target = stage.rejectTo ? stageIndexById(wf, stage.rejectTo) : Math.max(0, run.stageIndex - 1)
  return sendBack(task, wf, target, ctx, history)
}

/** PM xử lý escalation: cho thêm lượt làm lại (reset bộ đếm) */
export function extend(task: Task, wf: Workflow, ctx: EngineCtx, note?: string): Task {
  const run = task.run
  if (!run || run.status !== 'escalated') return task
  const history = [...run.history, ev({ type: 'extended', stageId: wf.stages[run.stageIndex]?.id ?? null, by: pmName(ctx), note })]
  return enterStage(task, wf, run.returnTo ?? run.stageIndex, ctx, history, true, 0)
}

export function cancelRun(task: Task, ctx: EngineCtx, note?: string): Task {
  const run = task.run
  if (!run || run.status === 'completed' || run.status === 'cancelled') return task
  return { ...task, run: { ...run, status: 'cancelled', history: [...run.history, ev({ type: 'cancelled', stageId: null, by: pmName(ctx), note })] } }
}

/* ---------------- Thống kê quy trình (dùng để hiển thị & ước lượng) ---------------- */
export interface WorkflowStats {
  stages: number
  gates: number
  steps: number
  parallelStages: number
  tokenBudget: number // nghìn tokens
  /** Đường găng: tổng thời gian tối đa của từng stage (stage song song tính theo bước dài nhất) */
  criticalPathMin: number
  /** Nếu chạy tuần tự toàn bộ — để thấy lợi ích của song song hoá */
  sequentialMin: number
}

export function workflowStats(wf: Workflow): WorkflowStats {
  const work = wf.stages.filter((s) => s.kind === 'work')
  const all = wf.stages.flatMap((s) => s.steps)
  return {
    stages: wf.stages.length,
    gates: wf.stages.filter((s) => s.kind === 'approval').length,
    steps: work.reduce((n, s) => n + s.steps.length, 0),
    parallelStages: work.filter((s) => s.steps.length > 1).length,
    tokenBudget: all.reduce((n, s) => n + s.tokenBudget, 0),
    criticalPathMin: wf.stages.reduce((n, s) => n + Math.max(0, ...s.steps.map((x) => x.timeoutMin)), 0),
    sequentialMin: all.reduce((n, s) => n + s.timeoutMin, 0),
  }
}

export const stageOf = (wf: Workflow, task: Task): WorkflowStage | undefined =>
  task.run ? wf.stages[task.run.stageIndex] : undefined
