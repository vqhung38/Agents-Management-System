import type { SeatRole, Workflow, WorkflowStage, WorkflowStep } from '@/types'

/* Helper gọn để khai báo quy trình */
const step = (id: string, role: SeatRole, name: string, o: Partial<WorkflowStep> = {}): WorkflowStep => ({
  id, name, role, agentId: null, description: '', outputs: [], checklist: [], modelTier: 'balanced', tokenBudget: 50, timeoutMin: 30, ...o,
})
const gate = (id: string, name: string, rejectTo: string, autoApprove: WorkflowStage['autoApprove'], checklist: string[]): WorkflowStage => ({
  id, name, kind: 'approval', rejectTo, autoApprove,
  steps: [step(`${id}_pm`, 'pm', name, { modelTier: 'deep', tokenBudget: 15, timeoutMin: 15, checklist, outputs: ['Quyết định: duyệt / yêu cầu làm lại + góp ý'] })],
})

/**
 * QUY TRÌNH CHUẨN — PM giao việc, đội agents thực hiện, PM phê duyệt tại 3 cổng.
 *
 *  Brief(PM) → Phân tích → [G1 PM duyệt yêu cầu] → Thiết kế ‖ Kiến trúc → [G2 PM duyệt giải pháp]
 *            → Lập trình → Kiểm thử ‖ Tài liệu → [G3 PM nghiệm thu] → Hoàn thành
 */
export const STANDARD_WORKFLOW: Workflow = {
  id: 'wf_standard',
  name: 'Quy trình chuẩn',
  description: 'Áp dụng cho tính năng mới: PM giao việc, đội agents thực hiện theo giai đoạn, PM phê duyệt tại 3 cổng.',
  teamId: 'team_product',
  trigger: 'manual',
  enabled: true,
  lane: 'full',
  maxRework: 3,
  stages: [
    { id: 'st_brief', name: 'Tiếp nhận & giao việc', kind: 'work', steps: [
      step('sp_brief', 'pm', 'Viết brief & giao việc', {
        description: 'PM làm rõ mục tiêu, phạm vi, tiêu chí chấp nhận, độ ưu tiên và ngân sách.',
        outputs: ['Brief: mục tiêu & phạm vi', 'Tiêu chí chấp nhận', 'Độ ưu tiên & deadline'],
        checklist: ['Mục tiêu đo lường được', 'Ghi rõ ngoài phạm vi', 'Đã chọn quy trình phù hợp'],
        modelTier: 'deep', tokenBudget: 20, timeoutMin: 15,
      }),
    ] },
    { id: 'st_analysis', name: 'Phân tích', kind: 'work', steps: [
      step('sp_analysis', 'analysis', 'Phân tích yêu cầu', {
        description: 'Chuyển brief thành user story, tiêu chí chấp nhận chi tiết và rủi ro.',
        outputs: ['User stories', 'Acceptance criteria (Given/When/Then)', 'Rủi ro & giả định'],
        checklist: ['Mỗi story có tiêu chí chấp nhận', 'Đã liệt kê câu hỏi mở', 'Không vượt phạm vi brief'],
        tokenBudget: 60, timeoutMin: 30,
      }),
    ] },
    gate('st_g1', 'PM duyệt yêu cầu', 'st_analysis', 'low_priority', ['Đúng mục tiêu brief', 'Phạm vi hợp lý', 'Tiêu chí kiểm chứng được']),
    { id: 'st_solution', name: 'Thiết kế giải pháp', kind: 'work', steps: [
      step('sp_design', 'design', 'Thiết kế UI/UX', {
        description: 'Luồng người dùng, wireframe và đặc tả giao diện.',
        outputs: ['User flow', 'Wireframe / UI spec', 'Trạng thái rỗng & lỗi'],
        checklist: ['Bao phủ mọi story', 'Có trạng thái loading/empty/error', 'Nhất quán design system'],
        tokenBudget: 80, timeoutMin: 45,
      }),
      step('sp_arch', 'architecture', 'Kiến trúc & Database', {
        description: 'Thiết kế kiến trúc, mô hình dữ liệu, API contract.',
        outputs: ['Sơ đồ kiến trúc', 'Schema / migration', 'API contract'],
        checklist: ['Có chiến lược migrate', 'Xét hiệu năng & bảo mật', 'API khớp với UI spec'],
        modelTier: 'deep', tokenBudget: 80, timeoutMin: 45,
      }),
    ] },
    gate('st_g2', 'PM duyệt giải pháp', 'st_solution', 'low_priority', ['Thiết kế & kiến trúc khớp nhau', 'Khả thi trong ngân sách', 'Không phát sinh phạm vi']),
    { id: 'st_build', name: 'Lập trình', kind: 'work', steps: [
      step('sp_dev', 'development', 'Hiện thực tính năng', {
        description: 'Viết code theo UI spec và API contract, kèm unit test.',
        outputs: ['Pull request', 'Unit test', 'Ghi chú thay đổi'],
        checklist: ['Build & lint sạch', 'Unit test pass', 'Không có TODO bỏ ngỏ'],
        tokenBudget: 200, timeoutMin: 120,
      }),
    ] },
    { id: 'st_verify', name: 'Kiểm thử & Tài liệu', kind: 'work', steps: [
      step('sp_qa', 'testing', 'Kiểm thử', {
        description: 'Kiểm thử theo tiêu chí chấp nhận; lỗi thì trả thẳng về Lập trình.',
        outputs: ['Báo cáo kiểm thử', 'Danh sách lỗi (nếu có)'],
        checklist: ['Đủ mọi tiêu chí chấp nhận', 'Có test hồi quy', 'Lỗi có bước tái hiện'],
        tokenBudget: 100, timeoutMin: 60, failTo: 'st_build',
      }),
      step('sp_docs', 'documentation', 'Viết tài liệu', {
        description: 'Tài liệu sử dụng, tài liệu kỹ thuật và release notes.',
        outputs: ['Hướng dẫn sử dụng', 'Release notes'],
        checklist: ['Khớp hành vi thực tế', 'Có ví dụ', 'Cập nhật changelog'],
        modelTier: 'fast', tokenBudget: 40, timeoutMin: 30,
      }),
    ] },
    gate('st_g3', 'PM nghiệm thu', 'st_build', 'never', ['Đạt mọi tiêu chí chấp nhận', 'QA pass', 'Tài liệu đầy đủ']),
  ],
}

