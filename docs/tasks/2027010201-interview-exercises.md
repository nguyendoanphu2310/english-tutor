# Bài tập phỏng vấn trong Technical English

- **Mã task:** 2027010201
- **Status:** PLANNED
- **Risk:** MEDIUM — thêm một nguồn bài và một đường đọc dữ liệu giữa máy chủ và trang, dễ hoàn tác. Có câu trả lời cá nhân nên phải giữ ngoài repo public.
- **Class:** SOFT — nội dung và giao diện luyện. Riêng việc không đưa dữ liệu cá nhân lên repo là HARD.
- **AI-OS:** 1.4.0
- **Cơ sở:** main tại 317c0e5, 2027-01-02, cùng các thay đổi chưa commit của task 2026122801 và 2026122802.

## 1. Yêu cầu

Lấy nội dung một buổi phỏng vấn với AI (video người học gửi) lưu thành bài tập để luyện về sau. Không sao chép tính năng của sản phẩm trong video.

### Tiêu chí nghiệm thu

- AC1. Nếu mở lại app, khi chọn nguồn "Phỏng vấn", thì có đủ 10 chủ đề và chọn chủ đề nào cũng có sẵn câu hỏi, bài mẫu và các ý.
- AC2. Nếu đã xác nhận một bài phỏng vấn, khi vào luyện, thì chữ câu hỏi bị ẩn, nghe được câu hỏi và chỉ hiện chữ khi người học bấm.
- AC3. Nếu đang ở bài phỏng vấn, khi bấm câu hỏi xoáy, thì câu xoáy thay câu chính, lại ẩn chữ, và câu trả lời được thu, nhận xét theo câu xoáy. Bấm lần nữa thì về câu chính.
- AC4. Nếu có câu trả lời riêng trong `recordings/`, khi chọn chủ đề, thì bài dùng bản riêng. Nếu không có tệp đó thì dùng bài chung.
- AC5. Khi kiểm tra git, thì câu trả lời và số liệu cá nhân từ video không nằm trong tệp được theo dõi.
- AC6. Nếu một ý còn dấu [?], khi xác nhận bài, thì app yêu cầu kiểm tra trước, như các nguồn khác.
- AC7. Nếu dùng ba nguồn cũ, khi luyện, thì hành vi như trước, chữ câu hỏi vẫn hiện.

## 2. Đã đọc và đối chiếu

- Kiểm tra cấu trúc dự án: đủ.
- public/studio.js (toàn bộ), public/index.html (hộp thoại `studio`), server.js (`/api/practice`, `streamChat`, static), test_studio_record.cjs.
- .ai/INVARIANTS.md:8: chưa khóa mục nào. Dự án không đặt mã ràng buộc. .gitignore:44 bỏ qua `recordings/`.
- Việc đang dở: 2026122801 và 2026122802 đều VERIFIED (PARTIAL), chưa commit, có sửa public/studio.js, public/index.html và server.js. Task này làm tiếp trên bản đó và không sửa phần của chúng.
- Đã tìm "interview" và "phỏng vấn" trong code và docs: chưa có logic nào.

## 3. Đã biết, suy luận và chưa rõ

- KNOWN — bài tự soạn hiện mất khi đóng hộp thoại (`leave` xóa các ô).
- KNOWN — người trả lời trong video xin nhắc lại câu hỏi 4 lần, nên cần luyện nghe khi không có chữ.
- INFERRED — lời chép tự động có chỗ sai tên kỹ thuật. Các ý đó đánh dấu [?].
- UNKNOWN — bài mẫu riêng có đúng với kinh nghiệm thật không. Người học xác nhận.

## 4. Ảnh hưởng

Hộp thoại Technical English và một đường đọc mới. Không đổi hội thoại, Drill, worker, cách chấm. Cần kiểm tra lại ba nguồn cũ và việc đóng hộp thoại. Tài liệu: .ai/SYSTEM_MAP.md.

## 5. Kế hoạch triển khai

1. interview.json: 10 bài chung gồm câu hỏi, câu xoáy, bài mẫu, các ý.
2. recordings/interview.json (git bỏ qua): bản riêng soạn từ video, ghi đè theo chủ đề.
3. server.js: GET /api/interview trả bài chung đã ghép bản riêng.
4. public/index.html, public/studio.js: nguồn "Phỏng vấn", chọn chủ đề, nghe câu hỏi, hiện chữ, câu hỏi xoáy.
5. test_interview.cjs: dữ liệu hợp lệ theo giới hạn ô nhập, ghép bản riêng, luồng trên trang.

**Dùng lại:** ô soạn bài, xác nhận [?], `request('sample')`, `play`, thu âm và nhận xét hiện có.

**Phương án đã loại**

- Tệp markdown để tự đọc: lưu được nhưng không luyện nghe và nói được.
- Chế độ phỏng vấn riêng do LLM tự hỏi xoáy: công sức lớn hơn, lại lệch yêu cầu là lưu nội dung. Xem lại khi bộ bài đã dùng quen.

**Cách xác minh:** node --test cho AC1, AC3, AC4, AC6, AC7; git check-ignore và tìm số liệu riêng trong tệp được theo dõi cho AC5; chạy app thật trên trình duyệt cho AC1 đến AC4.
