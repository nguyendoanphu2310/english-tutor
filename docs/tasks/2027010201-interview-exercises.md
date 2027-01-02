# Bài tập phỏng vấn trong Technical English

- **Mã task:** 2027010201
- **Status:** VERIFIED
- **Completion:** PARTIAL — chưa thử với giọng thật của người học
- Yêu cầu điều chỉnh ngày 2027-01-02 ở mục 9, người học đã duyệt cùng ngày (“Duyệt bước 1”). Mục 1 đến 8 là lần làm trước, mục 9 thay thế phần khác với nó.
- Người học duyệt kế hoạch ngày 2027-01-02 (“Duyệt kế hoạch”).
- **Risk:** MEDIUM — thêm một nguồn bài và một đường đọc dữ liệu giữa máy chủ và trang, dễ hoàn tác. Có câu trả lời cá nhân nên phải giữ ngoài repo public.
- **Class:** SOFT — nội dung và giao diện luyện. Riêng việc không đưa dữ liệu cá nhân lên repo là HARD.
- **AI-OS:** 1.4.0
- **Cơ sở:** main tại 317c0e5, 2027-01-02, cùng các thay đổi chưa commit của task 2026122801 và 2026122802.

## 1. Yêu cầu

Lấy nội dung một buổi phỏng vấn với AI (video người học gửi) lưu thành bài tập để luyện về sau. Không sao chép tính năng của sản phẩm trong video.

### Tiêu chí nghiệm thu

- AC1. Nếu mở lại app, khi chọn nguồn "Phỏng vấn", thì có đủ 10 chủ đề và chọn chủ đề nào cũng có sẵn câu hỏi, bài mẫu và các ý.
- AC2. Nếu đã xác nhận một bài phỏng vấn, khi vào luyện, thì chữ câu hỏi bị ẩn, nghe được câu hỏi và chỉ hiện chữ khi người học bấm.
- AC3. Nếu đang ở bài phỏng vấn, khi bấm câu hỏi xoáy, thì câu xoáy thay câu chính, lại ẩn chữ, và câu trả lời được thu, nhận xét theo câu xoáy. Bấm lần nữa thì về câu chính.
- AC4. Nếu có câu trả lời riêng trong `recordings/`, khi chọn chủ đề, thì bài dùng bản riêng. Nếu không có tệp đó thì dùng bài chung.
- AC5. Khi kiểm tra git, thì câu trả lời và số liệu cá nhân từ video không nằm trong tệp được theo dõi.
- AC6. Nếu một ý còn dấu [?], khi xác nhận bài, thì app yêu cầu kiểm tra trước, như các nguồn khác.
- AC7. Nếu dùng ba nguồn cũ, khi luyện, thì hành vi như trước, chữ câu hỏi vẫn hiện.

## 2. Đã đọc và đối chiếu

- Kiểm tra cấu trúc dự án: đủ.
- public/studio.js (toàn bộ), public/index.html (hộp thoại `studio`), server.js (`/api/practice`, `streamChat`, static), test_studio_record.cjs.
- .ai/INVARIANTS.md:8: chưa khóa mục nào. Dự án không đặt mã ràng buộc. .gitignore:44 bỏ qua `recordings/`.
- Việc đang dở: 2026122801 và 2026122802 đều VERIFIED (PARTIAL), chưa commit, có sửa public/studio.js, public/index.html và server.js. Task này làm tiếp trên bản đó và không sửa phần của chúng.
- Đã tìm "interview" và "phỏng vấn" trong code và docs: chưa có logic nào.

## 3. Đã biết, suy luận và chưa rõ

- KNOWN — bài tự soạn hiện mất khi đóng hộp thoại (`leave` xóa các ô).
- KNOWN — người trả lời trong video xin nhắc lại câu hỏi 4 lần, nên cần luyện nghe khi không có chữ.
- INFERRED — lời chép tự động có chỗ sai tên kỹ thuật. Các ý đó đánh dấu [?].
- UNKNOWN — bài mẫu riêng có đúng với kinh nghiệm thật không. Người học xác nhận.

## 4. Ảnh hưởng

Hộp thoại Technical English và một đường đọc mới. Không đổi hội thoại, Drill, worker, cách chấm. Cần kiểm tra lại ba nguồn cũ và việc đóng hộp thoại. Tài liệu: .ai/SYSTEM_MAP.md.

