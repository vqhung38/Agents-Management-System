# Quy trình làm việc chuẩn cho đội AI Agents

> PM giao việc → đội agents thực hiện theo giai đoạn → PM phê duyệt.
> Mục tiêu: **rút ngắn thời gian** (song song hoá, giảm chờ đợi) và **tiết kiệm tài nguyên** (token, lượt gọi model, thời gian của PM).

Quy trình này đã được hiện thực trong app: trang **Quy trình** (`/workflows`), panel **Quy trình** trong chi tiết mỗi công việc, và engine `src/lib/workflow.ts`.

---

## 1. Vai trò

| Vị trí | Trách nhiệm trong quy trình | Model mặc định |
|---|---|---|
| **Product Manager** | Viết brief, giao việc, phê duyệt tại các cổng, xử lý escalation | Opus (chuyên sâu) |
| **Phân tích** | Brief → user story, tiêu chí chấp nhận, rủi ro | Sonnet |
| **Thiết kế** | User flow, wireframe, UI spec | Sonnet |
| **Kiến trúc / Database** | Kiến trúc, schema, API contract | Opus |
| **Lập trình** | Code + unit test theo UI spec & API contract | Sonnet (chuyển lên Opus nếu làm lại nhiều) |
| **Kiểm thử** | Kiểm thử theo tiêu chí chấp nhận, trả lỗi trực tiếp về Lập trình | Sonnet |
| **Tài liệu** | Hướng dẫn sử dụng, tài liệu kỹ thuật, release notes | Haiku (nhanh) |

Agent cụ thể cho mỗi vị trí lấy từ **Không gian dự án** (trang Tổng quan). Đổi agent ở đó thì quy trình tự dùng agent mới.

---

## 2. Quy trình chuẩn (tính năng mới)

```
 ┌──────────────┐   ┌───────────┐   ╔═════════════╗   ┌─────────────────────┐   ╔═════════════╗
 │ 1. Brief     │ → │ 2. Phân   │ → ║ G1 PM duyệt ║ → │ 3. Thiết kế  ‖      │ → ║ G2 PM duyệt ║ ─┐
 │    (PM)      │   │    tích   │   ║   yêu cầu   ║   │    Kiến trúc/DB     │   ║  giải pháp  ║  │
 └──────────────┘   └───────────┘   ╚══════╤══════╝   └─────────────────────┘   ╚══════╤══════╝  │
                          ▲   từ chối      │                    ▲    từ chối           │         │
                          └────────────────┘                    └──────────────────────┘         │
 ┌───────────────────────────────────────────────────────────────────────────────────────────────┘
 │  ┌──────────────┐   ┌─────────────────────┐   ╔═════════════╗
 └→ │ 4. Lập trình │ → │ 5. Kiểm thử  ‖      │ → ║ G3 PM       ║ → ✅ Hoàn thành
    │              │   │    Tài liệu         │   ║  nghiệm thu ║
    └──────────────┘   └─────────────────────┘   ╚══════╤══════╝
          ▲  ▲  QA trả lỗi (không qua PM)  │             │
          │  └─────────────────────────────┘             │
          └──────────────── từ chối ─────────────────────┘
```

`‖` = các bước chạy **song song**, giai đoạn chỉ kết thúc khi tất cả các bước song song đã bàn giao.

| # | Giai đoạn | Ai làm | Đầu ra bàn giao (handoff) | Trần token · thời gian |
|---|---|---|---|---|
| 1 | Tiếp nhận & giao việc | PM | Brief: mục tiêu, phạm vi, tiêu chí chấp nhận, ưu tiên | 20k · 15′ |
| 2 | Phân tích | Phân tích | User stories, acceptance criteria, rủi ro | 60k · 30′ |
| G1 | **PM duyệt yêu cầu** | PM | Duyệt / làm lại → Phân tích · *tự duyệt nếu ưu tiên thấp* | 15k · 15′ |
| 3 | Thiết kế ‖ Kiến trúc | Thiết kế, Kiến trúc | UI spec ‖ kiến trúc, schema, API contract | 80k+80k · 45′ |
| G2 | **PM duyệt giải pháp** | PM | Duyệt / làm lại → Thiết kế giải pháp · *tự duyệt nếu ưu tiên thấp* | 15k · 15′ |
| 4 | Lập trình | Lập trình | Pull request, unit test | 200k · 120′ |
| 5 | Kiểm thử ‖ Tài liệu | Kiểm thử, Tài liệu | Báo cáo test ‖ hướng dẫn, release notes | 100k+40k · 60′ |
| G3 | **PM nghiệm thu** | PM | Duyệt → hoàn thành / làm lại → Lập trình · *luôn cần PM* | 15k · 15′ |

