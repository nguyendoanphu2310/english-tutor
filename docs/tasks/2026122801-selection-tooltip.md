# Tra nghĩa và IPA khi bôi đen từ hoặc cụm từ

- **Mã task:** 2026122801
- **Status:** VERIFIED (PARTIAL — còn kiểm tra cảm ứng và âm thanh thật)
- Người dùng duyệt kế hoạch bằng yêu cầu “Triển khai” ngày 2026-12-28.
- **Risk:** MEDIUM — truy vấn dùng chung tài nguyên với hội thoại và xử lý phát âm.
- **Class:** SOFT — đề xuất dùng lại dịch vụ cục bộ, không lưu dữ liệu mới.
- **AI-OS:** 1.4.0
- **Cơ sở:** main tại 0f1b57f, 2026-12-28.

## 1. Yêu cầu

Khi người học chọn một từ hoặc cụm từ, hiện tooltip sát vùng chọn với nguyên văn, nghĩa và IPA. Đề xuất bản đầu hỗ trợ tiếng Anh trong hội thoại và bài mẫu Shadowing, giải nghĩa bằng tiếng Việt theo câu, phiên âm Anh–Mỹ.

### Tiêu chí nghiệm thu

- AC1. Trong “I sat on the river bank”, khi chọn “bank” bằng chuột hoặc bàn phím thì tooltip hiện “bank”, nghĩa “bờ sông” và /bæŋk/.
- AC2. Trong bài mẫu “Don't give up.”, khi chọn “give up” kể cả qua hai thẻ từ thì hiện nghĩa “bỏ cuộc” và IPA của cả cụm theo thứ tự đọc.
- AC3. Trên màn hình hẹp, khi chọn bằng cảm ứng gần mép thì nội dung nằm trong khung nhìn và vẫn sao chép được văn bản.
- AC4. Khi chọn trong ô nhập, chỉ chọn dấu câu hoặc chọn qua nhiều lượt chat thì không gửi yêu cầu.
- AC5. Khi đổi vùng chọn từ A sang B, kết quả A về muộn không thay thế B. Khi bỏ chọn, nhấn Escape hoặc rời bài thì tooltip đóng và kết quả cũ không mở lại.
- AC6. Khi đang tra thì có chỉ báo chờ. Nếu một nguồn lỗi thì vẫn hiện phần có được và báo phần thiếu. Nếu cả hai lỗi thì báo không tra được và cho chọn lại.
- AC7. Khi tra lúc đang nghe hoặc ghi âm thì không dừng audio, đổi trạng thái mic hay thêm lượt chat. Không gửi nội dung ra dịch vụ bên ngoài.

## 2. Đã đọc và đối chiếu

public/index.html và public/studio.js phụ trách hội thoại và bài luyện. server.js có streamChat. speech_worker.py truyền Kokoro tokenizer.phonemize cho PronunciationChecker trong pronunciation.py. Mô tả ở .ai/CURRENT.md có trước Shadowing.

## 3. Đã biết, suy luận và điểm cần kiểm chứng

Có thể dùng mô hình cục bộ để giải nghĩa. Cần kiểm tra ký hiệu đầu ra của tokenizer so với IPA chuẩn, trọng âm và cách đọc từ đa nghĩa trong câu trước khi hiển thị. Không dùng ký hiệu nội bộ làm IPA khi chưa xác minh.

## 4. Ảnh hưởng và giới hạn

Chỉ dùng đoạn chọn và câu chứa nó. Không lưu lịch sử tra, không thay đổi chấm phát âm hay phát âm thanh tự động. Kiểm tra xung đột với thao tác bấm từ để luyện và hàng đợi giọng nói. Không có invariant được phê chuẩn trong .ai/INVARIANTS.md.

## 5. Kế hoạch triển khai

