# Luyện nói nhiều ngôn ngữ (chọn ngôn ngữ ở giao diện)

- **Mã task:** 2026121901
- **Status:** VERIFIED (PARTIAL: Architect xác nhận đạt, 2026-12-27; AC9 chưa đạt ở lần đo cuối: Whisper `base` nghe sai câu tiếng Trung mẫu)
- **Duyệt:** Architect, 2026-12-19 ("duyệt 2 task"). D1, D2 chưa được trả lời riêng: lấy theo đề xuất trong § 8. D3 (tải Whisper `base`) chưa được cho phép.
- **Risk:** MEDIUM — thay đổi contract `POST /api/talk` (thêm field) và cả 3 khâu STT → LLM → TTS; đảo ngược được bằng revert, không có dữ liệu lưu trữ.
- **Class:** SOFT
- **AI-OS:** 1.4.0
- **Layout:** mặc định `create-task` § 3.2 (`TODO.md` + `docs/tasks/`), theo `docs/HOW_TO_USE.md` § 2–3.

## 1. Yêu cầu

Người dùng muốn luyện giao tiếp không chỉ tiếng Anh. Hiện cả 3 khâu bị khóa cứng tiếng Anh, nên chỉ
"nói với AI" là không đủ. Cần: một ô chọn ngôn ngữ trên trang; server dùng ngôn ngữ đó để nhận dạng
giọng nói, dặn LLM hội thoại bằng ngôn ngữ đó, và đọc câu trả lời bằng giọng của ngôn ngữ đó.

Điều kiện hoàn thành:

- AC1. Nếu mở trang, thì có ô chọn ngôn ngữ gồm các ngôn ngữ trong bảng cấu hình; mặc định là lựa chọn lần trước (lưu `localStorage`), lần đầu là English.
- ~~AC2. Nếu đang chọn tiếng Nhật, khi gửi một câu nói tiếng Nhật, thì `userText` trả về là chữ Nhật.~~ Bỏ: tiếng Nhật bị loại khỏi bảng (xem § 6). Thay bằng AC9.
- AC9. Nếu đang chọn tiếng Trung, khi gửi một câu nói tiếng Trung, thì `userText` trả về là chữ Hán.
- AC3. Nếu đang chọn ngôn ngữ X, khi gửi một lượt nói, thì `reply` bằng ngôn ngữ X, và `correction` giải thích bằng tiếng Việt kèm câu sửa bằng ngôn ngữ X (chờ D1).
- AC4. Nếu đang chọn ngôn ngữ X, thì file âm thanh trả về được tạo bằng voice và `lang` của X trong bảng cấu hình.
- AC5. Nếu đổi ngôn ngữ, khi gửi lượt kế tiếp, thì request gửi LLM không chứa tin nhắn nào của ngôn ngữ cũ.
- AC6. Nếu đã nói 12 lượt liên tiếp, khi gửi lượt thứ 13, thì tin nhắn đầu tiên gửi LLM vẫn là system prompt.
- AC7. Nếu `language` gửi lên không có trong bảng, thì server trả 400 kèm lỗi tiếng Việt và không gọi Python hay LLM.
- AC8. Nếu chọn English, thì Whisper vẫn dùng `base.en` và voice vẫn là `af_heart` (không đổi hành vi cũ).

## 2. Đã đọc

- Structure gate (`project-structure.md` § 3): đạt, không thiếu path nào.
- Routing `.ai/CONTEXT.md` § 2 khớp: dòng "talk loop" → `.ai/SYSTEM_MAP.md`; dòng "past choice" → `.ai/DECISIONS.md` (rỗng).
- `.ai/INVARIANTS.md`: chưa có invariant nào. `.ai/DECISIONS.md`: chưa có quyết định nào bị khóa. `.ai/BOUNDARIES.md`: chưa có module.
- `.ai/CURRENT.md`: không có task đang làm; ghi sẵn lỗi `slice(-10)` cắt system prompt.
- `server.js:12-23` system prompt cứng "native English tutor"; `:30` `WhisperModel("base.en")`; `:55` `voice="af_heart", lang="en-us"`; `:74` push vào `chatHistory` chung; `:81` `chatHistory.slice(-10)`.
- `public/index.html:87-90` nút Start + status; `:124-172` handler; `:143-144` FormData chỉ có field `audio`; `:126` chữ "Hãy nói tiếng Anh!".
- `kokoro_onnx` (Python310 site-packages): `tokenizer.py` phonemize qua espeak-ng (bundled `espeakng_loader`) cho mọi `lang`.
- `voices-v1.0.bin` có 54 voice, gồm `ef_dora` (es), `ff_siwis` (fr), `jf_alpha` (ja), `zf_xiaobei` (zh), `if_sara` (it), `pf_dora` (pt-br), `hf_alpha` (hi) — đã liệt kê bằng `Kokoro.get_voices()`.
- Tìm việc đang làm trên cùng file: `git log -- server.js public/index.html` chỉ có `8d540c6`; không có `docs/tasks/` hay `TODO.md` trên bất kỳ branch nào.
- Logic trùng: không có code chọn ngôn ngữ nào sẵn để tái dùng.

