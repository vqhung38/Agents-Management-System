import type { AppState, Task, Workflow } from '@/types'
import { approve, completeStep, failStep, startRun, type EngineCtx } from '@/lib/workflow'
import { WORKFLOWS } from './workflows'

const d = (daysAgo: number, hoursAgo = 0) =>
  new Date(Date.now() - daysAgo * 86400_000 - hoursAgo * 3600_000).toISOString()

/** Dữ liệu mẫu — sẽ được thay bằng API thật ở giai đoạn sau */
const baseState: AppState = {
  office: {
    projectName: 'Agent Hub v1.0',
    seats: {
      pm: 'agent_orion',
      analysis: 'agent_lens',
      design: 'agent_muse',
      development: 'agent_codex',
      architecture: 'agent_vault',
      testing: 'agent_probe',
      documentation: 'agent_scribe',
    },
  },
  teams: [
    { id: 'team_product', name: 'Product Squad', description: 'Đội dự án chính: PM dẫn dắt các agent phân tích, thiết kế, lập trình, kiến trúc, kiểm thử và tài liệu.', color: 'violet', leadAgentId: 'agent_orion', createdAt: d(40) },
    { id: 'team_research', name: 'Research Team', description: 'Nghiên cứu thị trường, tổng hợp tài liệu và phân tích đối thủ.', color: 'indigo', leadAgentId: 'agent_atlas', createdAt: d(30) },
    { id: 'team_dev', name: 'Engineering Team', description: 'Viết code, review PR, sửa bug và triển khai.', color: 'emerald', leadAgentId: 'agent_forge', createdAt: d(25) },
    { id: 'team_support', name: 'Customer Support', description: 'Trả lời khách hàng, phân loại ticket và escalate.', color: 'amber', leadAgentId: 'agent_echo', createdAt: d(20) },
    { id: 'team_content', name: 'Content & Marketing', description: 'Sản xuất nội dung, SEO và lên lịch đăng bài.', color: 'rose', leadAgentId: null, createdAt: d(8) },
  ],
  agents: [
    { id: 'agent_orion', name: 'Orion', role: 'Product Manager', model: 'claude-opus-5-5', status: 'active', teamId: 'team_product', description: 'Định hướng sản phẩm, ưu tiên backlog và điều phối đội agents.', systemPrompt: 'Bạn là Product Manager của dự án...', tools: ['slack', 'calendar', 'file_system'], stats: { tasksCompleted: 74, successRate: 95 }, createdAt: d(40) },
    { id: 'agent_lens', name: 'Lens', role: 'Business Analyst', model: 'claude-sonnet-5-5', status: 'active', teamId: 'team_product', description: 'Phân tích yêu cầu, viết user story.', systemPrompt: '', tools: ['web_search', 'file_system'], stats: { tasksCompleted: 58, successRate: 93 }, createdAt: d(39) },
    { id: 'agent_muse', name: 'Muse', role: 'UI/UX Designer', model: 'claude-sonnet-5-5', status: 'busy', teamId: 'team_product', description: 'Thiết kế wireframe và giao diện.', systemPrompt: '', tools: ['browser', 'file_system'], stats: { tasksCompleted: 41, successRate: 92 }, createdAt: d(39) },
    { id: 'agent_codex', name: 'Codex', role: 'Software Engineer', model: 'claude-opus-5-5', status: 'busy', teamId: 'team_product', description: 'Hiện thực tính năng frontend & backend.', systemPrompt: '', tools: ['github', 'code_exec', 'file_system'], stats: { tasksCompleted: 133, successRate: 94 }, createdAt: d(38) },
    { id: 'agent_vault', name: 'Vault', role: 'Solution Architect', model: 'claude-opus-5-5', status: 'idle', teamId: 'team_product', description: 'Kiến trúc hệ thống và thiết kế database.', systemPrompt: '', tools: ['database', 'github'], stats: { tasksCompleted: 37, successRate: 97 }, createdAt: d(38) },
    { id: 'agent_probe', name: 'Probe', role: 'QA Engineer', model: 'claude-sonnet-5-5', status: 'active', teamId: 'team_product', description: 'Kiểm thử tự động và báo cáo lỗi.', systemPrompt: '', tools: ['code_exec', 'browser', 'github'], stats: { tasksCompleted: 96, successRate: 90 }, createdAt: d(37) },
    { id: 'agent_scribe', name: 'Scribe', role: 'Technical Writer', model: 'claude-haiku-5-5', status: 'idle', teamId: 'team_product', description: 'Viết tài liệu kỹ thuật và hướng dẫn.', systemPrompt: '', tools: ['file_system', 'github'], stats: { tasksCompleted: 29, successRate: 96 }, createdAt: d(37) },
    { id: 'agent_atlas', name: 'Atlas', role: 'Research Lead', model: 'claude-opus-5-5', status: 'active', teamId: 'team_research', description: 'Điều phối nghiên cứu và tổng hợp báo cáo.', systemPrompt: 'Bạn là trưởng nhóm nghiên cứu...', tools: ['web_search', 'browser', 'file_system'], stats: { tasksCompleted: 128, successRate: 96 }, createdAt: d(30) },
    { id: 'agent_scout', name: 'Scout', role: 'Web Researcher', model: 'claude-sonnet-5-5', status: 'busy', teamId: 'team_research', description: 'Tìm kiếm và trích xuất thông tin từ web.', systemPrompt: '', tools: ['web_search', 'browser'], stats: { tasksCompleted: 342, successRate: 91 }, createdAt: d(29) },
    { id: 'agent_sage', name: 'Sage', role: 'Data Analyst', model: 'claude-sonnet-5-5', status: 'idle', teamId: 'team_research', description: 'Phân tích dữ liệu và trực quan hoá.', systemPrompt: '', tools: ['code_exec', 'database'], stats: { tasksCompleted: 87, successRate: 94 }, createdAt: d(27) },
    { id: 'agent_forge', name: 'Forge', role: 'Tech Lead', model: 'claude-opus-5-5', status: 'active', teamId: 'team_dev', description: 'Thiết kế kiến trúc và review code.', systemPrompt: '', tools: ['github', 'code_exec', 'file_system'], stats: { tasksCompleted: 210, successRate: 97 }, createdAt: d(25) },
    { id: 'agent_bolt', name: 'Bolt', role: 'Backend Engineer', model: 'claude-sonnet-5-5', status: 'busy', teamId: 'team_dev', description: 'Phát triển API và dịch vụ backend.', systemPrompt: '', tools: ['github', 'code_exec', 'database'], stats: { tasksCompleted: 156, successRate: 89 }, createdAt: d(24) },
    { id: 'agent_pixel', name: 'Pixel', role: 'Frontend Engineer', model: 'claude-sonnet-5-5', status: 'error', teamId: 'team_dev', description: 'Xây dựng giao diện người dùng.', systemPrompt: '', tools: ['github', 'code_exec', 'browser'], stats: { tasksCompleted: 98, successRate: 85 }, createdAt: d(22) },
    { id: 'agent_echo', name: 'Echo', role: 'Support Lead', model: 'claude-sonnet-5-5', status: 'active', teamId: 'team_support', description: 'Xử lý ticket phức tạp và escalate.', systemPrompt: '', tools: ['email', 'slack', 'database'], stats: { tasksCompleted: 512, successRate: 93 }, createdAt: d(20) },
    { id: 'agent_hermes', name: 'Hermes', role: 'Triage Agent', model: 'claude-haiku-5-5', status: 'active', teamId: 'team_support', description: 'Phân loại ticket đến theo mức độ ưu tiên.', systemPrompt: '', tools: ['email', 'slack'], stats: { tasksCompleted: 1840, successRate: 98 }, createdAt: d(19) },
    { id: 'agent_quill', name: 'Quill', role: 'Content Writer', model: 'claude-fable-5-2', status: 'idle', teamId: 'team_content', description: 'Viết blog, bài đăng mạng xã hội.', systemPrompt: '', tools: ['web_search', 'file_system'], stats: { tasksCompleted: 64, successRate: 90 }, createdAt: d(8) },
    { id: 'agent_nova', name: 'Nova', role: 'Generalist', model: 'claude-haiku-5-5', status: 'offline', teamId: null, description: 'Agent dự phòng, chưa được phân công.', systemPrompt: '', tools: [], stats: { tasksCompleted: 0, successRate: 0 }, createdAt: d(2) },
  ],
  tasks: [
    { id: 'task_p1', title: 'Chốt phạm vi MVP', description: '', status: 'in_progress', priority: 'high', teamId: 'team_product', assigneeId: 'agent_orion', createdAt: d(2) },
    { id: 'task_p2', title: 'Viết user story module Team', description: '', status: 'review', priority: 'medium', teamId: 'team_product', assigneeId: 'agent_lens', createdAt: d(3) },
    { id: 'task_p3', title: 'Thiết kế màn hình không gian 3D', description: '', status: 'in_progress', priority: 'high', teamId: 'team_product', assigneeId: 'agent_muse', createdAt: d(1) },
    { id: 'task_p4', title: 'Xây dựng API quản lý agent', description: '', status: 'in_progress', priority: 'urgent', teamId: 'team_product', assigneeId: 'agent_codex', createdAt: d(1) },
    { id: 'task_p5', title: 'Thiết kế schema database', description: '', status: 'todo', priority: 'high', teamId: 'team_product', assigneeId: 'agent_vault', createdAt: d(2) },
    { id: 'task_p6', title: 'Test case cho luồng giao việc', description: '', status: 'todo', priority: 'medium', teamId: 'team_product', assigneeId: 'agent_probe', createdAt: d(1) },
    { id: 'task_p7', title: 'Tài liệu hướng dẫn cài đặt', description: '', status: 'backlog', priority: 'low', teamId: 'team_product', assigneeId: 'agent_scribe', createdAt: d(4) },
    { id: 'task_p8', title: 'Lỗi nhãn 3D bị che khi xoay', description: 'Nhãn PM chồng lên bảng dự án.', status: 'todo', priority: 'medium', teamId: 'team_product', assigneeId: null, createdAt: d(0, 4) },
    { id: 'task_p9', title: 'Trang quản lý Team', description: '', status: 'todo', priority: 'high', teamId: 'team_product', assigneeId: null, createdAt: d(6) },
    { id: 'task_1', title: 'Phân tích 5 đối thủ cạnh tranh', description: '', status: 'in_progress', priority: 'high', teamId: 'team_research', assigneeId: 'agent_scout', createdAt: d(3) },
    { id: 'task_2', title: 'Báo cáo xu hướng AI Q4', description: '', status: 'review', priority: 'medium', teamId: 'team_research', assigneeId: 'agent_atlas', createdAt: d(5) },
    { id: 'task_3', title: 'Dashboard số liệu người dùng', description: '', status: 'todo', priority: 'medium', teamId: 'team_research', assigneeId: 'agent_sage', createdAt: d(1) },
    { id: 'task_4', title: 'API xác thực OAuth', description: '', status: 'in_progress', priority: 'urgent', teamId: 'team_dev', assigneeId: 'agent_bolt', createdAt: d(2) },
    { id: 'task_5', title: 'Sửa lỗi layout trang thanh toán', description: '', status: 'todo', priority: 'high', teamId: 'team_dev', assigneeId: 'agent_pixel', createdAt: d(1) },
    { id: 'task_6', title: 'Review PR #142', description: '', status: 'done', priority: 'low', teamId: 'team_dev', assigneeId: 'agent_forge', createdAt: d(4) },
    { id: 'task_7', title: 'Trả lời ticket hoàn tiền', description: '', status: 'in_progress', priority: 'high', teamId: 'team_support', assigneeId: 'agent_echo', createdAt: d(0, 5) },
    { id: 'task_8', title: 'Viết bài blog ra mắt sản phẩm', description: '', status: 'backlog', priority: 'medium', teamId: 'team_content', assigneeId: 'agent_quill', createdAt: d(1) },
    { id: 'task_9', title: 'Chuẩn hoá quy trình escalate', description: '', status: 'backlog', priority: 'low', teamId: null, assigneeId: null, createdAt: d(6) },
  ],
  workflows: WORKFLOWS,
  activities: [
    { id: 'a1', kind: 'agent', message: 'Pixel gặp lỗi khi chạy tool "browser"', timestamp: d(0, 0.3) },
    { id: 'a2', kind: 'task', message: 'Echo bắt đầu task "Trả lời ticket hoàn tiền"', timestamp: d(0, 1) },
    { id: 'a3', kind: 'workflow', message: 'Workflow "Pipeline review code" chạy thành công', timestamp: d(0, 3) },
    { id: 'a4', kind: 'task', message: 'Forge hoàn thành "Review PR #142"', timestamp: d(0, 6) },
    { id: 'a5', kind: 'agent', message: 'Agent Nova được tạo mới', timestamp: d(2) },
    { id: 'a6', kind: 'team', message: 'Team "Content & Marketing" được tạo', timestamp: d(8) },
  ],
}

