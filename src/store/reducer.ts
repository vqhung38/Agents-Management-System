import type { Agent, AppState, Activity, ActivityKind, ID, SeatRole, Task, Team, Workflow } from '@/types'
import { SEAT_ROLES } from '@/lib/constants'
import * as engine from '@/lib/workflow'
import { now, uid } from '@/lib/utils'

export type Action =
  | { type: 'team/upsert'; team: Team }
  | { type: 'team/delete'; id: ID }
  | { type: 'agent/upsert'; agent: Agent }
  | { type: 'agent/delete'; id: ID }
  | { type: 'agent/assign'; agentId: ID; teamId: ID | null }
  | { type: 'task/upsert'; task: Task }
  | { type: 'task/delete'; id: ID }
  | { type: 'workflow/upsert'; workflow: Workflow }
  | { type: 'workflow/delete'; id: ID }
  | { type: 'workflow/toggle'; id: ID }
  | { type: 'office/assign'; role: SeatRole; agentId: ID | null }
  | { type: 'run/start'; taskId: ID; workflowId: ID }
  | { type: 'run/completeStep'; taskId: ID; stepId: ID; note?: string }
  | { type: 'run/failStep'; taskId: ID; stepId: ID; note?: string }
  | { type: 'run/approve'; taskId: ID; note?: string }
  | { type: 'run/reject'; taskId: ID; note?: string }
  | { type: 'run/extend'; taskId: ID; note?: string }
  | { type: 'run/cancel'; taskId: ID; note?: string }
  | { type: 'state/reset'; state: AppState }

const upsert = <T extends { id: ID }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list]

const log = (state: AppState, kind: ActivityKind, message: string): Activity[] =>
  [{ id: uid('act'), kind, message, timestamp: now() }, ...state.activities].slice(0, 200)

function clearAgentFromSeats(seats: AppState['office']['seats'], agentId: ID) {
  const next = { ...seats }
  for (const k of Object.keys(next) as SeatRole[]) if (next[k] === agentId) next[k] = null
  return next
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'team/upsert': {
      const isNew = !state.teams.some((t) => t.id === action.team.id)
      return {
        ...state,
        teams: upsert(state.teams, action.team),
        activities: log(state, 'team', `Team "${action.team.name}" được ${isNew ? 'tạo' : 'cập nhật'}`),
      }
    }
    case 'team/delete': {
      const team = state.teams.find((t) => t.id === action.id)
      return {
        ...state,
        teams: state.teams.filter((t) => t.id !== action.id),
        // Giải phóng agent / task / workflow thuộc team bị xoá
        agents: state.agents.map((a) => (a.teamId === action.id ? { ...a, teamId: null } : a)),
        tasks: state.tasks.map((t) => (t.teamId === action.id ? { ...t, teamId: null } : t)),
        workflows: state.workflows.map((w) => (w.teamId === action.id ? { ...w, teamId: null } : w)),
        activities: log(state, 'team', `Team "${team?.name}" đã bị xoá`),
      }
    }
    case 'agent/upsert': {
      const isNew = !state.agents.some((a) => a.id === action.agent.id)
      return {
        ...state,
        agents: upsert(state.agents, action.agent),
        activities: log(state, 'agent', `Agent ${action.agent.name} được ${isNew ? 'tạo mới' : 'cập nhật'}`),
      }
    }
    case 'agent/delete': {
      const agent = state.agents.find((a) => a.id === action.id)
      return {
        ...state,
        agents: state.agents.filter((a) => a.id !== action.id),
        teams: state.teams.map((t) => (t.leadAgentId === action.id ? { ...t, leadAgentId: null } : t)),
        office: { ...state.office, seats: clearAgentFromSeats(state.office.seats, action.id) },
        tasks: state.tasks.map((t) => (t.assigneeId === action.id ? { ...t, assigneeId: null } : t)),
        workflows: state.workflows.map((w) => ({
          ...w,
          stages: w.stages.map((st) => ({
            ...st,
            steps: st.steps.map((s) => (s.agentId === action.id ? { ...s, agentId: null } : s)),
          })),
        })),
        activities: log(state, 'agent', `Agent ${agent?.name} đã bị xoá`),
      }
    }
    case 'agent/assign': {
      const agent = state.agents.find((a) => a.id === action.agentId)
      const team = state.teams.find((t) => t.id === action.teamId)
      if (!agent) return state
      return {
        ...state,
        agents: state.agents.map((a) => (a.id === action.agentId ? { ...a, teamId: action.teamId } : a)),
        // Nếu agent rời team mà đang là lead thì bỏ lead
        teams: state.teams.map((t) =>
          t.leadAgentId === action.agentId && t.id !== action.teamId ? { ...t, leadAgentId: null } : t,
        ),
        activities: log(
          state,
          'agent',
          team ? `${agent.name} được thêm vào ${team.name}` : `${agent.name} được gỡ khỏi team`,
        ),
      }
    }
    case 'task/upsert': {
      const prev = state.tasks.find((t) => t.id === action.task.id)
      const msg = !prev
        ? `Task "${action.task.title}" được tạo`
        : prev.status !== action.task.status
          ? `Task "${action.task.title}" chuyển trạng thái`
          : `Task "${action.task.title}" được cập nhật`
      return { ...state, tasks: upsert(state.tasks, action.task), activities: log(state, 'task', msg) }
    }
    case 'task/delete':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) }
    case 'workflow/upsert':
      return {
        ...state,
        workflows: upsert(state.workflows, action.workflow),
        activities: log(state, 'workflow', `Workflow "${action.workflow.name}" được lưu`),
      }
    case 'workflow/delete':
      return { ...state, workflows: state.workflows.filter((w) => w.id !== action.id) }
    case 'workflow/toggle': {
      const wf = state.workflows.find((w) => w.id === action.id)
      if (!wf) return state
      return {
        ...state,
        workflows: state.workflows.map((w) => (w.id === action.id ? { ...w, enabled: !w.enabled } : w)),
        activities: log(state, 'workflow', `Workflow "${wf.name}" ${wf.enabled ? 'tạm dừng' : 'được bật'}`),
      }
    }
    case 'office/assign': {
      const agent = action.agentId ? state.agents.find((a) => a.id === action.agentId) : null
      // Một agent chỉ ngồi một vị trí: gỡ khỏi vị trí cũ trước khi gán
      const seats = action.agentId ? clearAgentFromSeats(state.office.seats, action.agentId) : { ...state.office.seats }
      seats[action.role] = action.agentId
      const label = SEAT_ROLES[action.role].label
      return {
        ...state,
        office: { ...state.office, seats },
        activities: log(state, 'agent', agent ? `${agent.name} được xếp vào vị trí ${label}` : `Vị trí ${label} để trống`),
      }
    }
    case 'run/start':
    case 'run/completeStep':
    case 'run/failStep':
    case 'run/approve':
    case 'run/reject':
    case 'run/extend':
    case 'run/cancel':
      return runReducer(state, action)
    case 'state/reset':
      return action.state
  }
}

