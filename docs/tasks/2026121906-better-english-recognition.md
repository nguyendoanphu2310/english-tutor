# Ghi đúng hơn câu tiếng Anh nói bằng giọng Việt

- **Mã task:** 2026121906
- **Status:** PLANNED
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
