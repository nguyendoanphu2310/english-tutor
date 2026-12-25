# Luyện phát âm một từ hoặc cụm từ đến khi đúng

- **Mã task:** 2026122502
- **Status:** BLOCKED (bước 1 chưa đạt AC11, xem § 6 và § 8)
- **Duyệt:** Architect, 2026-12-25 ("Duyệt, làm bước 1"): kế hoạch được duyệt; lượt này chỉ làm bước 1.
- **Risk:** MEDIUM — thêm API mới, thêm một chế độ dùng chung micro với hội thoại; revert được.
- **Class:** SOFT
- **AI-OS:** 1.4.0

## 1. Yêu cầu

Người học đang sai một từ thì không được để sai tiếp: tách từ hoặc cụm từ đó ra, nghe mẫu, đọc lại, được chỉ rõ sai âm nào, lặp đến khi đúng rồi quay lại hội thoại. Có công tắc bật/tắt. Chỉ tiếng Anh.

- AC1. Nếu công tắc "Luyện từ sai" đang bật, khi một lượt nói có từ bị báo sai và AI đã nói xong, thì khung luyện tự mở với từ sai đầu tiên.
- AC2. Nếu công tắc đang tắt, khi có từ bị báo sai, thì hội thoại chạy như hiện nay; cạnh từ đó có nút "Luyện" để tự mở. Trạng thái công tắc còn nguyên sau khi tải lại trang.
- AC3. Nếu gõ một từ hoặc cụm từ tiếng Anh (tối đa 6 từ) vào ô luyện, thì khung luyện mở với đúng nội dung đó.
- AC4. Nếu khung luyện đang mở, thì nghe được giọng mẫu, nghe lại được giọng mình, và tiếng mẫu không bị thu thành lần đọc.
- AC5. Nếu đọc sai, thì khung chỉ ra từ nào, âm nào cần và âm nghe được, rồi chờ đọc lại.
- AC6. Nếu đọc đúng 2 lần liền, thì báo đạt, đóng khung và quay lại hội thoại.
- AC7. Nếu bấm "Bỏ qua" hoặc tắt chế độ luyện, thì quay lại hội thoại ngay, dù chưa đạt.
- AC8. Nếu đang luyện, thì lần đọc không gửi tới LLM và không vào lịch sử hội thoại.
- AC9. Nếu đọc từ ngắn như "ship" hay "fan", thì vẫn được chấm, không bị bỏ qua vì quá ngắn.
- AC10. Nếu chọn ngôn ngữ khác tiếng Anh, hoặc thiếu model âm vị, thì không vào được khung luyện, hội thoại vẫn chạy.
- AC11. Nếu chạy bộ mẫu giọng máy ở bước 1 (từ đơn và cụm từ), thì đọc đúng bị báo sai không quá 5%, đọc sai có chủ ý được bắt đúng âm ít nhất 80%.
- AC12. Nếu người học đọc 10 từ hay sai bằng giọng thật, thì họ thấy đa số lời chấm là đúng (người học đánh giá).

## 2. Đã đọc và đã đo

Đọc: `server.js`, `speech_worker.py`, `pronunciation.py`, `public/index.html`, `public/libs/frame-processor.js`, `.ai/` (SYSTEM_MAP, CURRENT, INVARIANTS, DECISIONS, BOUNDARIES), task 2026121904, 2026122501, 2026121906. Cổng cấu trúc đạt. INVARIANTS, DECISIONS, BOUNDARIES đều rỗng. Chưa có chế độ luyện từ trong code.

Đo bộ chấm hiện tại trên từ đơn, 2 giọng Kokoro:

| | Kết quả |
|---|---|
| Đọc đúng, 32 lần | 5 báo nhầm (16%): `ship`, `fish` ×2, `think`, `girl` |
| Đọc sai, 24 lần | 18 bị báo, nhưng 4 trong đó nêu sai lý do (`sheep`, `fis`) |
| Lọt hẳn | `lice` cho `rice`, `leave` cho `live`, `word` cho `world` |
| Thời gian chấm | khoảng 0,2 giây |

## 3. Known / Inferred / Unknown

- KNOWN: trong câu đầy đủ, báo nhầm chỉ 2/400 từ (2026121904). Từ đơn tệ hơn hẳn, nên **không dùng nguyên bộ chấm hiện tại** cho khung luyện: người học sẽ bị bắt đọc lại từ đã đúng.
- KNOWN: `is_mistake` cố ý bỏ qua nguyên âm, `r`, và `t d n l` cuối từ; vì thế `rice`, `live`, `world` lọt.
- KNOWN: micro bỏ đoạn nói dưới 400 ms (`frame-processor.js:15`); MicVAD có `setOptions` để đổi lúc chạy.
- INFERRED: khi biết trước từ cần đọc, so điểm của model giữa âm đúng và các âm hay nhầm sẽ chắc hơn là đọc âm nghe được rồi so chuỗi. Chưa thử.
- UNKNOWN: độ chính xác với cụm từ và với giọng người Việt thật (AC11, AC12).

## 4. Ảnh hưởng

