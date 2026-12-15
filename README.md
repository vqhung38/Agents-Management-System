# Agents Management System

Ứng dụng web quản lý các **đội nhóm AI Agents**: tổ chức agents theo team, giao việc, theo dõi trạng thái và các workflow phối hợp.

> **Giai đoạn hiện tại:** khung giao diện + cấu trúc quản lý. Dữ liệu là mock, lưu trong `localStorage`; chưa có backend và chưa kết nối runtime để chạy agent thật.

## Chạy dự án

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + build production
```

Stack: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, lucide-react, three.js (React Three Fiber + drei) cho không gian 3D.

## Tính năng hiện có

| Màn hình | Đường dẫn | Chức năng |
|---|---|---|
| Tổng quan | `/` | **Không gian dự án 3D** (PM đứng đầu, 6 vị trí agent bên dưới; xoay/zoom, bấm để xem chi tiết và đổi agent đảm nhận), thống kê, cảnh báo agent lỗi, tổng quan team, trạng thái agent, tiến độ task, hoạt động gần đây |
| Đội nhóm | `/teams` | Danh sách team, tạo team |
| Chi tiết team | `/teams/:id` | Sửa/xoá team, thêm/gỡ thành viên, chọn lead, task và workflow của team |
| Agents | `/agents` | Bảng agents, tìm kiếm, lọc theo trạng thái/team, tạo agent |
| Chi tiết agent | `/agents/:id` | Hồ sơ, đổi trạng thái, cấu hình (model, tools, system prompt), task được giao |
| Công việc | `/tasks` | Kanban 5 cột, kéo thả đổi trạng thái, lọc theo team, tạo/sửa/xoá task; giao việc theo quy trình và chạy từng bước ngay trong chi tiết task |
| Quy trình | `/workflows` | Quy trình chuẩn PM giao việc → agents thực hiện → PM phê duyệt: sơ đồ giai đoạn (song song, cổng PM), chỉ số token/thời gian, **hàng chờ PM phê duyệt** |
| Nhật ký | `/activity` | Lịch sử thay đổi, lọc theo loại |
| Cài đặt | `/settings` | Khung các mục cấu hình, khôi phục dữ liệu mẫu |

📄 Chi tiết quy trình làm việc chuẩn: [`docs/QUY-TRINH-LAM-VIEC.md`](docs/QUY-TRINH-LAM-VIEC.md)

Các phần đánh dấu **"Sắp ra mắt"**: tìm kiếm toàn cục, trình chỉnh sửa quy trình kéo thả, gọi Claude API thật cho từng bước, log thực thi agent, bộ nhớ/knowledge, API keys, tích hợp, phân quyền người dùng.

## Cấu trúc thư mục

```
src/
├── types/            # Domain model: Team, Agent, Task, Workflow, Activity
├── data/
│   ├── mock.ts       # Dữ liệu mẫu
│   └── workflows.ts  # 3 quy trình chuẩn: Chuẩn, Sửa lỗi nhanh, Tài liệu
├── store/
│   ├── reducer.ts    # Toàn bộ nghiệp vụ thay đổi state (CRUD, gán team, ghi log)
│   └── AppStore.tsx  # Context + useReducer + persist localStorage, selectors
├── lib/
│   ├── workflow.ts   # Workflow engine thuần: start/complete/fail/approve/reject/escalate
│   └── ...           # constants (nhãn, màu, model, tools), utils
├── components/
│   ├── ui/           # Button, Card, Badge, Modal, Input, Select, EmptyState...
│   ├── shared/       # StatusBadge, TeamTag, AgentChip, TaskCard
│   ├── forms/        # Modal tạo/sửa Team, Agent, Task
│   ├── office/       # Không gian dự án 3D: OfficeScene (three.js), OfficePanel, ProjectSpace
│   ├── workflow/     # Sơ đồ quy trình, hàng chờ PM, panel chạy quy trình trong task
│   └── layout/       # Sidebar + Topbar
└── pages/            # Mỗi màn hình một file
```

## Mô hình dữ liệu

- **Office** — không gian dự án: `projectName` và `seats` gồm 7 vị trí — `pm` (Product Manager, đứng đầu) và 6 vai trò của đội: Phân tích, Thiết kế, Lập trình, Kiến trúc/Database, Kiểm thử, Tài liệu. Mỗi vị trí gán tối đa 1 agent, mỗi agent chỉ ngồi 1 vị trí.
- **Team** — có màu nhận diện và một *lead agent*.
- **Agent** — thuộc tối đa một team (`teamId`), có model, trạng thái (`active | busy | idle | offline | error`), tools, system prompt.
- **Task** — trạng thái Kanban (`backlog → todo → in_progress → review → done`), độ ưu tiên, team và agent được giao.
- **Workflow** — danh sách giai đoạn: `work` (các bước chạy song song, mỗi bước gắn vị trí/agent, đầu ra bàn giao, checklist, cấp model, trần token & thời gian, `failTo`) hoặc `approval` (cổng PM, `rejectTo`, tự duyệt việc ưu tiên thấp); `maxRework` giới hạn số lần làm lại.
- **TaskRun** — trạng thái chạy quy trình của một task: giai đoạn hiện tại, bước đã xong, số lần làm lại, trạng thái (`running | rework | awaiting_approval | escalated | completed | cancelled`) và lịch sử.
- **Activity** — log tự sinh mỗi khi state thay đổi.

Ràng buộc đã xử lý trong reducer: xoá team thì agent/task/workflow liên quan được gỡ liên kết; xoá agent thì bỏ lead, bỏ người được giao và để trống bước workflow; agent rời team thì mất vai trò lead.

## Hướng phát triển tiếp

1. Backend + database (thay phần load/save trong `AppStore.tsx` bằng API; component không cần đổi).
2. Xác thực và phân quyền người dùng.
3. Runtime chạy agent (Claude API), log thực thi, token usage.
4. Workflow builder kéo thả và engine thực thi.
5. Tìm kiếm toàn cục, thông báo realtime.
