import type { Agent, AppState, Activity, ActivityKind, ID, SeatRole, Task, Team, Workflow } from '@/types'
import { SEAT_ROLES } from '@/lib/constants'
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
          steps: w.steps.map((s) => (s.agentId === action.id ? { ...s, agentId: null } : s)),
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
    case 'state/reset':
      return action.state
  }
}