Dễ hỏng nhất: vòng bật/tắt micro, nói chen và nghe lại. `/api/talk` và cách chấm trong hội thoại giữ nguyên. Worker Python xử lý từng việc một, nên lần chấm có thể chờ việc đang chạy.
2026121906 (PLANNED) cũng sửa `server.js`, `speech_worker.py`, `index.html`: không làm song song.

## 5. Kế hoạch

1. **Thử bộ chấm trước:** `pronunciation.py` thêm cách chấm cho nội dung biết trước: với từng âm, so điểm model của âm đúng với các âm hay nhầm (θ/t/s, ð/d/z, v/b, ʃ/s, r/l, ɪ/iː, thiếu âm cuối…). Đo theo AC11 trên từ đơn và cụm từ. Không đạt thì dừng, báo kết quả, chưa làm giao diện.
2. `speech_worker.py`: lệnh `drill` trả về từng từ, từng âm đúng hay sai.
3. `server.js`: `POST /api/drill/sample` (giọng mẫu) và `POST /api/drill/check` (âm thanh và nội dung cần đọc). Kiểm độ dài, chỉ nhận `en`; xóa file ghi âm sau khi chấm.
4. `public/index.html`: công tắc, nút "Luyện" cạnh từ sai, ô nhập từ/cụm từ, khung luyện. Khi khung mở, đoạn thu đi tới `/api/drill/check` thay vì `/api/talk`, và micro nhận đoạn ngắn hơn, chờ im lặng ngắn hơn; đóng khung thì trả lại như cũ.
5. Cập nhật `.ai/SYSTEM_MAP.md`.

**Reuse:** `createReplyAudio`, `callSpeechWorker`, `to_sounds`, phần nạp model của `PronunciationChecker`, `setMic`, `float32ToWav`, nghe lại. Viết mới phần chấm từng âm vì cách hiện có không đạt trên từ đơn.

**Phương án khác:**
- Dùng nguyên bộ chấm hiện tại: nhanh hơn, nhưng 16% từ đúng bị báo sai.
- Để AI nhắc đọc lại trong hội thoại: ít việc hơn, nhưng LLM chỉ thấy chữ, không nghe được đúng sai.

**Ngoài phạm vi:** danh sách từ hay sai để ôn lại ngày sau.

**Kiểm chứng:** bước 1 chạy script đo (AC11). AC1–AC10 chạy app thật với micro giả phát WAV, như 2026122501, kèm kiểm lại nói chen và nghe lại. AC12 cần người học đọc.

## 6. Triển khai (chỉ bước 1)

- `pronunciation.py`: `PronunciationChecker.drill(path, text)`, so điểm âm đúng với các âm hay nhầm; có bước nhận ra khi người đọc nói nội dung khác. Chưa nơi nào gọi. `check()` dùng trong hội thoại cho kết quả như cũ (31/31 bản ghi).
- `measure_drill.py` (mới): tạo mẫu giọng máy và đo AC11.

Lệch so với kế hoạch:
- Từ trong cụm được chấm hai lần, cả cụm và cắt riêng, vì trong cụm model tự ghi theo ngữ cảnh (/paɪv/ thành /faɪv/).
- Thêm mẫu đảo âm, mất âm và ngắt giữa từ, theo một ca đọc "practice" thật.
- Bỏ khỏi mẫu những thay đổi không phải lỗi: p→b cuối từ, r→l sau nguyên âm, ɪ→iː trước r, t/d mất trước phụ âm.

Kết quả bộ `final` (từ và giọng không dùng để chỉnh), `python measure_drill.py <thư mục> final`:

| | Báo nhầm khi đọc đúng | Bắt đúng âm sai |
|---|---|---|
| Mức AC11 | ≤ 5% | ≥ 80% |
| Cách cũ, từ đơn | 59/140 (42%) | 214/359 (60%) |
| Cách mới, từ đơn | 50/140 (36%) | 281/359 (78%) |
| Cách cũ, cụm từ | 14/80 (18%) | 71/216 (33%) |
| Cách mới, cụm từ | 11/80 (14%) | 178/216 (82%) |

**AC11 không đạt.** Trên hai bộ dùng để chỉnh, báo nhầm chỉ 3–4%; con số đó không giữ được với từ và giọng mới. Mẫu "practice" đảo âm: bị báo 4/4; "practice" đúng nhưng ngắt giữa từ: bị báo nhầm 3/4. Đọc nội dung khác mà lọt: 5/220.

Nguyên nhân: với một từ ngắn đứng riêng, model ghi âm bậy ("cash" thành `kɑsong`) dù bản ghi là đọc đúng. Chưa biết bao nhiêu phần là do chính giọng máy đọc từ đơn không rõ: chưa có ai nghe lại các mẫu.

Đã thử, chưa đưa vào code: ghép một câu tiếng Anh cố định trước từ. Đo trên từ đơn của bộ `test` và `final`: báo nhầm 20,5% còn 15,7%, bắt lỗi 82,9% lên 89,0%.

Gate: dự án không có build hay test (`pnpm test` là placeholder), nên không chạy gate nào.

## 8. Cần Architect quyết định

