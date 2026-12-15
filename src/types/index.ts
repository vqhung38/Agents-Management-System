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
}

export interface WorkflowStep {
  id: ID
  agentId: ID | null
  action: string
}

export interface Workflow {
  id: ID
  name: string
  description: string
  teamId: ID | null
  trigger: 'manual' | 'schedule' | 'webhook' | 'event'
  enabled: boolean
  steps: WorkflowStep[]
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
