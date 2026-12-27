# Nói chen khi AI đang xử lý / đang nói: dừng, ghép phần nói thêm, trả lời lại

- **Mã task:** 2026121902
- **Status:** VERIFIED (PARTIAL: Architect xác nhận đạt, 2026-12-27; không có ghi nhận kiểm riêng AC1, AC2, AC3, AC6, AC7 bằng micro thật)
- **Duyệt:** Architect, 2026-12-19 ("duyệt 2 task"). D1, D2 lấy theo đề xuất: cho chen cả lúc AI đang đọc, có công tắc; REDEMPTION_MS = 2000.
- **Risk:** MEDIUM — đổi vòng đời một lượt nói ở cả client và server (hủy request, rollback lịch sử chat); đảo ngược được bằng revert, không có dữ liệu lưu trữ.
- **Class:** SOFT
- **AI-OS:** 1.4.0
- **Phụ thuộc:** làm **sau** `2026121901` (cùng sửa `server.js` chỗ `chatHistory` và `public/index.html` chỗ FormData). Kế hoạch dưới đây viết trên cấu trúc mà 2026121901 để lại.

## 1. Yêu cầu

Hiện khi anh ngừng một chút giữa câu, trang đã gửi lượt đi và AI bắt đầu xử lý, rồi micro bị tắt cho tới khi AI đọc xong. Cần: nếu anh nói tiếp trong lúc AI đang xử lý hoặc đang đọc câu trả lời, thì dừng AI, ghép phần anh vừa nói vào phần trước, và AI trả lời lại cho cả câu đầy đủ.

Điều kiện hoàn thành:

- AC1. Nếu anh ngừng nói ngắn hơn `REDEMPTION_MS` (đề xuất 2000 ms, hiện mặc định thư viện 1400 ms), thì lượt chưa được gửi.
- AC2. Nếu anh nói tiếp khi AI đang xử lý (chưa có phản hồi), thì request cũ bị hủy, không hiện bong bóng AI nào cho nó, và request mới gửi audio của cả hai đoạn; `userText` mới chứa nội dung cả hai.
- AC3. Nếu anh nói khi AI đang đọc câu trả lời, thì âm thanh dừng ngay, bong bóng của lượt đó bị gỡ, và câu trả lời mới dựa trên phần đã ghép.
- AC4. Sau AC2 hoặc AC3, lịch sử gửi LLM có đúng một tin `user` cho lượt đã ghép, không còn tin `user`/`assistant` nào của lượt bị hủy.
- AC5. Nếu request bị hủy trước khi xong, thì server không chạy TTS và không ghi file `reply_*.wav` cho request đó.
- AC6. Nếu AI đang đọc qua loa và anh im lặng, thì AI không tự ngắt chính nó (kiểm tra bằng tay, có và không có tai nghe).
- AC7. Nếu anh không nói chen, thì mọi thứ như cũ: một lượt nói, một câu trả lời.

## 2. Đã đọc

- `public/index.html:129-170`: `MicVAD.new` chỉ truyền `baseAssetPath`, `onnxWASMBasePath`, `onSpeechStart`, `onSpeechEnd` — mọi ngưỡng là mặc định thư viện; `:138` `myvad.pause()` ngay khi nói xong, `:163` chỉ `myvad.start()` lại khi `player.onended`. Đây là lý do không nói chen được.
- `node_modules/@ricky0123/vad-web` 0.0.31, `dist/frame-processor.js:11-15`: mặc định `positiveSpeechThreshold 0.3`, `negativeSpeechThreshold 0.25`, `preSpeechPadMs 800`, `redemptionMs 1400`, `minSpeechMs 400`.
- `dist/real-time-vad.js:49-57, 331-334`: có `onSpeechStart` (ngay khi vượt ngưỡng) và `onSpeechRealStart` (sau `minSpeechMs`); `:62-70` `getStream` mặc định bật `echoCancellation`, `noiseSuppression`.
- `public/libs/bundle.min.js` có chuỗi `redemptionMs` — INFERRED cùng bản 0.0.31 (chưa so byte).
- `server.js:64-121`: đẩy tin `user` vào `chatHistory` (`:74`) **trước** khi gọi LLM, đẩy `assistant` (`:91`) trước TTS; không kiểm tra client còn kết nối không.
- `.ai/INVARIANTS.md`, `.ai/DECISIONS.md`: rỗng. Task đang mở trên cùng file: `2026121901` (PLANNED) — xem Phụ thuộc.

## 3. Known / Inferred / Unknown

- INFERRED: llama-server dừng sinh token khi client ngắt kết nối giữa chừng, nên hủy `fetch` tới 9931 sẽ giải phóng GPU sớm. Cần xác nhận khi chạy thử.
- UNKNOWN: `echoCancellation` của trình duyệt có đủ để loa không kích hoạt VAD (AC6). Chỉ biết khi thử trên máy anh.
- UNKNOWN: anh thường ngừng giữa câu bao lâu; 2000 ms là đề xuất, chỉnh sau khi dùng thử.

