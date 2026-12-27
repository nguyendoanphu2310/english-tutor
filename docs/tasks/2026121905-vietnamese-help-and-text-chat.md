# Bí thì nói tiếng Việt hoặc gõ chat, AI chỉ cách nói bằng ngôn ngữ đang học

- **Mã task:** 2026121905
- **Status:** VERIFIED (PARTIAL: Architect xác nhận đạt, 2026-12-27; không có ghi nhận đo AC6 bằng giọng thật; AC7 chưa so được tổng thời gian)
- **Duyệt:** Architect, 2026-12-19 ("duyệt"), gồm cả việc tải Whisper `small` (D1).
- **Risk:** MEDIUM — `/api/talk` nhận thêm tin nhắn chữ, đổi cách chọn ngôn ngữ nghe và đổi system prompt; revert được.
- **Class:** SOFT
- **AI-OS:** 1.4.0
- **Phụ thuộc:** xây trên nhánh `claude/multi-language-barge-in` (2026121901–04, chưa merge).

## 1. Yêu cầu

Khi đang luyện mà không nghĩ ra cách nói, người học nói tiếng Việt hoặc gõ chữ (tiếng Việt, ngôn ngữ đang học, hoặc trộn). AI hiểu, chỉ cách nói câu đó, và đưa cuộc trò chuyện về lại ngôn ngữ đang học.

- AC1. Nếu đang luyện tiếng Anh, khi nói một câu hoàn toàn tiếng Việt, thì bong bóng của người học hiện chữ tiếng Việt, không phải câu tiếng Anh bịa.
- AC2. Nếu người học nói hoặc gõ tiếng Việt, thì `reply` (phần được đọc) bằng tiếng Anh, và phần ghi chú tiếng Việt có câu tiếng Anh tương ứng với điều người học muốn nói.
- AC3. Nếu lượt là tiếng Việt, thì không có nhận xét ngữ pháp hay phát âm cho nó.
- AC4. Nếu gõ một tin và bấm Enter, thì AI trả lời như một lượt nói (chữ, giọng đọc, ghi chú), kể cả khi chưa bật micro.
- AC5. Nếu gõ tin khi AI đang nghĩ hoặc đang đọc, thì AI ngừng đọc, lượt trước không bị mất khỏi lịch sử, và tin mới được trả lời sau đó.
- AC6. Nếu nói tiếng Anh như bình thường, thì câu vẫn được nghe là tiếng Anh: 5 WAV mẫu ra cùng kết quả như trước, và khi anh đọc 10 câu bằng giọng thật thì không câu nào bị nhận thành tiếng Việt.
- AC7. Nếu nói tiếng Anh, thì thời gian tới lúc AI cất tiếng tăng không quá 1 giây (trung vị 5 lượt).
- AC8. Nếu gửi tin rỗng hoặc không có cả chữ lẫn âm thanh, thì server trả lỗi 400 và không gọi LLM.

## 2. Đã đọc và đã thử

- `server.js` (`/api/talk`, `transcribeAudio`, `buildSystemPrompt`), `speech_worker.py` (`transcribe`), `public/index.html` (`sendTurn`, `endTurn`, `playReply`).
- `.ai/INVARIANTS.md`, `.ai/DECISIONS.md`: rỗng.
- Thử 2026-12-19 bằng giọng đọc tiếng Việt có sẵn trên Windows (Microsoft An), 4 câu tiếng Việt:
  - Hiện tại (`base.en`): bịa ra câu tiếng Anh, ví dụ "Thank you very much for watching and I will see you next time."
  - Model `base` nhận ra tiếng Việt cả 4 câu (≥ 0,99), mất 0,5 s. 5 WAV tiếng Anh giọng bản xứ: tiếng Anh ≥ 0,98, tiếng Việt 0,00.
  - `base` chép tiếng Việt: 1 câu đúng, 1 câu gần đúng, 2 câu sai nhiều ("Anh muốn nói là huồn qua anh bạn học nên không chả lời tin ngắn được").

## 3. Known / Inferred / Unknown