/* ---------------- Workflow run: uỷ quyền cho engine thuần ---------------- */
type RunAction = Extract<Action, { type: `run/${string}` }>

const RUN_LOG: Record<RunAction['type'], (title: string, wf: string) => string> = {
  'run/start': (t, wf) => `Task "${t}" được giao theo quy trình "${wf}"`,
  'run/completeStep': (t) => `Task "${t}" hoàn thành một bước`,
  'run/failStep': (t) => `Task "${t}" bị trả về để sửa`,
  'run/approve': (t) => `PM phê duyệt "${t}"`,
  'run/reject': (t) => `PM yêu cầu làm lại "${t}"`,
  'run/extend': (t) => `PM cho phép làm lại thêm "${t}"`,
  'run/cancel': (t) => `Quy trình của "${t}" bị dừng`,
}

function runReducer(state: AppState, action: RunAction): AppState {
  const task = state.tasks.find((t) => t.id === action.taskId)
  if (!task) return state
  const wfId = action.type === 'run/start' ? action.workflowId : task.run?.workflowId
  const wf = state.workflows.find((w) => w.id === wfId)
  if (!wf) return state
  const ctx: engine.EngineCtx = { office: state.office, agents: state.agents }

  let next: Task
  switch (action.type) {
    case 'run/start': next = engine.startRun(task, wf, ctx); break
    case 'run/completeStep': next = engine.completeStep(task, wf, action.stepId, ctx, action.note); break
    case 'run/failStep': next = engine.failStep(task, wf, action.stepId, ctx, action.note); break
    case 'run/approve': next = engine.approve(task, wf, ctx, action.note); break
    case 'run/reject': next = engine.reject(task, wf, ctx, action.note); break
    case 'run/extend': next = engine.extend(task, wf, ctx, action.note); break
    case 'run/cancel': next = engine.cancelRun(task, ctx, action.note); break
  }
  if (next === task) return state

  let message = RUN_LOG[action.type](task.title, wf.name)
  if (next.run?.status === 'completed' && task.run?.status !== 'completed') message = `Task "${task.title}" hoàn thành quy trình`
  if (next.run?.status === 'escalated' && task.run?.status !== 'escalated') message = `Task "${task.title}" vượt số lần làm lại — escalate lên PM`
  return {
    ...state,
    tasks: state.tasks.map((t) => (t.id === task.id ? next : t)),
    activities: log(state, 'workflow', message),
  }
}
