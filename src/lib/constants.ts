import type { AgentStatus, SeatRole, TaskPriority, TaskStatus, TeamColor } from '@/types'

export const AGENT_STATUS: Record<AgentStatus, { label: string; dot: string; badge: string; hex: string }> = {
  active: { label: 'Hoạt động', dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', hex: '#10b981' },
  busy: { label: 'Đang bận', dot: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700 ring-amber-600/20', hex: '#f59e0b' },
  idle: { label: 'Rảnh', dot: 'bg-sky-500', badge: 'bg-sky-50 text-sky-700 ring-sky-600/20', hex: '#0ea5e9' },
  offline: { label: 'Offline', dot: 'bg-slate-400', badge: 'bg-slate-100 text-slate-600 ring-slate-500/20', hex: '#94a3b8' },
  error: { label: 'Lỗi', dot: 'bg-rose-500', badge: 'bg-rose-50 text-rose-700 ring-rose-600/20', hex: '#f43f5e' },
}

export const TASK_STATUS: Record<TaskStatus, { label: string; color: string }> = {
  backlog: { label: 'Backlog', color: 'bg-slate-400' },
  todo: { label: 'Cần làm', color: 'bg-sky-500' },
  in_progress: { label: 'Đang làm', color: 'bg-amber-500' },
  review: { label: 'Review', color: 'bg-violet-500' },
  done: { label: 'Hoàn thành', color: 'bg-emerald-500' },
}
export const TASK_STATUS_ORDER: TaskStatus[] = ['backlog', 'todo', 'in_progress', 'review', 'done']

export const TASK_PRIORITY: Record<TaskPriority, { label: string; badge: string }> = {
  low: { label: 'Thấp', badge: 'bg-slate-100 text-slate-600 ring-slate-500/20' },
  medium: { label: 'Trung bình', badge: 'bg-sky-50 text-sky-700 ring-sky-600/20' },
  high: { label: 'Cao', badge: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
  urgent: { label: 'Khẩn cấp', badge: 'bg-rose-50 text-rose-700 ring-rose-600/20' },
}

export const TEAM_COLORS: Record<TeamColor, { bg: string; soft: string; text: string }> = {
  indigo: { bg: 'bg-indigo-500', soft: 'bg-indigo-50', text: 'text-indigo-700' },
  emerald: { bg: 'bg-emerald-500', soft: 'bg-emerald-50', text: 'text-emerald-700' },
  amber: { bg: 'bg-amber-500', soft: 'bg-amber-50', text: 'text-amber-700' },
  rose: { bg: 'bg-rose-500', soft: 'bg-rose-50', text: 'text-rose-700' },
  sky: { bg: 'bg-sky-500', soft: 'bg-sky-50', text: 'text-sky-700' },
  violet: { bg: 'bg-violet-500', soft: 'bg-violet-50', text: 'text-violet-700' },
}

export const MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-fable-5-2']

export const AVAILABLE_TOOLS = [
  'web_search', 'code_exec', 'file_system', 'github', 'slack', 'email', 'database', 'browser', 'calendar',
]

export const TRIGGER_LABEL = {
  manual: 'Thủ công',
  schedule: 'Theo lịch',
  webhook: 'Webhook',
  event: 'Sự kiện',
} as const

/** Định nghĩa các vị trí trong không gian dự án 3D */
export const SEAT_ROLES: Record<SeatRole, { label: string; title: string; hex: string; description: string }> = {
  pm: { label: 'Product Manager', title: 'Quản lý sản phẩm', hex: '#6366f1', description: 'Đứng đầu dự án: định hướng sản phẩm, ưu tiên backlog, điều phối toàn bộ đội agents.' },
  analysis: { label: 'Phân tích', title: 'Business Analyst', hex: '#0ea5e9', description: 'Thu thập & phân tích yêu cầu, viết user story và tiêu chí chấp nhận.' },
  design: { label: 'Thiết kế', title: 'UI/UX Designer', hex: '#ec4899', description: 'Thiết kế luồng người dùng, wireframe và giao diện.' },
  development: { label: 'Lập trình', title: 'Software Engineer', hex: '#10b981', description: 'Hiện thực tính năng, viết code frontend và backend.' },
  architecture: { label: 'Kiến trúc / Database', title: 'Solution Architect', hex: '#f59e0b', description: 'Thiết kế kiến trúc hệ thống, mô hình dữ liệu và database.' },
  testing: { label: 'Kiểm thử', title: 'QA Engineer', hex: '#ef4444', description: 'Viết test case, kiểm thử tự động và báo cáo lỗi.' },
  documentation: { label: 'Tài liệu', title: 'Technical Writer', hex: '#8b5cf6', description: 'Viết tài liệu kỹ thuật, hướng dẫn sử dụng và release notes.' },
}
export const TEAM_SEAT_ORDER: SeatRole[] = ['analysis', 'design', 'development', 'architecture', 'testing', 'documentation']