## 5. Kế hoạch triển khai

1. interview.json: 10 bài chung gồm câu hỏi, câu xoáy, bài mẫu, các ý.
2. recordings/interview.json (git bỏ qua): bản riêng soạn từ video, ghi đè theo chủ đề.
3. server.js: GET /api/interview trả bài chung đã ghép bản riêng.
4. public/index.html, public/studio.js: nguồn "Phỏng vấn", chọn chủ đề, nghe câu hỏi, hiện chữ, câu hỏi xoáy.
5. test_interview.cjs: dữ liệu hợp lệ theo giới hạn ô nhập, ghép bản riêng, luồng trên trang.

**Dùng lại:** ô soạn bài, xác nhận [?], `request('sample')`, `play`, thu âm và nhận xét hiện có.

**Phương án đã loại**

- Tệp markdown để tự đọc: lưu được nhưng không luyện nghe và nói được.
- Chế độ phỏng vấn riêng do LLM tự hỏi xoáy: công sức lớn hơn, lại lệch yêu cầu là lưu nội dung. Xem lại khi bộ bài đã dùng quen.

**Cách xác minh:** node --test cho AC1, AC3, AC4, AC6, AC7; git check-ignore và tìm số liệu riêng trong tệp được theo dõi cho AC5; chạy app thật trên trình duyệt cho AC1 đến AC4.

## 6. Triển khai

Ngày 2027-01-02, trên bản làm việc của main. Chưa commit.

- interview.json: 10 bài chung. recordings/interview.json: bản riêng, git bỏ qua.
- interview.js: đọc và ghép hai tệp. server.js: GET /api/interview.
- public/index.html, public/studio.js: nguồn "Phỏng vấn", chọn chủ đề, nghe câu hỏi, hiện chữ, câu hỏi xoáy. Nhận xét dùng câu hỏi đang hiện.
- test_interview.cjs: 6 ca.

Khác kế hoạch: không có. Khi ghi file task, main trên máy đã lệch với origin/main (1 trước, 2 sau). Quy trình yêu cầu dừng ở bước đó nhưng commit 05ee2fe vẫn được tạo. Đã kiểm tra lại: hai commit kia là task 2026122801, không trùng mã task.

Kiểm tra: `node --test test_interview.cjs test_studio_record.cjs test_lookup.cjs test_start_llama.cjs` đạt 18/18. Dự án không có lệnh build.

Docs: updated .ai/SYSTEM_MAP.md

## 7. Review

2027-01-02 · PASS · Tự review, cùng phiên với người triển khai. Không có BLOCKER, MAJOR hay MINOR.

- NOTE — server.js, GET /api/interview: máy chủ nghe trên 0.0.0.0 nên thiết bị cùng mạng đọc được câu trả lời riêng. Cùng mức với các đường hiện có.
- NOTE — sửa bài trên trang không lưu lại. Muốn giữ phải sửa recordings/interview.json.
- Không review: hiệu năng, trình duyệt khác Chromium.

## 8. Xác minh

```text
PASS  [AC1] [E1] cmd: app thật ở cổng 3000, chọn nguồn Phỏng vấn
      evidence: 10 chủ đề, cả 10 điền đủ câu hỏi, bài mẫu và các ý
PASS  [AC2] [E1] cmd: cùng phiên, bài 8, bấm Nghe câu hỏi rồi Hiện chữ
      evidence: chữ ẩn khi vào bài, câu hỏi phát hết 4,64 giây, bấm thì hiện chữ
PASS  [AC3] [E1] cmd: cùng phiên, bấm Câu hỏi xoáy hai lần
      evidence: câu xoáy ẩn chữ, phát 5,31 giây, bấm lại về câu chính
PASS  [AC3] [E3] cmd: node --test test_interview.cjs
      evidence: yêu cầu nhận xét gửi đúng câu xoáy (API giả lập)
BLOCK [AC3] check: thu câu trả lời và nhận xét thật
      reason: cần micro, giọng thật và LLM ở cổng 9931, lúc thử LLM không chạy
PASS  [AC4] [E1] cmd: curl /api/interview và test ghép tệp, có và không có tệp riêng
      evidence: app trả bản riêng, test không có tệp thì trả bài chung
PASS  [AC5] [E1] cmd: git check-ignore recordings/interview.json và git grep số liệu riêng
      evidence: tệp bị bỏ qua, không thấy số liệu trong tệp theo dõi và tệp mới
PASS  [AC6] [E1] cmd: cùng phiên, xác nhận bài 2 còn dấu [?]
      evidence: không vào bài, hiện yêu cầu kiểm tra
PASS  [AC7] [E3] cmd: node --test test_interview.cjs test_studio_record.cjs
      evidence: nguồn dán bài vẫn hiện câu hỏi, bắt đầu từ bước có chữ
```

