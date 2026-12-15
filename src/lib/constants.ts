import type { AgentStatus, ModelTier, RunStatus, SeatRole, TaskPriority, TaskStatus, TeamColor, WorkflowLane } from '@/types'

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

/* ---------------- Quy trình ---------------- */

export const MODEL_TIER: Record<ModelTier, { label: string; model: string; badge: string; hint: string }> = {
  fast: { label: 'Nhanh', model: 'claude-haiku-5-5', badge: 'bg-sky-50 text-sky-700 ring-sky-600/20', hint: 'Việc lặp lại, định dạng, tóm tắt' },
  balanced: { label: 'Cân bằng', model: 'claude-sonnet-5-5', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', hint: 'Phần lớn công việc chuyên môn' },
  deep: { label: 'Chuyên sâu', model: 'claude-opus-5-5', badge: 'bg-violet-50 text-violet-700 ring-violet-600/20', hint: 'Quyết định, kiến trúc, việc khó' },
}

export const RUN_STATUS: Record<RunStatus, { label: string; badge: string }> = {
  running: { label: 'Đang thực hiện', badge: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
  rework: { label: 'Đang làm lại', badge: 'bg-orange-50 text-orange-700 ring-orange-600/20' },
  awaiting_approval: { label: 'Chờ PM duyệt', badge: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20' },
  escalated: { label: 'Cần PM xử lý', badge: 'bg-rose-50 text-rose-700 ring-rose-600/20' },
  completed: { label: 'Hoàn thành', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  cancelled: { label: 'Đã dừng', badge: 'bg-slate-100 text-slate-600 ring-slate-500/20' },
}

export const LANE_LABEL: Record<WorkflowLane, string> = {
  full: 'Tính năng đầy đủ',
  fast: 'Luồng nhanh',
  docs: 'Tài liệu',
  custom: 'Tuỳ chỉnh',
}

/** Nguyên tắc tối ưu thời gian & tài nguyên cho đội AI Agents */
export const OPTIMIZATION_PRINCIPLES = [
  { title: 'Song song hoá', desc: 'Thiết kế ‖ Kiến trúc và Kiểm thử ‖ Tài liệu chạy cùng lúc — rút ngắn đường găng.' },
  { title: 'Chọn model theo độ khó', desc: 'Haiku cho việc lặp lại, Sonnet cho phần lớn công việc, Opus chỉ cho quyết định & kiến trúc.' },
  { title: 'Bàn giao tối giản', desc: 'Mỗi bước chỉ nhận đầu ra (handoff packet) của bước trước, không mang theo cả hội thoại — giảm token.' },
  { title: 'Ngân sách & timeout', desc: 'Mỗi bước có trần token và thời gian; vượt trần thì dừng và báo PM thay vì chạy tiếp.' },
  { title: 'Giới hạn vòng làm lại', desc: 'Từ chối / trả lỗi bị giới hạn số lần; quá ngưỡng thì escalate lên PM để tránh vòng lặp tốn kém.' },
  { title: 'Tự kiểm trước bàn giao', desc: 'Checklist Definition of Done ở mỗi bước giúp phát hiện lỗi sớm, giảm số lần PM phải từ chối.' },
  { title: 'Duyệt theo rủi ro', desc: 'Cổng trung gian tự duyệt cho việc ưu tiên thấp; nghiệm thu cuối luôn cần PM.' },
  { title: 'QA trả việc trực tiếp', desc: 'Kiểm thử trả lỗi thẳng về Lập trình, không cần chờ PM — PM chỉ xem kết quả cuối.' },
]