export const FAST_WORKFLOW: Workflow = {
  id: 'wf_fast',
  name: 'Sửa lỗi nhanh',
  description: 'Cho bug và thay đổi nhỏ: bỏ qua phân tích & thiết kế, chỉ một cổng PM ở cuối.',
  teamId: 'team_product',
  trigger: 'event',
  enabled: true,
  lane: 'fast',
  maxRework: 2,
  stages: [
    { id: 'fs_fix', name: 'Sửa lỗi', kind: 'work', steps: [
      step('fp_dev', 'development', 'Tái hiện & sửa lỗi', {
        outputs: ['Nguyên nhân gốc', 'Bản sửa + test hồi quy'], checklist: ['Tái hiện được lỗi', 'Có test chống tái phát'],
        tokenBudget: 80, timeoutMin: 45,
      }),
    ] },
    { id: 'fs_test', name: 'Kiểm thử', kind: 'work', steps: [
      step('fp_qa', 'testing', 'Xác nhận bản sửa', {
        outputs: ['Kết quả xác nhận'], checklist: ['Lỗi không còn', 'Không hồi quy'],
        modelTier: 'fast', tokenBudget: 30, timeoutMin: 20, failTo: 'fs_fix',
      }),
    ] },
    gate('fs_g', 'PM duyệt phát hành', 'fs_fix', 'low_priority', ['Đúng lỗi được báo', 'QA xác nhận']),
  ],
}

export const DOCS_WORKFLOW: Workflow = {
  id: 'wf_docs',
  name: 'Cập nhật tài liệu',
  description: 'Tài liệu thuần: viết → QA đọc soát → PM duyệt (tự duyệt nếu ưu tiên thấp).',
  teamId: 'team_product',
  trigger: 'manual',
  enabled: true,
  lane: 'docs',
  maxRework: 2,
  stages: [
    { id: 'ds_write', name: 'Viết', kind: 'work', steps: [
      step('dp_write', 'documentation', 'Soạn tài liệu', { outputs: ['Bản nháp tài liệu'], checklist: ['Đúng đối tượng đọc', 'Có ví dụ'], modelTier: 'fast', tokenBudget: 40, timeoutMin: 30 }),
    ] },
    { id: 'ds_review', name: 'Soát lỗi', kind: 'work', steps: [
      step('dp_review', 'testing', 'Đọc soát & kiểm chứng', { outputs: ['Góp ý'], checklist: ['Các bước làm theo được'], modelTier: 'fast', tokenBudget: 20, timeoutMin: 15, failTo: 'ds_write' }),
    ] },
    gate('ds_g', 'PM duyệt', 'ds_write', 'low_priority', ['Chính xác', 'Dễ hiểu']),
  ],
}

/** Các workflow vận hành cũ của các team khác (dạng đơn giản, chỉ định agent cụ thể) */
const simple = (id: string, name: string, description: string, teamId: string, trigger: Workflow['trigger'], enabled: boolean, steps: [string, string][]): Workflow => ({
  id, name, description, teamId, trigger, enabled, lane: 'custom', maxRework: 2,
  stages: steps.map(([agentId, action], i) => ({
    id: `${id}_s${i}`, name: action, kind: 'work',
    steps: [{ id: `${id}_p${i}`, name: action, role: null, agentId, description: '', outputs: [], checklist: [], modelTier: 'balanced', tokenBudget: 40, timeoutMin: 20 }],
  })),
})

export const WORKFLOWS: Workflow[] = [
  STANDARD_WORKFLOW,
  FAST_WORKFLOW,
  DOCS_WORKFLOW,
  simple('wf_1', 'Báo cáo nghiên cứu hàng tuần', 'Thu thập → phân tích → tổng hợp báo cáo.', 'team_research', 'schedule', true, [['agent_scout', 'Thu thập tin tức'], ['agent_sage', 'Phân tích dữ liệu'], ['agent_atlas', 'Viết báo cáo']]),
  simple('wf_2', 'Pipeline review code', 'Tự động review khi có PR mới.', 'team_dev', 'webhook', true, [['agent_bolt', 'Chạy test'], ['agent_forge', 'Review & approve']]),
  simple('wf_3', 'Xử lý ticket mới', 'Phân loại và chuyển ticket đến đúng agent.', 'team_support', 'event', false, [['agent_hermes', 'Phân loại'], ['agent_echo', 'Phản hồi khách hàng']]),
]