- D1. Đo lại bằng giọng người thật (người học đọc khoảng 20 từ, mỗi từ đúng và sai) trước khi quyết định đi tiếp, hay đổi cách làm.
- D1 đã duyệt (Architect, 2026-12-25: "Làm trang ghi âm"). Công cụ đo: `record_voice.py`, `record_voice.html`; bản ghi nằm trong `recordings/drill/`, đã git-ignore. Đã thử bằng micro giả, chưa thử bằng micro thật. Chờ người học ghi 40 lượt.

### Đo trên giọng thật của người học (2026-12-25, 20 nội dung, mỗi nội dung đọc đúng và đọc sai, ngưỡng giữ nguyên)

| | Bị báo khi cố đọc đúng | Bắt đúng âm khi cố đọc sai |
|---|---|---|
| Cách cũ | 11/20 | 13/20 |
| Cách mới | 10/20 | 15/20 |
| Cách mới, ghép câu tiếng Anh phía trước | 7/20 | 17/20 |

- 7 lượt bị báo ở dòng cuối: `think`, `three`, `think about it` (θ→t); `fish`, `ship` (ʃ→s); `fan` (æ→ɛ); `wash the dishes` (ð→d ở "the").
- `fish`, `ship`: đo phổ không dùng model cho thấy năng lượng 2–4 kHz so với trên 4,5 kHz là 0,02 và 0,07, giống /s/ của chính người học (0,05–0,07). `I like fish` là 0,18 và không bị báo. Nên hai lượt này nhiều khả năng là lỗi thật, không phải báo nhầm.
- 5 lượt còn lại chưa biết là máy sai hay người học đọc sai; cần người nghe. Vì vậy tỉ lệ báo nhầm thật nằm trong khoảng 0–5 trên 20 lượt, nếu hai lượt trên là lỗi thật.
- Mẫu nhỏ, một người đọc. Bản ghi không bị vỡ tiếng.
- Kiểm âm "th" bằng dạng sóng, không dùng model: ở `think`, `three`, `think about it` đọc đúng, người học gần như im lặng rồi bật mạnh (nhảy 30–40 dB trong 10 ms, tiếng xì dài 20–40 ms), giống lúc cố đọc thành /t/. Giọng mẫu đọc rõ /θ/ có tiếng xì dài 110–140 ms. Giới hạn: bộ khử ồn của trình duyệt có thể đã cắt bớt một tiếng xì yếu.
- Vậy 5 trong 7 lượt bị báo có bằng chứng độc lập là đọc sai thật; `fan` và "the" còn chưa rõ. Báo nhầm thật nhiều khả năng không quá 2 lượt.
- Đề xuất sửa AC11 và AC12 (cần Architect duyệt): thay "người học đánh giá" và giọng máy bằng bản ghi người bản xứ (đọc đúng, phải cho qua). Lý do: L-20261225-01.

### Đo trên người bản xứ (2026-12-25)

50 bản ghi từ đơn, 17 từ, 9 người tự khai tiếng Anh là tiếng mẹ đẻ, từ Lingua Libre trên Wikimedia Commons. Lưu trong `recordings/native/`, không vào git. Architect duyệt tải 149 bản; chỉ dùng 50 vì các bản còn lại không rõ người đọc có phải bản xứ, đã dừng tải ở 54.

| | Người bản xứ bị báo sai | Người học cố đọc sai, bắt đúng âm |
|---|---|---|
| Cách cũ | 5/50 | 13/20 |
| Cách mới | 9/50 | 15/20 |
| Cách mới, ghép câu (4 lần chạy mỗi bộ) | 4–6/50 (8–12%) | 17/20 |

- Kết quả dao động vì câu ghép được tạo lại mỗi lần và giọng máy không cho ra y hệt. Khi làm thật phải dùng một câu ghi sẵn, cố định. Trên giọng người học, lượt đọc đúng bị báo 7–8/20.
- Báo nhầm rơi vào `think`, `three`, `school`, `sleep`, `seat`, `fan`, và chỉ ở 2 trong 9 người. Không có cụm từ nào trong bộ này.
- /ʃ/: tỉ lệ năng lượng 2–4 kHz / trên 4,5 kHz của người bản xứ là 0,8–17 (12 bản `fish`, `ship`, `sheep`); người học 0,02 và 0,07. Khẳng định `fish`, `ship` của người học là lỗi thật.
- /θ/: tiếng xì trước nguyên âm của người bản xứ dài 170–300 ms; `three` của người học 30 ms, là lỗi khá chắc. `think` có 150 ms nhưng rất nhỏ, chưa chắc. Đính chính: "nhảy 30–40 dB" nêu ở trên không phải bằng chứng, người bản xứ cũng nhảy 40–69 dB.
- Script đo của phần này chưa đưa vào repo.

Đề xuất chờ duyệt: làm bước 2–4 với cách ghép câu; AC11 đổi thành "người bản xứ bị báo sai không quá 12%, bắt đúng ít nhất 80% lỗi cố ý của người học"; AC12 bỏ; đọc 3 lần chưa đạt thì khung gợi ý bỏ qua, vì máy có thể sai với đúng từ đó.