1. Dùng Selection và Range trên vùng nội dung được phép. Chờ vùng chọn ổn định, lấy câu ngữ cảnh, định vị tooltip trong cùng lớp hiển thị với bài luyện.
2. Thêm API tra cứu cục bộ, kiểm tra độ dài và kiểu dữ liệu. Tách yêu cầu giải nghĩa khỏi lịch sử chat, xử lý văn bản như dữ liệu. Kiểm chứng và chuẩn hóa IPA từ worker. Ưu tiên lượt nói khi tài nguyên bận.
3. Trả nghĩa và IPA với lỗi riêng từng phần. Hiển thị bằng textContent, hủy tra cứu cũ và kiểm tra mã yêu cầu trước khi cập nhật.
4. Kiểm thử API với nguồn giả lập chậm hoặc lỗi, đối chiếu ví dụ bằng mô hình thật. Kiểm tra AC1–AC7 trên máy tính và điện thoại, gồm cả khi đang luyện Shadowing.

## 6. Triển khai

Ngày 2026-12-28, đã triển khai theo mục 5.

- public/index.html tải mã tra cứu.
- public/lookup.js nhận vùng chọn trong câu chat tiếng Anh, câu hỏi và bài mẫu, kiểm soát vị trí và hủy yêu cầu cũ.
- server.js đăng ký API trước đường dẫn hội thoại.
- lookup.js kiểm tra dữ liệu, tách hai nguồn, ưu tiên lượt nói và giới hạn chờ 15 giây.
- speech_worker.py dùng lại tokenizer Anh–Mỹ.
- test_lookup.cjs kiểm tra đầu vào, ngữ cảnh và lỗi từng nguồn.

Kết quả kiểm tra

- `node --test test_lookup.cjs test_studio_record.cjs` đạt 4/4. `git diff --check` không có lỗi khoảng trắng.
- Node chạy server trên cổng loopback tạm với mô hình thật. bank trong câu river bank → bờ (sông), /bæŋk/. give up → bỏ cuộc, từ bỏ, /ɡɪv ʌp/.
- Chrome headless với DOM thu gọn và API giả lập hiển thị đúng từ, đóng bằng Escape, chọn được cụm qua hai thẻ trong dialog. Chiều rộng thực tế 500 px.
- Chưa kiểm chứng trên thiết bị cảm ứng, khi đang dùng mic thật hoặc khi phản hồi cũ đến muộn. IPA theo đoạn chọn riêng nên có thể sai với từ đồng tự khác âm. Giới hạn vùng chọn 120 ký tự, nếu câu dài hơn 500 ký tự hoặc chọn qua nhiều câu thì chỉ gửi phần chọn.

### Sửa sau review ngày 2026-12-28

- public/lookup.js gửi vị trí UTF-16 tính từ đầu câu, giới hạn tooltip theo visualViewport, cho cuộn nội dung dài và theo dõi thuộc tính open của dialog để hủy ngay khi đóng.
- lookup.js kiểm tra vị trí, đánh dấu lần xuất hiện trong câu cho mô hình dịch và lấy IPA từ cả câu khi số từ khớp. Nếu tokenizer gộp từ hoặc không xác định được ranh giới, tra IPA riêng phần chọn. Kết quả khi đó có thể sai với từ đồng tự.
- test_lookup.cjs kiểm tra hai vị trí, vị trí sai và câu có từ bị gộp.
- test_lookup.html mô phỏng phản hồi muộn, cuộn, Escape, chọn qua hai thẻ và đóng dialog.

Chạy lại node --test test_lookup.cjs test_studio_record.cjs đạt 4/4 và git diff --check không có lỗi khoảng trắng. Chrome headless mở test_lookup.html đạt PASS 584x235. API thật trả ghi lại (động từ) /ɹᵻkˈɔːɹd/ và kỷ lục (danh từ) /ɹˈɛkɚd/ cho hai vị trí trong “They record a record.”. Ví dụ bank và give up vẫn đạt.

### Sửa sau xác minh ngày 2026-12-28

- lookup.js trả từng nguồn qua NDJSON khi trình duyệt yêu cầu, vẫn hỗ trợ JSON, rút gọn prompt và cho phép chờ tối đa 35 giây.
- server.js hỗ trợ giới hạn token tùy chọn, chỉ tra từ dùng mức 96.
- public/lookup.js dùng readEvents để hiển thị ngay phần đã có, vẫn bỏ qua phản hồi cũ.
- test_lookup.cjs kiểm tra nhận IPA trước nghĩa và giữ IPA khi dịch hết hạn.