- INFERRED: Whisper `small` ([Systran/faster-whisper-small](https://huggingface.co/Systran/faster-whisper-small), 486 MB) chép tiếng Việt tốt hơn `base`. Kiểm ở bước 1.
- UNKNOWN: tiếng Anh giọng Việt của anh có bị nhận thành tiếng Việt không (AC6). Chưa có giọng thật để thử.
- UNKNOWN: 35B trả lời đúng kiểu ở AC2 hay không; kiểm khi chỉnh prompt.
- Giới hạn: câu nói trộn hai thứ tiếng chỉ được chép theo một thứ tiếng, phần còn lại sẽ sai. Gõ chữ thì không bị.

## 4. Ảnh hưởng

- `/api/talk`: thêm field `text` (thay cho `audio`); sự kiện `heard` thêm `language`.
- System prompt đổi cho mọi ngôn ngữ, nên ảnh hưởng cả chất lượng sửa lỗi hiện có.
- Thêm một bước nhận ngôn ngữ ~0,5 s cho mỗi lượt nói. RAM tăng thêm nếu dùng `small` (máy còn trống ~3,6 GB khi chạy cùng 35B).

## 5. Kế hoạch

1. So `base` và `small` trên các WAV tiếng Việt đã tạo; chọn model theo độ đúng và RAM.
2. `speech_worker.py`: `transcribe` nhận thêm `help_lang`; nhận ngôn ngữ bằng `base`, chỉ chuyển sang tiếng Việt khi xác suất rất cao, còn lại giữ ngôn ngữ đang học. Trả về chữ kèm ngôn ngữ.
3. `server.js`: lượt nhận `text` hoặc `audio`; bỏ qua STT khi là chữ; không chấm phát âm khi là chữ hoặc tiếng Việt.
4. `server.js`: thêm vào prompt: nếu người học dùng tiếng Việt thì `reply` nói lại ý đó bằng ngôn ngữ đang học và mời họ thử nói, `correction` giải thích ngắn bằng tiếng Việt.
5. `public/index.html`: ô nhập và nút Gửi ở cuối trang. Gõ khi AI đang bận thì dừng giọng đọc, để lượt cũ chạy nốt và chỉ hiện chữ, rồi trả lời tin mới.
6. `.gitignore`: thêm `__pycache__/` (sinh ra từ `pronunciation.py`). Cập nhật `.ai/SYSTEM_MAP.md`.

**Reuse:** cùng route, luồng sự kiện và hàng đợi lượt của 2026121903.

**Phương án khác:**
- Nút "Nói tiếng Việt" bấm trước khi nói: không bao giờ nhận nhầm, nhưng phải chạm tay mỗi lần bí. Là phương án dự phòng nếu AC6 không đạt.
- Luôn để Whisper tự chọn trong mọi ngôn ngữ: dễ nhầm sang ngôn ngữ thứ ba.

**Kiểm chứng:** WAV tiếng Việt và tiếng Anh qua `/api/talk` với 35B (AC1–AC3, AC6, AC7); trình duyệt cho ô chat (AC4, AC5); `curl` rỗng (AC8); chạy lại 5 câu tiếng Anh có lỗi để chắc prompt mới vẫn sửa đủ. Giọng thật: anh thử.

## 8. Cần anh quyết định

- D1. Cho phép tải Whisper `small` (486 MB) để nghe tiếng Việt tốt hơn? Không tải thì dùng `base` có sẵn, chép sai nhiều hơn.

## 6. Implementation

Changed:
- `speech_worker.py` — `base` nhận ngôn ngữ mỗi lượt nói; tiếng Việt ≥ 0,9 thì chép bằng `small`.
- `server.js` — lượt gõ chữ (`text`); câu có tiếng Việt thì gắn thêm hướng dẫn "chỉ cách nói"; không chấm phát âm cho lượt gõ hoặc tiếng Việt; cách cắt lịch sử mới.
- `public/index.html` — ô chat; `setAside()` cho lượt cũ chạy nốt mà không đọc.
- `.gitignore` — `__pycache__/`. `.ai/SYSTEM_MAP.md`.

Deviations:
- Hướng dẫn cho tiếng Việt gắn vào sau tin nhắn, không nằm trong system prompt. Bản đầu nằm trong system prompt bị bỏ qua khi học tiếng Pháp, và làm dài prompt của mọi lượt.
- Không thêm `language` vào sự kiện `heard`: giao diện không cần.
- **Sửa thêm một lỗi của lịch sử 5 lượt:** từ lượt thứ 6, mỗi lượt bỏ tin cũ nhất nên LLM phải đọc lại từ đầu (đo: 801–829 token, 7,5–8,7 s mỗi lượt). Giờ để lịch sử dài tới 12 lượt rồi cắt còn 5 một lần: 0,7–1,3 s mỗi lượt, riêng lượt cắt 11,5 s.
- Nói chen vào một lượt gõ thì không ghép: lượt gõ được trả lời nốt, câu nói là lượt mới.

Gate: không có. `node --check server.js` OK. Chạy thử với 35B đang mở trên máy:
- Chọn model, 8 câu giọng máy, 91 từ: `base` sai 19, `small` sai 8 (2,4 s một câu).
- AC1–AC3: câu nói tiếng Việt hiện đúng là tiếng Việt; `reply` tiếng Anh, ghi chú mở đầu "Bạn có thể nói: …"; không có sự kiện `pronunciation`. Đạt cả với câu gõ trộn, câu gõ không dấu, hỏi nghĩa của từ, và khi học tiếng Pháp.
- AC4, AC5: trình duyệt với LLM giả: gõ khi chưa bật micro, khi AI đang nghĩ, đang đọc; nói chen vào lượt gõ và ngược lại. Lượt nào cũng có trả lời, đúng thứ tự.
- AC6: 5 WAV tiếng Anh vẫn ra tiếng Anh. **Giọng thật: chưa thử.**
- AC7: bước nghe 0,7 s → 1,1–1,3 s (khi máy rảnh hơn). Tổng thời gian tới lúc AI cất tiếng không so được với lần trước, vì lúc đo app của anh cũng đang chạy chung LLM.
- AC8: tin rỗng → 400.

RAM: worker dùng 1,6 GB sau khi đã nạp `small` (trước đó 1,2 GB).
