# How To Use `docs/`

> Hướng dẫn cho người: file mới đặt đâu, tìm cái cũ ở đâu.
> Quy trình AI: [CLAUDE.md](../CLAUDE.md) → `.ai/CONTEXT.md`. Module đang dùng: core (chưa chọn module nào).

## 1. Ranh giới: `docs/` vs `.ai/`

Mỗi sự thật chỉ nằm ở **một** nơi; nơi khác cần thì link tới, không chép lại.

| Nơi | Dành cho | Chứa gì |
|---|---|---|
| `docs/` | Người | Tài liệu gốc, task spec, devlog |
| `.ai/` | Agent làm việc với code | Những gì **ràng buộc code**: invariant, quyết định đã chốt, quy ước, map. Tên file theo `ai-layout`. |

**Câu hỏi phân loại:** *"Vi phạm điều này thì code sai?"* Có → `.ai/`. Không → `docs/`.

## 2. Cấu trúc

```text
docs/
├── 00_Sources/   ← INPUT: tài liệu gốc, không sửa sau khi commit
├── tasks/        ← Task file của pipeline: <YYYYMMDDnn>-<kebab-name>.md (create-task)
├── devlog/       ← Devlog theo ngày (dev-journal)
└── HOW_TO_USE.md ← (file này)
```

Folder chỉ xuất hiện khi có file đầu tiên. Root repo có `TODO.md`: backlog, mỗi dòng trỏ tới một task file.

## 3. File mới đặt đâu?

| Loại | Đặt ở | Ví dụ |
|---|---|---|
| Ràng buộc code (quyết định, invariant, quy ước) | `.ai/` — không phải `docs/` | `.ai/DECISIONS.md` |
| Tài liệu gốc: plan, spec, roadmap, tài liệu thu thập | `00_Sources/<kebab-case>.md` | `project-plan.md` |
| Việc cần làm qua pipeline | `tasks/` — do `create-task` tạo, kèm dòng trong `TODO.md` | `2026121901-per-session-history.md` |
| Devlog (root cause, quyết định, dead end) | `devlog/YYYY-MM-DD-<slug>.md` — do `dev-journal` | `2026-12-19-tts-latency.md` |

## 4. Quy tắc

- **`00_Sources/` không sửa tại chỗ.** Thay đổi → thêm source mới (`…-v2.md`), lý do ghi trong commit/PR.
- **Task file chỉ do pipeline ghi**; header của task file là nơi duy nhất ghi status.

## 5. Sau khi tạo / sửa file → update gì?

Lịch sử thay đổi = git: `git log --oneline -- docs/`. Không có file log riêng — commit message và PR là bản ghi.

## 6. Common mistakes

- **Chép một quyết định vào cả `docs/` lẫn `.ai/`.** Hai bản sẽ lệch. Giữ ở `.ai/`, `docs/` link tới.
- **Sửa file trong `00_Sources/`.** Đính chính bằng source mới.
