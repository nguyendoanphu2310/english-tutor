# Nghe lại câu trả lời của AI và câu mình vừa nói

- **Mã task:** 2026122501
- **Status:** VERIFIED (PARTIAL: chưa thử bằng micro và loa thật)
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

## 6. Triển khai

- `public/index.html`: nút nghe lại, `<audio>` riêng, khóa nút theo trạng thái lượt, dừng nghe lại khi gửi tin hoặc đổi ngôn ngữ.
- `.ai/SYSTEM_MAP.md`: bước 10.
- Gate: dự án không có build hay test (`pnpm test` là placeholder, exit 1), nên không chạy gate nào.

Lệch so với kế hoạch:
- Mọi lần bật/tắt micro (kể cả ba chỗ cũ) đi qua một hàng đợi `setMic`: `start()` và `pause()` của MicVAD chạy chồng nhau sẽ làm micro điếc hoặc để hở stream (`real-time-vad.js`).
- Nút bị khóa cả lúc MicVAD đang khởi động, vì nó tự mở micro trong `MicVAD.new()`.
- Thêm dòng trạng thái "Đang nghe lại, micro tạm tắt".
- Khi dừng, gỡ `src` trước khi thu hồi blob URL (nếu không sẽ có lỗi `ERR_FILE_NOT_FOUND` khi dừng lúc đang tải).

## 7. Review

PASS WITH FINDINGS (tự review). Không có BLOCKER hay MAJOR.
- [MINOR] `public/index.html`: không có test tự động. Hậu quả: hồi quy vòng micro chỉ phát hiện bằng tay. Dự án chưa có khung test.
- [NOTE] `setMic`: một frame đang xử lý lúc tắt micro có thể còn bắn `onSpeechStart`; nút sẽ khóa đến khi đoạn đó kết thúc sau khi micro bật lại. Suy từ code, chưa thấy xảy ra.

## 8. Kiểm chứng

Cách làm: bản `server.js` không sửa chạy thêm ở cổng 3100 (preload đổi cổng, ngoài repo), LLM thật ở `:9931`, trình duyệt tích hợp. Micro giả: `getUserMedia` được thay bằng stream phát WAV do TTS của app tạo ra; VAD, STT, LLM, TTS đều thật. Không dùng stub LLM.

RED [AC1-AC8] n/a — tính năng mới, commit gốc không có nút nghe lại.
PASS [AC1] [E1] file trả lời trên server đã 404 sau hơn 60 giây, bấm nút vẫn phát đủ 11,3 giây.
PASS [AC2] [E1] WAV gửi đi 5,09 giây, bản nghe lại 5,1 giây; lượt ghép gửi 10,0 giây, nghe lại 10 giây.
PASS [AC3] [E1] bong bóng tin nhắn gõ không có nút.
PASS [AC4] [E1] khi nghe lại: VAD dừng, 0 track micro còn sống, phát tiếng vào micro giả không sinh request; dừng hoặc hết bài thì micro bật lại.
PASS [AC5] [E1] bấm lại thì dừng; bấm nút khác thì chuyển, micro vẫn tắt; bấm liên tiếp nhiều lần vẫn đúng trạng thái và chỉ còn 1 track.
PASS [AC6] [E1] nút khóa khi đang nói, đang xử lý, đang phát trả lời; bấm lúc khóa không làm gì.
PASS [AC7] [E1] gửi tin gõ và đổi ngôn ngữ đều dừng nghe lại ngay.
PASS [AC8] [E1] tải lại hoặc đổi ngôn ngữ thì mất bong bóng; không có IndexedDB hay Cache; `uploads/` trống, `public/` không còn WAV.

Hồi quy đã kiểm: nói chen lúc AI đang nghĩ và đang nói (ghép 2 đoạn), tắt công tắc nói chen (micro tắt khi AI nói rồi bật lại), tiếng quá ngắn (misfire) không gửi gì và không kẹt nút.

Chưa kiểm:
- Micro và loa thật: giọng người, tiếng loa lọt lại vào micro lúc vừa hết bài, quyền micro của trình duyệt.
- Safari, Firefox, điện thoại.
- Nhánh tải tiếng AI bị lỗi (không hiện nút): chỉ đọc code.
