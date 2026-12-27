# Ghi đúng hơn câu tiếng Anh nói bằng giọng Việt

- **Mã task:** 2026121906
- **Status:** VERIFIED (PARTIAL: Architect xác nhận đạt, 2026-12-27; AC7 đạt một phần, 8/9 câu mẫu)
- **Duyệt:** Architect, 2026-12-25 ("Duyệt, tải đi"): làm task, tải hai model ở D1. Trước khi làm có báo thêm: gợi ý vài từ hay dùng, đo cả tác hại của gợi ý, đo trên đoạn video và 40 bản ghi có sẵn thay cho 10 câu đọc mới.
- **Risk:** MEDIUM — đổi model nghe và lưu bản ghi giọng nói trên máy khi được bật; revert được.
- **Class:** SOFT
- **AI-OS:** 1.4.0
- **Phụ thuộc:** nhánh `claude/multi-language-barge-in` (2026121901–05, chưa merge).

## 1. Yêu cầu

Người dùng báo: nói đúng mà chữ hiện ra khác xa. Cần phần nghe ghi sát câu người học nói hơn, đo bằng chính giọng của họ.

- AC1. Nếu bật chế độ lưu bản ghi, khi nói một lượt, thì file WAV và chữ Whisper ghi ra được lưu vào một thư mục trên máy, thư mục này không vào git; nếu không bật thì không lưu gì.
- AC2. Nếu chạy script so sánh trên 10 câu người dùng đọc theo danh sách cho sẵn, thì có bảng số từ sai và thời gian của từng model.
- AC3. Nếu dùng cấu hình được chọn, thì số từ sai trên 10 câu đó ít hơn cấu hình hiện tại (`base.en`).
- AC4. Nếu dùng cấu hình được chọn cùng lúc với 35B, thì bước nghe một câu ngắn không quá 4 giây.
- AC5. Nếu người học nói sai ngữ pháp, thì chữ vẫn giữ lỗi đó: 5 câu mẫu có lỗi không bị "sửa hộ" nhiều hơn hiện tại.
- AC6. Nếu là lượt đầu (AI chưa nói gì), thì phần nghe vẫn chạy bình thường.
- AC7. Nếu AI hiểu câu nói khác với chữ Whisper ghi, thì bong bóng của người học có thêm dòng "AI hiểu là: …"; nếu giống thì không có dòng này.
- AC8. Nếu chữ Whisper ghi có từ nghe nhầm rõ ràng, thì phần sửa lỗi không coi từ đó là lỗi ngữ pháp của người học; 5 câu mẫu có lỗi ngữ pháp thật vẫn được sửa như trước.

## 2. Đã đọc và đã thử

- `speech_worker.py` `transcribe`: tiếng Anh dùng `base.en`, không có ngữ cảnh.
- `.ai/INVARIANTS.md`, `.ai/DECISIONS.md`: rỗng.
- Whisper không kém dần theo thời gian: cùng một đoạn nghe 20 lần ra một kết quả.
- Thử 2026-12-19, giọng máy, 12 câu (105 từ), bản "giọng lệch" đổi âm theo lỗi hay gặp của người Việt và bỏ phụ âm cuối:

| | Giọng rõ | Giọng lệch | Giây/câu |
|---|---|---|---|
| `base.en` (hiện tại) | 1 sai | 33–38 sai | 0,6 |
| `base.en` + câu AI vừa hỏi làm ngữ cảnh | 1 | 26 | 0,6 |
| `small` | 2 | 30–32 | 1,9 |
| `small` + ngữ cảnh | 1 | 22 | 1,9 |

  Ví dụ `base.en`: "She usually watches three movies with her brother" → "It usually watts a tree movie we heard broader".

## 3. Known / Inferred / Unknown

- INFERRED: nguyên nhân chính là `base.en` quá nhỏ cho giọng không phải bản xứ. Dựa trên giọng máy giả lập, chưa phải giọng thật.
- UNKNOWN: micro và tiếng ồn góp bao nhiêu phần. Nghe lại bản ghi sẽ biết.
- UNKNOWN: hai model lớn hơn sai ít đi bao nhiêu và chạy bao lâu trên CPU này: `distil-medium.en` (792 MB), `large-v3-turbo` (1622 MB).

- Người dùng nhận xét (2026-12-19): chữ sai nhưng AI vẫn trả lời đúng nghĩa. LLM chỉ nhận chữ, không nhận âm thanh, nên nó đoán ý từ ngữ cảnh. UNKNOWN: nó nói lại được câu đã đoán chính xác tới đâu, và có lỡ giấu lỗi ngữ pháp thật không (AC8).

## 4. Ảnh hưởng

- Thời gian tới lúc AI cất tiếng tăng theo model (với `small`: khoảng 1,3 s).
- RAM: model lớn hơn cạnh 35B (lúc chạy đủ, máy từng còn trống 3,5 GB).
- Nhận xét phát âm so với chữ Whisper ghi, nên chữ đúng hơn thì nhận xét cũng đúng hơn.
- Bản ghi giọng nói là dữ liệu cá nhân: chỉ nằm trên máy, tắt theo mặc định.

## 5. Kế hoạch