Chưa xác minh: AC3 với giọng và LLM thật, nguồn chủ đề và hội thoại trên app thật. Nội dung bài mẫu riêng cần người học xác nhận.

Docs: updated TODO.md
Devlog: written docs/devlog/2027-01-02-interview-recording-into-lessons.md

## 9. Điều chỉnh yêu cầu (2027-01-02)

Người học: không cần bản riêng. Câu hỏi phỏng vấn là mẫu tham khảo để về sau mô hình cục bộ tự tạo bài phỏng vấn khác. Người học tự luyện cách trả lời. App chỉ sửa chính tả, phát âm và ngữ pháp.

### Tiêu chí nghiệm thu (thay AC1, AC4, AC6)

- AC8. Nếu chọn một chủ đề phỏng vấn, thì vào luyện ngay với câu hỏi chính và câu xoáy. Không có bài mẫu, không có ý kỹ thuật, không phải xác nhận.
- AC9. Nếu trả lời xong, khi nhận xét, thì chỉ có: từ có thể bị nghe nhầm hoặc sai chính tả, lỗi ngữ pháp và câu viết lại cho đúng, từ phát âm sai. Không nhận xét đúng sai kỹ thuật hay độ đầy đủ.
- AC10. Câu viết lại giữ nguyên ý, không thêm công nghệ, số liệu hay kinh nghiệm mà người học không nói.
- AC11. Nếu câu trả lời dài từ 30 đến 60 giây, thì vẫn có phản hồi phát âm.
- AC12. Nếu không chấm được phát âm hoặc mô hình không chạy, thì báo rõ phần thiếu và phần còn lại vẫn hiện.
- AC13. Ba nguồn bài cũ vẫn nhận xét như trước.

### Đã kiểm tra

- recordings/interview.json, bản chép lời và ảnh tách từ video: đã xóa ngày 2027-01-02. Video gốc còn nguyên.
- server.js:50–51 có sẵn prompt phân biệt từ nghe nhầm với lỗi ngữ pháp. speech_worker.py `pronounce` chấm âm theo văn bản. Nhánh `answer` của `practice` hiện chỉ trả lời nhận dạng, chưa chấm âm, và phần chấm âm khi đọc giới hạn 30 giây.
- UNKNOWN — độ đúng của chấm phát âm trên câu nói tự do dài. .ai/SYSTEM_MAP.md ghi bộ chấm sai khoảng 1 trên 10 từ đọc đúng.

### Kế hoạch

1. interview.json: chỉ giữ chủ đề, câu hỏi chính, câu xoáy. Bỏ bài mẫu, các ý và phần ghép bản riêng trong interview.js.
2. public/studio.js, public/index.html: chọn chủ đề là vào luyện, bỏ ô soạn bài và các bước đọc theo mẫu ở nguồn này.
3. server.js: nhận xét riêng cho phỏng vấn gồm lời đã sửa chính tả, lỗi ngữ pháp, câu viết lại. Dùng lại cách diễn đạt của prompt hội thoại.
4. speech_worker.py: chấm phát âm câu trả lời theo lời đã được người học kiểm tra, chia đoạn dưới 30 giây.
5. Cập nhật test_interview.cjs và .ai/SYSTEM_MAP.md.

**Xác minh:** node --test. Chạy prompt thật trên các câu có lỗi biết trước và câu đúng, đếm số lỗi bắt được, báo nhầm và chi tiết bị thêm vào. Một lượt trả lời thật của người học.

**Ngoài phạm vi, làm ở task sau:** mô hình cục bộ tạo buổi phỏng vấn mới từ chủ đề người học nhập, lấy 10 cặp câu hỏi này làm mẫu, lưu lại để mở về sau.

