# Chấm phát âm tiếng Anh từ âm thanh thật

- **Mã task:** 2026121904
- **Status:** VERIFIED (PARTIAL: Architect xác nhận đạt, 2026-12-27; không có ghi nhận đo AC6, 10 câu đọc bằng giọng thật)
- **Duyệt:** Architect, 2026-12-19 ("duyệt"), gồm cả việc tải model âm vị 318 MB.
- **Risk:** MEDIUM — thêm một khâu và một sự kiện mới vào `/api/talk`; tắt hoặc revert được.
- **Class:** SOFT
- **AI-OS:** 1.4.0
- **Phụ thuộc:** làm **sau** 2026121903 (dùng worker Python và luồng sự kiện của task đó).

## 1. Yêu cầu

Chỉ ra những từ anh phát âm sai, dựa trên âm thanh chứ không dựa trên chữ Whisper ghi ra.

- AC1. Nếu câu mẫu phát âm đúng "I think the weather is very good today", thì không có từ nào bị báo sai.
- AC2. Nếu cùng câu đó đọc sai θ→t, ð→d, v→b, thì báo được ít nhất `think` và `very`, kèm âm đúng và âm nghe được.
- AC3. Nếu chấm phát âm đang chạy, thì thời gian tới lúc AI cất tiếng không chậm thêm quá 0,5 giây so với khi tắt (trung vị 5 lượt).
- AC4. Nếu chấm phát âm lỗi hoặc chưa có file model, thì hội thoại vẫn chạy bình thường và trang ghi rõ là không chấm được.
- AC5. Nếu chọn ngôn ngữ khác tiếng Anh, thì không hiện nhận xét phát âm.
- AC6. Nếu anh đọc 10 câu cho sẵn bằng giọng thật, thì anh xem lại và thấy đa số từ bị báo là đáng báo (anh đánh giá; kết quả dùng để chỉnh ngưỡng).

## 2. Đã đọc và đã thử

- `server.js`, `public/index.html` trên nhánh hiện tại: LLM chỉ nhận chữ, không nhận âm thanh.
- Thử độ tin cậy từng từ của Whisper `base.en` trên câu mẫu do Kokoro đọc: bản đọc sai vẫn ra `think` 0,92 và `very` 0,99; chỉ `weather` lộ ra, thành `wetter` 0,62. **Không dùng được** để chấm phát âm.
- Máy đã có `onnxruntime` 1.23.2, `phonemizer`, `espeakng-loader`; không có `torch`/`transformers`.

## 3. Known / Inferred / Unknown

- KNOWN: [onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX](https://huggingface.co/onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX) có bản int8 318 MB, Apache-2.0, ghi ra ký hiệu âm espeak, cùng loại ký hiệu mà bộ phiên âm trên máy tạo ra.
- KNOWN: dự án [OpenPronounce](https://github.com/Halleck45/OpenPronounce) dùng cùng model gốc theo cách này, và ghi rằng giọng nặng hoặc ghi âm ồn làm kết quả kém đi.
- UNKNOWN: tốc độ trên Ryzen 5 5600 khi 35B cũng đang dùng CPU; độ chính xác với giọng người Việt.
- Giới hạn: câu chuẩn lấy từ chữ Whisper. Whisper nghe nhầm hẳn sang từ khác (`weather` → `wetter`) thì từ đó bị chấm theo từ nghe nhầm.

## 4. Ảnh hưởng

- `speech_worker.py` thêm lệnh `pronounce`; `/api/talk` thêm sự kiện `pronunciation`; trang thêm một dòng trong bong bóng của anh.
- Ổ đĩa 318 MB trong `models/` (đã git-ignore); RAM tăng tương ứng.

## 5. Kế hoạch

1. **Thử khả thi trước:** tải model, chạy AC1 và AC2 bằng script rời. Không đạt thì dừng, báo anh, không nối vào app.
2. `speech_worker.py`: `pronounce(wav, text)` nhận dạng âm, phiên âm câu chuẩn theo từng từ, căn chỉnh hai chuỗi, trả các từ lệch kèm âm đúng và âm nghe được. Gộp các cặp âm gần giống để bớt báo nhầm.
3. `server.js`: chạy sau khi đã có âm thanh trả lời (AC3), chỉ với `en` (AC5); lỗi thì gửi sự kiện báo không chấm được (AC4).
4. `public/index.html`: hiện tối đa 3 từ lệch nhất mỗi lượt.
5. Chỉnh ngưỡng theo AC6. Cập nhật `.ai/SYSTEM_MAP.md`.

**Phương án khác:** độ tin cậy của Whisper (đã thử, không đạt); dịch vụ chấm phát âm trên mạng (trái mục tiêu chạy local).

**Kiểm chứng:** hai WAV mẫu đúng/sai (AC1, AC2); đo thời gian bật/tắt (AC3); đổi tên file model (AC4); gửi lượt tiếng Pháp (AC5); anh đọc 10 câu (AC6).

## 8. Cần anh quyết định

- D1. Cho phép tải file model âm vị int8 (318 MB) từ Hugging Face, link ở § 3?

## 6. Implementation

Changed:
- `pronunciation.py` (mới) — nhận dạng âm, căn với phiên âm espeak của từng từ, lọc các khác biệt mà người bản xứ cũng có.
- `speech_worker.py` — lệnh `pronounce`; thiếu model thì tắt riêng phần này.
- `server.js` — sự kiện `pronunciation` sau khi có âm thanh trả lời, chỉ tiếng Anh, tối đa 3 từ.
- `public/index.html` — hiện từ sai dưới câu của người dùng.
- `.ai/SYSTEM_MAP.md`.

Deviations:
- File `int8` đã tải không chạy được trên CPU: onnxruntime báo `NOT_IMPLEMENTED … ConvInteger`. Đã chuyển trọng số của các lớp ConvInteger từ int8 sang uint8 ngay trên máy (cộng 128 vào trọng số và zero point, phép tính không đổi), lưu thành `model_uint8.onnx`. Repo gốc có sẵn file `onnx/model_uint8.onnx` cho máy khác; chưa thử file đó.
- Chỉ báo lỗi phụ âm. Nguyên âm khác nhau nhiều giữa các giọng nên báo sẽ nhầm nhiều. Không báo cho từ chức năng (`the`, `of`…), và bỏ qua t/d với z/s.

Gate: không có. `node --check server.js` OK. Đo bằng giọng máy Kokoro, **chưa có giọng người thật**:
- Đọc đúng, 10 câu × 4 giọng: 2 báo nhầm trên 400 từ.
- Đọc sai có chủ ý, 2 giọng: θ→t bắt 11/12, ʃ→s 13/18, f→p 16/24, v→b 5/16.
- AC1: 0 từ bị báo. AC2: `think` /θ/→/t/, `very` /v/→/b/.
- AC3: tới lúc có tiếng AI, trung vị 5 lượt: tắt 7,2 s, bật 6,8 s (chênh do LLM trả lời dài ngắn khác nhau); kết quả chấm tới sau đó ~0,5 s.
- AC4: thiếu file model → hội thoại chạy, server gửi `mistakes: null` (dòng "Không chấm được phát âm" chưa xem trên trình duyệt). AC5: lượt tiếng Pháp không có sự kiện `pronunciation`.
- AC6: **chưa làm**, cần anh đọc bằng giọng thật.

Giới hạn đã thấy: bỏ phụ âm cuối (`like` → `lie`) thì Whisper ghi luôn thành từ khác, nên không bị báo.
RAM: worker dùng 1,2 GB; khi chạy cùng 35B máy còn trống 3,6 GB.
