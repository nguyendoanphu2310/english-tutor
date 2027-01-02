# Mô hình trên máy tự tạo buổi phỏng vấn

- **Mã task:** 2027010202
- **Status:** PLANNED
- **Risk:** MEDIUM — thêm một lệnh cho mô hình cục bộ và dữ liệu lưu trong trình duyệt, dễ hoàn tác.
- **Class:** SOFT — nội dung luyện và chỗ lưu.
- **AI-OS:** 1.4.0
- **Cơ sở:** nhánh feature/interview-practice, sau commit của task 2027010201, 2027-01-02.

## 1. Yêu cầu

Người học nhập chủ đề, vị trí hoặc tin tuyển dụng. Mô hình trên máy tạo một buổi phỏng vấn mới theo kiểu 10 cặp câu hỏi của task 2027010201. Buổi đó được lưu để luyện lại. Việc trả lời và nhận xét giữ như task 2027010201.

### Tiêu chí nghiệm thu

- AC1. Nếu nhập chủ đề tiếng Việt, tiếng Anh hoặc tin tuyển dụng (1 đến 4000 ký tự), khi bấm tạo, thì có buổi mới gồm 6 câu chính, mỗi câu có một câu xoáy, bằng tiếng Anh, và vào luyện câu đầu ngay.
- AC2. Nếu đang luyện một câu, khi bấm "Câu tiếp theo", thì sang câu chính kế tiếp, ẩn chữ, bản thu và nhận xét cũ được xóa. Ở câu cuối thì không bấm được.
- AC3. Nếu đã tạo buổi, khi tải lại trang, thì buổi đó vẫn có trong danh sách và luyện được.
- AC4. Nếu xóa một buổi, thì chỉ buổi đó mất, kể cả sau khi tải lại trang. 10 câu có sẵn không xóa được.
- AC5. Nếu tạo lại cùng chủ đề, thì các câu cũ được gửi kèm để tránh, và không câu nào trùng nguyên văn câu đã lưu.
- AC6. Nếu mô hình tắt, trả thiếu câu hoặc câu quá 250 ký tự, thì báo lỗi, không lưu gì, nội dung đã nhập còn nguyên.
- AC7. Nếu hủy khi đang tạo, thì không lưu buổi về muộn.
- AC8. 10 câu có sẵn và ba nguồn bài cũ hoạt động như trước.

## 2. Đã đọc và đối chiếu

- Kiểm tra cấu trúc dự án: đủ.
- public/studio.js, public/index.html (hộp thoại `studio`), server.js (`/api/practice`, `streamChat`), test_interview.cjs, public/interview.json.
- .ai/INVARIANTS.md:8 và .ai/DECISIONS.md:8: chưa khóa mục nào. .ai/LESSONS.md: L-20261219-01 (thử prompt thật), L-20270102-02 (chỉ có câu hỏi, không có câu trả lời).
- Việc đang dở trên cùng tệp: task 2027010201, đã commit trên cùng nhánh.

## 3. Đã biết, suy luận và chưa rõ

- KNOWN — thử 5 buổi ngày 2027-01-02: 10 đến 18 giây mỗi buổi, câu dài nhất 20 từ và 114 ký tự, không chép câu mẫu. Đầu vào tiếng Việt, tiếng Anh và tin tuyển dụng đều dùng được.
- KNOWN — tạo lại cùng chủ đề thì câu mở đầu trùng nguyên văn, vài câu khác gần giống.
- UNKNOWN — gửi kèm câu cũ có đủ để tránh trùng không. Thử khi triển khai.

## 4. Ảnh hưởng

Nguồn "Phỏng vấn" trong hộp thoại Technical English và `streamChat` (nhận thêm dạng kết quả có danh sách). Hội thoại, tra từ và nhận xét dùng chung hàm này nên phải kiểm tra lại. Tài liệu: .ai/SYSTEM_MAP.md.

## 5. Kế hoạch triển khai

1. server.js: lệnh `questions` của /api/practice. Nhận chủ đề và các câu cần tránh, trả tên buổi và 6 cặp câu. Kiểm tra số câu, độ dài và trùng nguyên văn trước khi trả.
2. public/studio.js, public/index.html: ô nhập và nút tạo ở nguồn "Phỏng vấn", danh sách theo nhóm, nút "Câu tiếp theo", nút xóa buổi. Lưu trong localStorage.
3. test_interview.cjs: các ca cho AC1 đến AC8.
4. .ai/SYSTEM_MAP.md.

**Dùng lại:** ô nhập `material`, `run`, `request`, `openLesson`, 10 cặp câu trong public/interview.json làm mẫu cho prompt.

**Phương án đã loại**

- Lưu thành tệp trên máy chủ: dùng được trên nhiều thiết bị, nhưng thêm đường ghi và xóa dữ liệu mà thiết bị cùng mạng gọi được. Xem lại khi cần luyện trên điện thoại.
- Câu xoáy theo câu trả lời thật: khó hơn, để sau khi dùng quen.

**Cách xác minh:** node --test; tạo ít nhất 10 buổi bằng mô hình thật, trong đó có lần tạo lại cùng chủ đề; luyện trọn một buổi trên app.
