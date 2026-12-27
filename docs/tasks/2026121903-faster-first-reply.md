# Nghe AI trả lời sớm hơn: giữ Whisper/Kokoro chạy sẵn, đọc câu trả lời trước phần sửa lỗi

- **Mã task:** 2026121903
- **Status:** VERIFIED (PARTIAL: Architect xác nhận đạt, 2026-12-27; không có ghi nhận kiểm với loa ngoài, Safari)
- **Duyệt:** Architect, 2026-12-19 ("duyệt").
- **Risk:** MEDIUM — đổi contract `POST /api/talk` từ một JSON sang luồng sự kiện, và thêm một tiến trình Python sống lâu; đảo ngược được bằng revert.
- **Class:** SOFT
- **AI-OS:** 1.4.0
- **Phụ thuộc:** xây trên nhánh `claude/multi-language-barge-in` (2026121901, 2026121902 đang IMPLEMENTED, chưa review, chưa merge).

## 1. Yêu cầu

Giữ model Qwen4-35B-A3B vì sửa lỗi tốt hơn, nhưng giảm thời gian từ lúc nói xong tới lúc nghe AI trả lời.

- AC1. Nếu server đã sẵn sàng, khi nói 5 lượt tiếng Anh liên tiếp, thì trung vị thời gian từ lúc gửi audio tới lúc nhận `audioUrl` không quá 8 giây, và thấp hơn bản trước khi sửa (đo cùng file WAV, cùng cấu hình LLM).
- AC2. Nếu đã qua lượt đầu, khi nói lượt kế tiếp cùng ngôn ngữ, thì Whisper và Kokoro không bị nạp lại (log nạp model chỉ có một dòng cho mỗi model).
- AC3. Nếu AI đang trả lời, khi phần `reply` sinh xong, thì trang hiện và đọc nó ngay, trong lúc phần sửa lỗi còn đang sinh; phần sửa lỗi hiện thêm vào cùng bong bóng sau đó.
- AC4. Nếu anh nói chen ở bất kỳ lúc nào (đang nghĩ, đang đọc mà phần sửa lỗi chưa xong, đang đọc mà đã xong), thì lịch sử gửi LLM ở lượt sau có đúng một tin `user` cho câu đã ghép.
- AC5. Nếu tiến trình Python chết, thì lượt đang chạy báo lỗi, và lượt sau tự khởi động lại và chạy được.
- AC6. Nếu LLM trả JSON hỏng hoặc mã lỗi, thì trang báo lỗi và nghe tiếp được, không bị treo.
- AC7. Nếu tắt server, thì không còn tiến trình Python nào của app.

## 2. Đã đọc

- `server.js`: STT và TTS gọi `execFile('python', ['-c', …])` mỗi lượt; LLM gọi không stream; lịch sử chỉ ghi khi cả lượt xong; `replace=1` bỏ cặp cuối.
- `public/index.html`: `sendTurn`, `interrupt`, `player.onended`.
- `.ai/INVARIANTS.md`, `.ai/DECISIONS.md`: rỗng. `.ai/LESSONS.md`: L-20261219-01.
- Không có tiến trình Python sống lâu nào sẵn trong repo để dùng lại.

## 3. Known / Inferred / Unknown

- KNOWN (đo 2026-12-19): nạp thư viện và model Whisper 3,3 s, nghe 0,7 s; nạp Kokoro 1,2 s, đọc 1,1–2,3 s. 35B: 7,5–11,4 s một câu trả lời đầy đủ ở 21–24 token/s, phần sửa lỗi thường dài hơn `reply`.
- KNOWN: prompt hiện đã yêu cầu `reply` đứng trước `correction`; 4/4 lần đo 35B trả đúng thứ tự đó.
- INFERRED: thời gian tới lúc AI cất tiếng giảm từ ~14–18 s còn ~6–8 s (cộng các số trên, chưa đo).
- UNKNOWN: Kokoro (CPU) chạy cùng lúc với phần MoE của 35B (cũng CPU) làm chậm nhau bao nhiêu.

## 4. Ảnh hưởng

- Contract `/api/talk`: trả NDJSON. Chỉ có `public/index.html` gọi nó.
- Cơ chế nói chen của 2026121902: field `replace` được thay bằng `replaceTurn=<id>`. Lý do: khi phần sửa lỗi còn đang sinh, client không biết chắc server đã lưu lượt hay chưa; server tự so id thì không lệch.
- RAM: Whisper và Kokoro nằm sẵn trong bộ nhớ (mức tăng cần đo).
- `.ai/SYSTEM_MAP.md` bước 5–10, `.ai/CURRENT.md`.

## 5. Kế hoạch

