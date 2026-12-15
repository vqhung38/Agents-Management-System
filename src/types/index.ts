// ===== Domain model của hệ thống quản lý đội nhóm Agents =====

export type ID = string

export type AgentStatus = 'active' | 'busy' | 'idle' | 'offline' | 'error'

export interface Agent {
  id: ID
  name: string
  role: string
  /** Model LLM agent sử dụng, ví dụ: claude-opus-5-5 */
  model: string
  status: AgentStatus
  /** Agent thuộc tối đa 1 team; null = chưa phân công */
  teamId: ID | null
  description: string
  systemPrompt: string
  tools: string[]
  stats: { tasksCompleted: number; successRate: number }
  createdAt: string
}

export interface Team {
  id: ID
  name: string
  description: string
  /** Màu nhận diện (tailwind color key) */
  color: TeamColor
  leadAgentId: ID | null
  createdAt: string
}

export type TeamColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet'

export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'review' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface Task {
  id: ID
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  teamId: ID | null
  assigneeId: ID | null
  createdAt: string
  /** Quy trình đang chạy cho công việc này (nếu có) */
  run?: TaskRun
}

/* ===================== Quy trình (Workflow) ===================== */

/** Cấp model theo độ khó công việc: dùng model rẻ/nhanh cho việc đơn giản, model mạnh cho việc khó */
export type ModelTier = 'fast' | 'balanced' | 'deep'

export interface WorkflowStep {
  id: ID
  name: string
  /** Vị trí đảm nhận — agent được lấy từ không gian dự án (office.seats) */
  role: SeatRole | null
  /** Chỉ định cứng một agent (ưu tiên hơn role) */
  agentId: ID | null
  description: string
  /** Đầu ra bàn giao cho bước sau (handoff packet) — chỉ truyền những thứ này, không truyền toàn bộ hội thoại */
  outputs: string[]
  /** Definition of Done: agent tự kiểm trước khi bàn giao */
  checklist: string[]
  modelTier: ModelTier
  /** Ngân sách token (nghìn tokens) */
  tokenBudget: number
  /** Thời gian tối đa (phút) trước khi cảnh báo / escalate */
  timeoutMin: number
  /** Bước kiểm tra (VD: QA) có thể trả việc về một giai đoạn trước, không cần qua PM */
  failTo?: ID
}

export interface WorkflowStage {
  id: ID
  name: string
  /** work = các bước trong stage chạy SONG SONG; approval = cổng phê duyệt của PM */
  kind: 'work' | 'approval'
  steps: WorkflowStep[]
  /** approval: khi PM từ chối thì quay về stage nào */
  rejectTo?: ID
  /** approval: tự động duyệt cho công việc ưu tiên thấp để tiết kiệm thời gian PM */
  autoApprove?: 'never' | 'low_priority'
}

export type WorkflowLane = 'full' | 'fast' | 'docs' | 'custom'

export interface Workflow {
  id: ID
  name: string
  description: string
  teamId: ID | null
  trigger: 'manual' | 'schedule' | 'webhook' | 'event'
  enabled: boolean
  lane: WorkflowLane
  /** Tổng số lần làm lại tối đa (từ chối + trả lỗi) trước khi escalate lên PM */
  maxRework: number
  stages: WorkflowStage[]
}

export type RunStatus = 'running' | 'rework' | 'awaiting_approval' | 'escalated' | 'completed' | 'cancelled'

export interface RunEvent {
  id: ID
  at: string
  type: 'started' | 'step_done' | 'step_failed' | 'approved' | 'auto_approved' | 'rejected' | 'escalated' | 'extended' | 'completed' | 'cancelled'
  stageId: ID | null
  stepId?: ID
  by: string
  note?: string
}

/** Trạng thái thực thi một quy trình gắn với một công việc */
export interface TaskRun {
  workflowId: ID
  stageIndex: number
  /** Các bước đã xong trong stage hiện tại */
  stepsDone: ID[]
  reworkCount: number
  status: RunStatus
  /** Khi escalate: stage sẽ quay về nếu PM cho làm lại thêm */
  returnTo?: number
  history: RunEvent[]
}

export type ActivityKind = 'team' | 'agent' | 'task' | 'workflow' | 'system'

export interface Activity {
  id: ID
  kind: ActivityKind
  message: string
  timestamp: string
}

/** Các vị trí trong không gian dự án: PM đứng đầu, bên dưới là 6 vai trò của đội AI Agents */
export type SeatRole = 'pm' | 'analysis' | 'design' | 'development' | 'architecture' | 'testing' | 'documentation'

export interface Office {
  projectName: string
  /** Mỗi vị trí gán cho tối đa 1 agent; một agent chỉ ngồi 1 vị trí */
  seats: Record<SeatRole, ID | null>
}

export interface AppState {
  office: Office
  teams: Team[]
  agents: Agent[]
  tasks: Task[]
  workflows: Workflow[]
  activities: Activity[]
}