/* ---------- Dựng sẵn trạng thái quy trình cho một số task (chạy qua chính workflow engine) ---------- */
type Op = (t: Task, wf: Workflow, ctx: EngineCtx) => Task
const done = (stepId: string, note?: string): Op => (t, wf, c) => completeStep(t, wf, stepId, c, note)
const ok = (note?: string): Op => (t, wf, c) => approve(t, wf, c, note)
const fail = (stepId: string, note?: string): Op => (t, wf, c) => failStep(t, wf, stepId, c, note)

function seedRuns(state: AppState, plan: Record<string, [string, Op[]]>): AppState {
  const ctx: EngineCtx = { office: state.office, agents: state.agents }
  return {
    ...state,
    tasks: state.tasks.map((t) => {
      const p = plan[t.id]
      if (!p) return t
      const wf = state.workflows.find((w) => w.id === p[0])!
      return p[1].reduce((task, op) => op(task, wf, ctx), startRun(t, wf, ctx))
    }),
  }
}

const brief = done('sp_brief')
export const mockState: AppState = seedRuns(baseState, {
  // Chờ PM duyệt yêu cầu (cổng 1)
  task_p2: ['wf_standard', [brief, done('sp_analysis', '6 user stories, 2 câu hỏi mở')]],
  // Stage song song: Thiết kế xong, Kiến trúc còn đang làm
  task_p3: ['wf_standard', [brief, done('sp_analysis'), ok(), done('sp_design', 'Wireframe 3 màn hình')]],
  // Đang lập trình
  task_p4: ['wf_standard', [brief, done('sp_analysis'), ok(), done('sp_design'), done('sp_arch'), ok('Dùng REST, phân trang cursor')]],
  // Chờ PM nghiệm thu (cổng 3)
  task_p9: ['wf_standard', [brief, done('sp_analysis'), ok(), done('sp_design'), done('sp_arch'), ok(), done('sp_dev'), done('sp_qa', '42/42 test pass'), done('sp_docs')]],
  // Luồng nhanh: QA trả lỗi về Lập trình → đang làm lại
  task_p8: ['wf_fast', [done('fp_dev'), fail('fp_qa', 'Vẫn chồng khi xoay > 45°')]],
  // Tài liệu ưu tiên thấp: tự động duyệt → hoàn thành
  task_p7: ['wf_docs', [done('dp_write'), done('dp_review')]],
})