1. `speech_worker.py` (mới): đọc mỗi dòng một JSON từ stdin, trả mỗi dòng một JSON ra stdout, có `id`. Hai lệnh: `transcribe`, `speak`. Giữ model đã nạp trong dict; nạp sẵn `base.en` và Kokoro khi khởi động. Log ra stderr. Thoát khi stdin đóng (AC7).
2. `server.js`: khởi động worker, gửi lệnh theo `id`; worker chết thì reject các lệnh đang chờ và khởi động lại ở lệnh kế tiếp (AC5). `transcribeAudio`/`textToSpeech` giữ nguyên chữ ký; bỏ script Python nhúng.
3. `server.js`: gọi LLM với `stream: true`, kiểm tra `llmRes.ok`. Khi chuỗi `reply` đóng lại thì chạy TTS ngay, không chờ phần còn lại.
4. `server.js`: trả lần lượt `heard`, `reply` (kèm `audioUrl`), `correction`, `done`, hoặc `error`. Ghi lịch sử kèm id lượt trước khi gửi `done`; `replaceTurn` khớp id cặp cuối thì bỏ cặp đó.
5. `public/index.html`: đọc luồng sự kiện; phát âm thanh khi có `reply`, thêm phần sửa lỗi khi tới; `interrupt()` hủy request đang mở kể cả khi đang đọc.
6. Cập nhật `.ai/SYSTEM_MAP.md`, `.ai/CURRENT.md`.

**Reuse:** giữ `LANGUAGES`, `buildSystemPrompt`, `mergeSegments`, `float32ToWav`.

**Phương án khác:**
- Hai lần gọi LLM (trả lời, rồi sửa lỗi): tách bạch hơn, nhưng phải xử lý prompt hai lần, mà prompt trên máy này chỉ ~40 token/s.
- Worker là HTTP server: phải quản lý thêm cổng và vòng đời; stdin/stdout đủ dùng.

**Ngoài phạm vi:** sửa `D:\AI\start-study-english.bat` (ngoài repo).

**Kiểm chứng:** script gửi WAV mẫu vào `/api/talk`, đo mốc thời gian từng sự kiện trước và sau khi sửa (AC1–AC3); hủy request ở từng giai đoạn rồi xem tin gửi LLM (AC4); kill worker (AC5); LLM giả trả lỗi (AC6); tắt server, xem tiến trình (AC7). Nói chen bằng micro thật: anh thử.

## 6. Implementation

Changed:
- `speech_worker.py` (mới) — giữ Whisper và Kokoro trong bộ nhớ; nhận lệnh qua stdin, trả qua stdout.
- `server.js` — gọi worker thay cho Python mỗi lượt; stream LLM; trả sự kiện `heard`, `reply`, `correction`, `done`, `error`; lịch sử lưu theo lượt có id; các lượt xử lý LLM lần lượt.
- `public/index.html` — đọc luồng sự kiện, đọc câu trả lời trước, thêm phần sửa lỗi sau; gộp trạng thái lượt vào `current`.
- `.ai/SYSTEM_MAP.md` — đường đi mới của một lượt.

Deviations:
- `replaceTurns` là danh sách id (không phải một id): một lượt có thể bị chen nhiều lần trước khi trả lời xong.
- Chữ của người dùng và LLM hiện bằng `textContent` thay cho `innerHTML`, vì phần hiện bong bóng phải viết lại.
- Xóa hàm edge-tts đã bị comment trong `server.js`, nằm giữa đoạn được thay.
- Sửa luôn lỗi của 2026121902: bật lại công tắc nói chen khi AI đang đọc thì micro không mở lại.

Gate: không có (`CONTEXT.md` § 3 mục 1). `node --check server.js` OK. Chạy thật ở cổng 3001, 35B với cấu hình hiện tại, 5 WAV do Kokoro đọc:
- Tới lúc có `audioUrl`: trung vị 16,5 s → 6,7 s (6,3–10,1). Cả lượt: 16,5 s → 9,3 s. (AC1)
- Log nạp model: một dòng mỗi model qua 5 lượt. (AC2)
- Trình duyệt với VAD giả lập, LLM thật: `reply` hiện và đọc trước, `correction` vào cùng bong bóng (AC3); chen khi đang nghĩ, khi phần sửa lỗi chưa xong, khi đã xong → log LLM mỗi lần chỉ có một tin `user` đã ghép (AC4).
- Kill worker giữa lượt → `error`, lượt sau chạy được (AC5). LLM giả trả 500, chữ không phải JSON, đứt giữa chừng → báo lỗi, trang nghe tiếp (AC6). Kill server → 0 tiến trình worker (AC7).
- Chưa thử: micro thật, loa ngoài, Safari.
