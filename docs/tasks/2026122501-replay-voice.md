# Nghe lại câu trả lời của AI và câu mình vừa nói

- **Mã task:** 2026122501
- **Status:** APPROVED
- **Duyệt:** Architect, 2026-12-25 ("Anh duyệt").
- **Risk:** LOW — chỉ sửa `public/index.html`; không đổi API, không lưu gì xuống đĩa; revert một commit là xong.
- **Class:** SOFT
- **AI-OS:** 1.4.0

## 1. Yêu cầu

Mỗi bong bóng chat có nút nghe lại: câu AI phát lại tiếng AI, câu người học phát lại chính giọng họ vừa nói, để tự so sánh phát âm.

- AC1. Nếu AI đã trả lời, khi bấm nút ở bong bóng AI, thì nghe lại đúng câu đó, kể cả sau hơn 60 giây (lúc server đã xóa file).
- AC2. Nếu vừa nói một lượt, khi bấm nút ở bong bóng của mình, thì nghe lại đúng giọng mình; lượt ghép nhiều đoạn thì nghe đủ các đoạn.
- AC3. Nếu là tin nhắn gõ, thì bong bóng người dùng không có nút.
- AC4. Nếu micro đang bật, khi nghe lại, thì tiếng phát ra không bị thu thành lượt nói mới; phát xong hoặc bấm dừng thì micro bật lại.
- AC5. Nếu đang nghe lại, khi bấm lại nút đó thì dừng; khi bấm nút khác thì chuyển sang câu kia, không phát chồng.
- AC6. Nếu AI đang xử lý hoặc đang nói, hoặc người học đang nói dở, thì nút nghe lại bị khóa, không làm mất lượt đó.
- AC7. Nếu đang nghe lại, khi gửi tin nhắn gõ hoặc đổi ngôn ngữ, thì tiếng nghe lại dừng ngay.
- AC8. Nếu tải lại trang hoặc đổi ngôn ngữ, thì bản ghi mất; không có file giọng nói nào được ghi thêm xuống đĩa.

## 2. Đã đọc

- `public/index.html` (toàn bộ), `server.js` (toàn bộ), `.ai/SYSTEM_MAP.md`, `.ai/CURRENT.md`; cổng cấu trúc đạt.
- `.ai/INVARIANTS.md`, `.ai/DECISIONS.md`, `.ai/BOUNDARIES.md`: rỗng, không có ràng buộc.
- `public/libs/frame-processor.js:82`: tắt micro lúc đang nói dở thì đoạn đang nói bị bỏ. Vì thế có AC6.
- Tìm "replay", "nghe lại", "phát lại" trong code và task: chưa có tính năng này.
- 2026121906 (PLANNED, chưa làm) cũng sẽ sửa bong bóng chat. Việc lưu bản ghi của task đó là để đo model nghe, khác mục đích; hai task không phụ thuộc nhau, nhưng không làm song song.

## 3. Known / Inferred

- KNOWN: trang đã có sẵn WAV đã ghép của lượt nói (`sendSpeech`); server xóa WAV của người học khi xong lượt và WAV của AI sau 60 giây (`TTS_FILE_LIFETIME_MS`).
- INFERRED: bộ nhớ khoảng 2 MB mỗi phút giọng người học (16 kHz, 16 bit).

## 4. Ảnh hưởng

Vòng bật/tắt micro và nói chen (2026121902) là chỗ dễ hỏng nhất. Server và lịch sử chat không đổi.

## 5. Kế hoạch

Chỉ sửa `public/index.html`:

1. Thêm nút "▶ Nghe lại" / "■ Dừng" vào bong bóng, giữ âm thanh (Blob) trong bộ nhớ trang. Giọng người học lấy từ WAV đang gửi đi; tiếng AI tải một bản ngay khi có `audioUrl`. Tải lỗi thì không hiện nút.
2. Dùng một `<audio>` riêng cho nghe lại, để không đụng `onended` của lượt đang chạy.
3. Tắt micro khi bắt đầu nghe lại và bật lại khi dừng; chuyển thẳng từ câu này sang câu khác thì micro vẫn tắt.
4. Theo dõi trạng thái "đang nói dở" bằng `onSpeechStart`, `onSpeechEnd`, `onVADMisfire`; khóa nút theo AC6.
5. Dừng nghe lại khi gửi tin nhắn gõ hoặc đổi ngôn ngữ.
6. Cập nhật `.ai/SYSTEM_MAP.md` bước 10.

**Reuse:** `float32ToWav`, `mergeSegments`, `addMessage`; không viết lại phần ghi âm hay TTS.

**Phương án bỏ:** giữ file trên server lâu hơn. Phải thêm API và lưu giọng nói trên đĩa mà không được lợi gì thêm.

**Kiểm chứng:** chạy app thật trong trình duyệt. AC1, AC3, AC5, AC7: tin nhắn gõ, chờ hơn 60 giây rồi nghe lại. AC2, AC4, AC6: đưa WAV có sẵn vào luồng gửi; phần micro thật cần người dùng nói thử một lượt. AC8: xem `uploads/` và `public/` sau khi chạy.