## 7. Review

Lần 3 · Rà lại hai kiểu phản hồi, điều kiện hủy và giữ kết quả từng phần. Không phát hiện lỗi chặn trong phần sửa.

Lần 2 ngày 2026-12-28 · PASS. Đã rà lại ba phát hiện bên dưới sau khi sửa. Vị trí được kiểm tra trước khi tra cả nghĩa và IPA. Tooltip dài cuộn được, vùng chọn được giữ trong bài thử. Phản hồi cũ không thay kết quả mới hay mở lại tooltip. Chưa thử cảm ứng hoặc mic thật.

2026-12-28 · FAIL · Tự review. Đã đối chiếu yêu cầu và phạm vi thay đổi. Chuyển lại bước triển khai để sửa các phát hiện sau.

1. BLOCKER — public/lookup.js:46–58 và lookup.js:35,41. Với “They record a record.”, chọn động từ hoặc danh từ đều gửi cùng text và sentence. Điều này làm mất thông tin cần để giải nghĩa theo câu và hiển thị IPA của đúng từ đã chọn (§1). Kokoro thực tế trả ɹˈɛkɚd cho record riêng lẻ nhưng trả ɹᵻkˈɔːɹd trong “I record audio”. Cần truyền và kiểm tra vị trí trong câu, chỉ rõ lần xuất hiện cho mô hình dịch và dùng ngữ cảnh khi xác định IPA. Kiểm thử cả hai vị trí.
2. MAJOR — public/lookup.js:6,25–27. AC3 có nguy cơ tràn màn hình khi tooltip cao hơn vùng nhìn thấy. top tối thiểu 8px, không giới hạn chiều cao và pointer-events:none khiến người học không thể cuộn để đọc hết. Cần xử lý nội dung dài theo vùng hiển thị thực tế, giữ thao tác sao chép và kiểm thử ở chế độ ngang.
3. MINOR — test_lookup.cjs chỉ kiểm tra API với phản hồi tức thời. Chưa có kiểm thử hồi quy AC5 cho trường hợp A trả sau B hoặc sau Escape và thoát Shadowing. Cần bổ sung kiểm thử giao diện với phản hồi trì hoãn.

Chạy lại node --test test_lookup.cjs test_studio_record.cjs đạt 4/4, git diff --check không có lỗi khoảng trắng. Chưa kiểm tra cảm ứng thật, tải đồng thời hoặc mic thật. Chưa đánh giá sâu hiệu năng và bảo mật. Không sửa mã trong lượt review.

## 8. Xác minh

### Lần 2 ngày 2026-12-28 · PARTIAL

Tiến trình Node cũ khởi động 16:53 trước khi lookup.js được sửa lúc 17:15. Đã khởi động lại ứng dụng trên cổng 3000, giữ nguyên mô hình 9931. Không xác định riêng được nguyên nhân worker cũ thiếu IPA. Kết quả dưới đây thay thế kết luận lần đầu.

- PASS [AC1] E1. Chrome kéo chuột trên trang thật, thấy IPA trước rồi /bæŋk/ và “bờ (sông)” sau 1451 ms.
- PASS [AC2] E1. Chọn qua hai thẻ trong Shadowing trả “bỏ cuộc” và /ɡɪv ʌp/.
- NOT VERIFIED [AC3] E1 một phần. Tooltip nằm trong 375×620, sự kiện copy nhận bank. Nhấn giữ giả lập không tạo vùng chọn, chưa kiểm tra điện thoại thật.
- PASS [AC4] E1. Cả ba vùng chọn bị loại đều không gọi fetch.
- PASS [AC5] E1. Bỏ chọn đóng tooltip, test_lookup.html đạt PASS cho phản hồi muộn, Escape và đóng dialog.
- PASS [AC6] E1. Đã thấy trạng thái đang tra nghĩa khi có IPA, thử thiếu từng nguồn và cả hai.
- NOT VERIFIED [AC7] E1 một phần. MediaRecorder giả lập tiếp tục recording, track live, AudioContext running, vẫn hai tin và Chrome chỉ gọi loopback. Chưa thử thiết bị âm thanh thật với luồng luyện.