## 3. Known / Inferred / Unknown

- KNOWN: faster-whisper 1.2.1; `base.en` chỉ tiếng Anh; LLM chạy ở `localhost:9931`.
- INFERRED: model `base` (đa ngôn ngữ) sẽ được faster-whisper tự tải ở lần dùng đầu (~150 MB) — dựa trên cách `base.en` đang được tải.
- INFERRED: Kokoro qua espeak-ng đọc tiếng Nhật/Trung kém hơn tiếng Anh; upstream kokoro dùng `misaki[ja]`/`misaki[zh]` cho 2 ngôn ngữ này ([kokoro](https://github.com/hexgrad/kokoro)), máy chưa cài `misaki`.
- UNKNOWN: người dùng muốn học những ngôn ngữ nào (D2). Chất lượng giọng ja/zh thực tế — chỉ biết khi nghe thử.
- UNKNOWN: một người hay nhiều người dùng (`CONTEXT.md` § 3 mục 4). Plan giữ giả định một người, như code hiện tại.

## 4. Ảnh hưởng

- Contract `POST /api/talk`: thêm field multipart `language` (không bắt buộc, mặc định `en`) — client cũ vẫn chạy.
- `chatHistory` toàn cục: bị xóa khi đổi ngôn ngữ; system prompt tách khỏi mảng lịch sử.
- STT: thêm một model Whisper trên đĩa; độ trễ lượt đầu của ngôn ngữ mới tăng do tải model.
- `.ai/SYSTEM_MAP.md` bước 5, 7, 8 phải cập nhật khi merge.
- Không đụng: VAD, cách lưu/xóa file `uploads/` và `public/reply_*.wav`.

## 5. Kế hoạch

1. `server.js`: thêm bảng `LANGUAGES` (một chỗ duy nhất): `code → { name, whisperModel, whisperLang, voice, kokoroLang }`. Đề xuất ban đầu: `en` (`base.en`, `af_heart`, `en-us`), `ja` (`base`, `jf_alpha`, `ja`), `zh` (`base`, `zf_xiaobei`, `cmn`), `fr` (`base`, `ff_siwis`, `fr-fr`), `es` (`base`, `ef_dora`, `es`). Chốt theo D2.
2. `server.js`: `buildSystemPrompt(lang)` thay chuỗi cứng; gửi LLM `[system, ...history.slice(-10)]` để system prompt không bị cắt (AC6).
3. `server.js`: đọc `req.body.language`, kiểm tra trong bảng (AC7); nếu khác ngôn ngữ trước thì xóa lịch sử (AC5).
4. `server.js`: `transcribeAudio(path, lang)` và `textToSpeech(text, out, lang)` truyền model/language/voice/lang làm `argv`, không nối chuỗi vào script Python.
5. `public/index.html`: thêm `<select id="language">` trên nút Start, lưu `localStorage`, gửi `language` trong FormData; đổi chữ "Hãy nói tiếng Anh!" theo tên ngôn ngữ.
6. `.ai/SYSTEM_MAP.md`: cập nhật bước 5, 7, 8 khi merge.

File dự kiến đổi: `server.js`, `public/index.html`, `.ai/SYSTEM_MAP.md`.

**Reuse:** dùng lại `transcribeAudio`/`textToSpeech` hiện có, chỉ thêm tham số; không viết module mới.

**Phương án đã cân nhắc:**
- A (chọn): ô chọn ở giao diện + bảng cấu hình ở server. Rõ ràng, mỗi khâu biết chắc ngôn ngữ.
- B: Whisper tự nhận diện ngôn ngữ, không cần ô chọn. Bị loại: người mới học phát âm chưa chuẩn nên nhận diện sai, và LLM/TTS vẫn cần biết ngôn ngữ đích.
- C: dùng edge-tts cho ngôn ngữ ngoài tiếng Anh. Bị loại ở bước này: cần mạng, đi ngược mục tiêu chạy local; có thể làm sau nếu giọng ja/zh của Kokoro quá kém.

**Ngoài phạm vi:** giữ một tiến trình Python chạy sẵn để giảm độ trễ (nên là task riêng); ngôn ngữ Kokoro không có voice (Hàn, Đức...).

**Kiểm chứng** (repo chưa có test, `CONTEXT.md` § 3 mục 1, nên mọi bằng chứng là chạy thật, E1):
- Tạo WAV mẫu bằng chính Kokoro cho từng ngôn ngữ, `curl -F audio=@… -F language=<x>` vào `/api/talk` khi LLM 9931 đang chạy; kiểm tra `userText`, `reply`, `correction` (AC2–AC4, AC8).
- Ghi log tạm số tin nhắn và role đầu tiên gửi LLM qua 13 lượt và sau một lần đổi ngôn ngữ (AC5, AC6).
- `curl -F language=xx` → 400 (AC7). Mở trang trong trình duyệt, đổi ngôn ngữ, tải lại (AC1).

## 6. Implementation

Changed:
- `server.js` — bảng `LANGUAGES` (en, zh, fr, es), `buildSystemPrompt(lang)` với phần sửa lỗi bằng tiếng Việt, `GET /api/languages`, kiểm tra `language` (400), xóa lịch sử khi đổi ngôn ngữ, system prompt luôn đứng đầu request LLM, STT/TTS nhận model/language/voice qua `argv`.
- `public/index.html` — ô chọn ngôn ngữ nạp từ `/api/languages`, lưu `localStorage`, gửi `language` trong FormData, xóa khung chat khi đổi, câu trạng thái theo tên ngôn ngữ.

Deviations:
- **Bỏ tiếng Nhật.** Thử `kokoro.tokenizer.phonemize('こんにちは、今日は…', 'ja')` cho ra `(en)dʒˈapəniːz(ja)lˈetə` — espeak-ng đọc kanji thành "Japanese letter", một câu ngắn thành 7,96 s âm thanh vô nghĩa. Muốn có tiếng Nhật cần `misaki[ja]` hoặc TTS khác: việc riêng, cần anh cho phép cài.
- **Thêm `PYTHONIOENCODING=utf-8`** khi gọi Python: `sys.stdout.encoding` khi pipe là `cp1252` trên máy này, sẽ lỗi khi in transcript tiếng Trung.
- **Thêm `GET /api/languages`** để giao diện đọc danh sách từ bảng ở server, không chép bảng hai nơi.

Build/test gate: repo không có gate (`CONTEXT.md` § 3 mục 1). Đã chạy: `node --check server.js` → OK. Chạy thử thật trên cổng 3001 (harness preload, không sửa source), LLM 9931 = Qwen3VL-8B:
- `-F language=xx` → `400 {"error":"Ngôn ngữ này chưa được hỗ trợ."}`, `uploads/` rỗng.
- 13 lượt tiếng Anh: lượt 13 gửi LLM 11 tin, tin đầu là `system` "You are a friendly native English tutor.".
- Câu sai "Yesterday I go … buyed three apple" → `correction` bằng tiếng Việt: "'go' → 'went', 'apple' → 'apples'".
- TTS Kokoro cho en/zh/fr/es tạo được file WAV (1,8–2,9 s).
- Bổ sung sau, khi `base` đã có trên máy: tiếng Pháp và Tây Ban Nha nghe đúng câu mẫu, đổi ngôn ngữ thì LLM chỉ nhận lượt mới (AC5). **Tiếng Trung nghe sai câu mẫu** (`你好，你今天过得怎么样` → `你要你今天過得 聖某一樣`); chưa rõ do giọng Kokoro hay do Whisper `base`, nên AC9 chưa đạt.

## 8. Cần anh quyết định

- D1. Phần sửa lỗi (`correction`) giải thích bằng tiếng Việt cho mọi ngôn ngữ, kể cả tiếng Anh? Đề xuất: có. Hiện tại nó bằng tiếng Anh.
- D2. Danh sách ngôn ngữ ban đầu. Đề xuất: English, 日本語, 中文, Français, Español (đều có voice trong `voices-v1.0.bin`).
- D3. Cho phép tải model Whisper `base` (~150 MB) ở lần chạy đầu không?