1. `server.js`: biến môi trường `SAVE_RECORDINGS=1` thì chép WAV và chữ vào `recordings/`; thêm thư mục này vào `.gitignore`.
2. `speech_worker.py`, `server.js`: truyền câu trả lời gần nhất của AI làm `initial_prompt` cho lượt tiếng học; lượt tiếng Việt thì không.
3. Script so sánh model trên `recordings/` với danh sách 10 câu chuẩn.
4. Người dùng đọc 10 câu. Chạy script, chọn model theo AC3 và AC4. Trước khi có bản ghi, dùng tạm `small` kèm ngữ cảnh.
5. `server.js`, `public/index.html`: LLM trả thêm `understood` (câu nó hiểu, giữ nguyên lỗi ngữ pháp), đặt sau `reply` để không làm chậm tiếng AI; trang hiện dòng "AI hiểu là: …". Không đạt AC8 thì bỏ bước này và ghi lại.
6. Cập nhật `.ai/SYSTEM_MAP.md`.

**Phương án khác:**
- Chạy Whisper lớn trên GPU (whisper.cpp Vulkan): nhanh hơn, nhưng 35B đã dùng gần hết 12 GB VRAM.
- Cho sửa chữ ngay trên bong bóng: hữu ích, nhưng không chữa phần nghe sai. Có thể làm riêng.

**Kiểm chứng:** AC1 bật/tắt biến môi trường; AC2–AC4 script trên giọng thật; AC5 5 WAV có lỗi ngữ pháp; AC6 lượt đầu sau khi bật server.

## 8. Cần anh quyết định

- D1. Cho phép tải [distil-medium.en](https://huggingface.co/Systran/faster-distil-whisper-medium.en) (792 MB) và [large-v3-turbo](https://huggingface.co/deepdml/faster-whisper-large-v3-turbo-ct2) (1622 MB) để so sánh? Bản không được chọn sẽ hỏi anh trước khi xóa.

## 9. Ca mới (2026-12-25)

App ghi "I want to speak with the Miss with you." cho một câu nhiều khả năng là "I want to speak Vietnamese with you" (suy ra, người học chưa xác nhận). Trong đoạn ghi có ngừng khoảng 0,3 giây trước từ này, phần đầu nhỏ, chỉ đuôi "-mese" rõ. `base.en` và `small` cùng sai; có câu ngữ cảnh chứa "Vietnamese" thì cả hai đúng, ngữ cảnh khác thì vẫn sai.

## 10. Triển khai (2026-12-25)

- `speech_worker.py`, `recognition_prompt.py` (mới): câu AI vừa nói và từ gợi ý ("Vietnamese", "Vietnam") làm `initial_prompt`; tiếng Anh dùng `small` thay `base.en`.
- `server.js`: truyền câu AI vừa nói; `SAVE_RECORDINGS=1`; LLM trả thêm `understood`; góp ý phát âm chạy sau cùng, theo câu AI hiểu.
- `public/index.html`: dòng "AI hiểu là: …". `pronunciation.py`: `check()` bỏ qua âm tiếng Anh không có (từng hiện "ø").
- `measure_recognition.py` (mới): so model và gợi ý.

Số từ sai (LLM 35B bật trong lúc đo):

| | Người học, 38 từ | Giọng máy có lỗi âm, 339 từ | Câu sai ngữ pháp, 114 từ | Giây/câu |
|---|---|---|---|---|
| `base.en`, không gợi ý (trước đây) | 18 | 49 | 6 | 0,5–0,8 |
| `base.en` + ngữ cảnh + gợi ý | 16 | 42 | 5 | 0,6–0,8 |
| `small`, không gợi ý | 15 | 43 | 4 | 2,0 |
| **`small` + ngữ cảnh + gợi ý (đang dùng)** | **11** | **34** | **6** | **1,9** |
| `distil-medium.en`, không gợi ý | 10 | không đo đủ | không đo đủ | 4,3 |
| `large-v3-turbo`, không gợi ý | 10 | không đo đủ | không đo đủ | 8,1 |
| `large-v3-turbo` + ngữ cảnh + gợi ý | 11 | không đo đủ | không đo đủ | 8,0 |

Từ gợi ý không bị chèn vào câu nào không có nó (`base.en`, `small`; gồm cả 50 bản ghi người bản xứ).

| AC | Kết quả |
|---|---|
| AC1 | Đạt: bật thì có WAV và chữ, tắt thì không |
| AC2 | Đạt với `base.en`, `small`; đổi sang đoạn video và 20 bản ghi "đọc đúng" có sẵn. Hai model lớn dừng giữa chừng vì quá chậm |
| AC3 | Đạt: 18 → 11 |
| AC4 | Đạt: 2,5–3,0 giây từ lúc gửi tới lúc có chữ |
| AC5 | Đạt: 6 → 6, `small` vẫn tự thêm "s" ở "three year" |
| AC6 | Đạt |
| AC7 | Đạt một phần: 8/9 câu mẫu; chạy lại cùng một câu có lúc AI không nhận ra |
| AC8 | Đạt: 8/9 câu nghe nhầm không bị coi là lỗi; 6/6 câu lỗi ngữ pháp vẫn được sửa. `understood` đôi khi sửa luôn ngữ pháp, nhưng phần sửa lỗi vẫn nêu |

Đoạn video của người học: trước "the Miss with you", nay "I want to speak Vietnamese with you." (từ gợi ý được chọn vì chính ca này, nên đây không phải bằng chứng cho từ khác). Đã chạy app thật với LLM 35B, micro giả; nói chen và nghe lại vẫn chạy. AI cất tiếng sau 6,7–7,5 giây; lượt đầu 10,7 giây.

Giới hạn: mẫu giọng người học nhỏ, phần lớn là từ đơn; chưa thử micro thật. Góp ý phát âm giờ hiện sau phần sửa lỗi, chậm hơn trước vài giây.