node --test test_lookup.cjs test_studio_record.cjs đạt 7/7. API thật phân biệt hai vị trí record. Kiểu JSON cũ vẫn trả đủ hai trường. Đối chiếu AC thủ công như lần đầu. Devlog: updated docs/devlog/2026-12-28-selection-lookup.md

### Lần 1 (lịch sử)

### 1. Kết quả

2026-12-28 · FAILED · Báo cáo PARTIAL. Chưa nghiệm thu trên server cổng 3000.

### 2. Mục tiêu

Kiểm tra từ thao tác chọn đến tooltip trong hội thoại và Shadowing, kể cả phản hồi chậm và lỗi từng nguồn.

### 3. Phạm vi

Chrome headless với hồ sơ tạm, ứng dụng ở 127.0.0.1:3000 và tiến trình đối chứng từ workspace trên cổng tạm. Dùng llama-server cục bộ và worker Python. Không sửa mã khi xác minh.

### 4. Bằng chứng

- FAIL [AC1] E1. Kéo chuột chọn bank trong I sat on the river bank. Trên cổng 3000 hiện lỗi. POST /api/lookup với offset 19 trả HTTP 200 sau 15047 ms, meaning và ipa đều null. Cổng tạm cho /bæŋk/ nhưng hủy dịch khi hết hạn.
- FAIL [AC2] E1. Chọn give up qua hai thẻ trong Shadowing. Trên cổng 3000 hiện lỗi, gọi lại với offset 6 trả hai trường null sau 15009 ms. Cổng tạm trả /ɡɪv ʌp/ và bỏ cuộc, từ bỏ.
- NOT VERIFIED [AC3] E1 một phần. Khung 375×620 chứa trọn tooltip, sự kiện copy nhận bank khi chọn bằng chuột. Nhấn giữ giả lập không tạo vùng chọn. Chưa kiểm tra trên điện thoại thật.
- PASS [AC4] E1. Chọn dấu chấm, chọn qua hai tin và chọn trong ô nhập đều không phát sinh fetch.
- PASS [AC5] E1. Bỏ chọn đóng tooltip trên ứng dụng. test_lookup.html đạt PASS trong Chrome với phản hồi A sau B, Escape và đóng dialog. Lần đầu trang thử thiếu đường dẫn /public/lookup.js, đã sửa ánh xạ trên máy chủ thử và chạy lại.
- PASS [AC6] E1. Thấy Đang tra…, thử phản hồi thiếu từng trường và cả hai trên giao diện. Có hướng dẫn chọn lại. Khi mô hình trả 503 lúc đang tải, cổng tạm vẫn trả IPA.
- NOT VERIFIED [AC7] E1 một phần. Khi tra, MediaRecorder giả lập vẫn recording, track live, AudioContext chạy, số tin giữ nguyên 2. Trình duyệt chỉ gọi loopback. Chưa kiểm tra mic thật và âm thanh phát từ chính luồng luyện tập.

Hồi quy E3. node --test test_lookup.cjs test_studio_record.cjs đạt 6/6 trên workspace hiện tại. Không chạy RED trên base. Đối chiếu thủ công 7 AC vì thiếu C:/Users/PC/.agents/skills/tools/trace-ac.mjs.

### 5. Tài liệu

Nhật ký tại ../devlog/2026-12-28-selection-lookup.md.

### 6. Còn mở

Đã xác nhận hết hạn 15 giây trong lookup.js. Chưa xác định vì sao cổng 3000 thiếu cả IPA. Cần đo riêng thời gian chờ worker và dịch trên tiến trình phục vụ, rồi thử lại AC1–AC3 và AC7. Không suy ra lỗi mô hình chỉ từ HTTP 200.

Devlog: written docs/devlog/2026-12-28-selection-lookup.md

### 7. Bàn giao

Trở lại bước triển khai. Giữ nguyên server người dùng và các thay đổi Shadowing đang thực hiện song song.