**Tổng:** 625k tokens. Đường găng tối đa là **5h15′**, trong khi chạy tuần tự sẽ mất 6h30′ (nhanh hơn khoảng 19% nhờ song song hoá).

---

## 3. Các luồng rút gọn

Chọn luồng theo **loại việc**, không phải việc nào cũng cần đủ 8 giai đoạn:

| Luồng | Khi nào dùng | Giai đoạn |
|---|---|---|
| **Quy trình chuẩn** | Tính năng mới, thay đổi lớn | 8 giai đoạn, 3 cổng PM |
| **Sửa lỗi nhanh** | Bug, thay đổi nhỏ | Sửa lỗi → Kiểm thử (trả lỗi về Sửa lỗi) → PM duyệt phát hành |
| **Cập nhật tài liệu** | Chỉ tài liệu | Viết → Soát lỗi → PM duyệt |

---

## 4. Luật vận hành

1. **Giao việc:** PM tạo công việc, chọn luồng. Hệ thống tự giao cho agent của vị trí đảm nhận giai đoạn đầu.
2. **Bàn giao:** agent tự kiểm theo checklist *Definition of Done*, rồi bấm **Hoàn thành & bàn giao**, kèm ghi chú ngắn. Bước sau **chỉ nhận đầu ra bàn giao**, không nhận cả lịch sử hội thoại.
3. **Song song:** trong một giai đoạn có nhiều bước, các agent làm cùng lúc. Giai đoạn qua khi tất cả đã bàn giao.
4. **Cổng PM:** PM chọn **Phê duyệt** để qua giai đoạn tiếp theo, hoặc **Yêu cầu làm lại** (kèm góp ý) để quay về giai đoạn đã định.
5. **QA trả lỗi trực tiếp:** Kiểm thử phát hiện lỗi thì trả thẳng về Lập trình, không cần chờ PM.
6. **Giới hạn làm lại:** mọi lần từ chối hoặc trả lỗi đều được đếm. Vượt `maxRework` (chuẩn: 3, luồng nhanh: 2) thì công việc **escalate**: agent dừng lại, và PM chọn **Cho làm lại thêm** (bộ đếm về 0) hoặc **Dừng quy trình**.
7. **Tự duyệt theo rủi ro:** cổng G1, G2 tự duyệt cho công việc ưu tiên **Thấp**. Riêng G3 (nghiệm thu) luôn cần PM.
8. **Trạng thái Kanban tự đồng bộ:** đang làm hoặc làm lại thì ở cột *Đang làm*; chờ PM hoặc escalate thì ở cột *Review*; hoàn thành thì ở cột *Hoàn thành*.

---

## 5. Vì sao quy trình này tối ưu cho AI Agents

| Kỹ thuật | Tiết kiệm |
|---|---|
| **Song song hoá** Thiết kế ‖ Kiến trúc, Kiểm thử ‖ Tài liệu | Thời gian: rút ngắn đường găng khoảng 19% |
| **Chọn model theo độ khó:** Haiku cho việc lặp lại, Sonnet cho phần lớn công việc, Opus cho quyết định và kiến trúc | Chi phí: không dùng model đắt cho việc đơn giản |
| **Bàn giao tối giản** (handoff packet thay vì cả hội thoại) | Token: context mỗi bước nhỏ và tập trung |
| **Trần token & timeout** cho từng bước | Tài nguyên: chặn agent chạy lan man |
| **Giới hạn vòng làm lại + escalate** | Token & thời gian: tránh vòng lặp sửa, test, sửa vô hạn |
| **Checklist Definition of Done** trước bàn giao | Giảm số lần PM phải từ chối |
| **Tự duyệt việc rủi ro thấp** | Thời gian PM: PM chỉ tập trung vào việc quan trọng |
| **QA trả lỗi không qua PM** | Thời gian chờ: PM không thành nút thắt |

---

## 6. Hiện thực trong code

| Thành phần | File |
|---|---|
| Kiểu dữ liệu `Workflow`, `WorkflowStage`, `WorkflowStep`, `TaskRun` | `src/types/index.ts` |
| Engine thuần: `startRun`, `completeStep`, `failStep`, `approve`, `reject`, `extend`, `cancelRun`, `workflowStats` | `src/lib/workflow.ts` |
| Định nghĩa 3 quy trình chuẩn | `src/data/workflows.ts` |
| Action `run/*` trong store | `src/store/reducer.ts` |
| Sơ đồ quy trình, hàng chờ PM, panel chạy quy trình | `src/components/workflow/` |

**Chưa có, dự kiến làm ở giai đoạn sau:** gọi Claude API thật cho từng bước, đo token và thời gian thực tế so với trần, tự chuyển model lên cấp cao hơn khi làm lại nhiều, và trình chỉnh sửa quy trình kéo thả.