## 4. Ảnh hưởng

- Contract `POST /api/talk`: thêm field `replace` (tùy chọn): `1` nghĩa là lượt này thay lượt user/assistant cuối cùng.
- `chatHistory`: chỉ ghi khi request hoàn tất; có thể bị bỏ cặp cuối khi `replace=1`.
- VAD chạy suốt thời gian AI xử lý và đọc: tốn thêm một ít CPU trình duyệt; rủi ro tự ngắt do tiếng loa (AC6).
- Mỗi lần ghép, Whisper nghe lại toàn bộ audio (dài hơn một chút).

## 5. Kế hoạch

1. `public/index.html`: đặt `redemptionMs: REDEMPTION_MS` khi tạo `MicVAD` (AC1).
2. `public/index.html`: bỏ `myvad.pause()`; giữ mảng `pendingSegments` (Float32Array) của lượt chưa được trả lời xong, và một `AbortController` cho request đang chạy.
3. `onSpeechRealStart` (dùng bản "real" để ho/tiếng động ngắn không ngắt AI): nếu đang xử lý thì `abort()`; nếu đang đọc thì `player.pause()`, gỡ bong bóng AI và user của lượt đó, đánh dấu `replace`.
4. `onSpeechEnd`: thêm đoạn mới vào `pendingSegments`, nối các đoạn (chèn 300 ms im lặng giữa) thành một WAV, gửi kèm `replace` nếu cần. `pendingSegments` chỉ xóa khi `player.onended` chạy (đọc xong không bị ngắt).
5. `server.js`: `res.on('close')` đặt cờ `aborted`; truyền `AbortSignal` vào `fetch` tới LLM; sau STT, sau LLM kiểm tra cờ và dừng sớm, không TTS (AC5).
6. `server.js`: chỉ đẩy cặp `user`/`assistant` vào `chatHistory` ngay trước `res.json`, khi chưa `aborted`; nếu `replace=1` và tin cuối là `assistant` thì bỏ cặp cuối trước (AC4).

File dự kiến đổi: `public/index.html`, `server.js`, `.ai/SYSTEM_MAP.md` (bước 2, 6, 9).

**Reuse:** dùng lại `float32ToWav`, `transcribeAudio`, `textToSpeech`; chỉ thêm hàm nối Float32Array.

**Phương án đã cân nhắc:**
- A (chọn): ghép **audio** ở client rồi nhận dạng lại cả câu. Câu chữ liền mạch, server không cần nhớ lượt dở.
- B: server giữ transcript của lượt bị hủy, client chỉ gửi đoạn mới, server nối chữ. Nhanh hơn chút nhưng cần mã lượt và trạng thái ở server, dễ lệch khi nhiều request chồng nhau.
- C: chỉ tăng `redemptionMs`, không cho nói chen. Đơn giản nhất nhưng không đáp ứng phần "đang trả lời thì dừng".

**Kiểm chứng** (chưa có test tự động; bằng chứng chạy thật, E1):
- Trình duyệt: nói, ngừng ~1,5 s, nói tiếp → một lượt (AC1). Nói, chờ trạng thái "AI đang suy nghĩ", nói tiếp → một bong bóng user gộp, một câu trả lời (AC2). Nói chen khi AI đang đọc (AC3). Để AI đọc qua loa, im lặng (AC6). Hội thoại thường 5 lượt (AC7).
- Log tạm ở server: số tin và role gửi LLM sau mỗi lần ghép (AC4); dòng "aborted, skip TTS" và không có file wav mới (AC5).
- `curl --max-time 1 -F audio=@mau.wav /api/talk` → server log aborted, không có wav (AC5).

## 6. Implementation

Changed: `server.js` (hủy theo `res close`, AbortSignal cho LLM, chỉ ghi lịch sử khi xong, `replace=1` bỏ cặp cuối); `public/index.html` (VAD chạy liên tục, `redemptionMs` 2000, ghép đoạn, hủy request, gỡ bong bóng, công tắc nói chen).

Gate: không có (`CONTEXT.md` § 3 mục 1). `node --check server.js` OK; script trang parse OK. Chạy thật cổng 3001: hủy ở STT → "Turn cancelled after STT", không tạo wav (AC5); hủy lúc TTS → file bị xóa; `replace=1` → request LLM còn 4 tin, lượt bị thay đã mất (AC4); lượt bị hủy không vào lịch sử. Chưa chạy: AC1, AC2, AC3, AC6, AC7 trong trình duyệt với micro thật.

## 8. Cần anh quyết định

- D1. Cho phép nói chen cả lúc AI **đang đọc** (dễ bị tiếng loa tự kích hoạt nếu không đeo tai nghe), hay chỉ lúc AI đang xử lý? Đề xuất: cả hai, kèm một công tắc trên trang để tắt khi dùng loa.
- D2. `REDEMPTION_MS` = 2000 ms được không?