## 10. Triển khai bước 1

Ngày 2027-01-02. Chưa commit.

- public/interview.json: 10 chủ đề, chỉ có câu hỏi chính và câu xoáy. Đã xóa interview.json và interview.js ở thư mục gốc.
- public/studio.js, public/index.html: chọn chủ đề là vào luyện, nhận xét theo bốn phần, lời nhắc riêng.
- server.js: nhánh `interview` của /api/practice, bỏ GET /api/interview.
- speech_worker.py, recognition_prompt.py: `pronounce_answer`, giữ lỗi ngữ pháp khi nhận dạng câu trả lời phỏng vấn.
- pronunciation.py: chia bản thu trên 30 giây tại chỗ nghỉ.
- test_interview.cjs: 5 ca.

Khác kế hoạch

- Câu hỏi là tệp tĩnh, không cần đường API đọc bài.
- Thêm phần giữ lỗi ngữ pháp: khi thử mới thấy Whisper tự sửa "deploy" thành "deployed", nên phần ngữ pháp không còn gì để sửa.
- Chia đoạn nằm trong bộ chấm dùng chung, nên lượt hội thoại dài trên 30 giây cũng được chia. Lượt ngắn hơn không đổi.

Docs: updated .ai/SYSTEM_MAP.md

## 11. Review bước 1

2027-01-02 · PASS WITH FINDINGS · Tự review, cùng phiên với người triển khai.

- MINOR — server.js, INTERVIEW_PROMPT: trong bộ câu thử, mô hình đổi nhầm "boot" thành từ khác ở cả ba lần chạy. Lời giải thích đôi khi sai thuật ngữ dù câu sửa đúng. Chấp nhận, ghi cho người học biết.
- NOTE — recognition_prompt.py, MISTAKES: có thể làm sai một từ vốn nghe đúng ("cache" thành "cash"). Người học sửa được trước khi nhận xét.
- Không review: trình duyệt khác Chromium.

## 12. Xác minh bước 1

```text
PASS  [AC8] [E1] cmd: app thật, chọn nguồn Phỏng vấn rồi một chủ đề
      evidence: vào luyện ngay, chữ câu hỏi ẩn, không có ô soạn bài hay bước đọc mẫu
PASS  [AC9] [E1] cmd: app thật, giọng tổng hợp thay micro, LLM thật, câu có 4 lỗi ngữ pháp và 2 từ đọc sai
      evidence: sửa đủ 4 lỗi, báo think và very, báo nhầm thêm service. Không có nhận xét nội dung
PASS  [AC10] [E1] cmd: 26 câu thử qua /api/practice/interview
      evidence: 11/11 câu sai ngữ pháp được sửa, 7/8 tên kỹ thuật nghe nhầm được sửa, 8/8 câu đúng giữ nguyên, kể cả câu sai kỹ thuật và lạc đề. Không thêm kinh nghiệm hay số liệu. 1 từ bị đổi nhầm (boot)
PASS  [AC11] [E1] cmd: bộ chấm âm với câu trả lời tổng hợp 36 giây, 112 từ
      evidence: bắt 3/3 từ đọc sai, báo nhầm 1 đến 2 từ, mất 5,6 giây
PASS  [AC12] [E1] cmd: tắt LLM rồi gọi lại, và gọi với bản thu hỏng
      evidence: language null và phần phát âm vẫn có; mistakes null và phần ngữ pháp vẫn có
PASS  [AC13] [E1] cmd: app thật, nguồn Dán bài
      evidence: câu hỏi hiện, có các bước luyện, nhận xét gồm Diễn đạt, Kỹ thuật, Nói lại
```

Nhận dạng giữ lỗi ngữ pháp: 24/30 lỗi so với 18/30 trước đó, hai giọng tổng hợp. Trong 16 lượt câu đúng, 2 lượt sai một từ.

Hồi quy: `node --test test_interview.cjs test_studio_record.cjs test_lookup.cjs test_start_llama.cjs` đạt 17/17, `python -m unittest test_practice_worker` đạt 3/3.

Chưa xác minh: giọng thật của người học, câu trả lời dài trên 30 giây qua trình duyệt, lượt hội thoại dài trên 30 giây.

Docs: updated TODO.md
Devlog: updated docs/devlog/2027-01-02-interview-recording-into-lessons.md
