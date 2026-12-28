# Giữ giọng người học trong bản thu "Nói đuổi"

- **Mã task:** 2026122802
- **Status:** PLANNED
- **Risk:** MEDIUM — sửa nhỏ, dễ hoàn tác, nhưng nằm trong luồng thu và phát đồng thời của task 2026122702 (HIGH). Lỗi chỉ lộ ra khi dùng micro thật.
- **Class:** SOFT — cách mở micro của một chế độ. Bản thu vẫn chỉ nằm trong trình duyệt.
- **AI-OS:** 1.4.0
- **Cơ sở:** main tại 72e08f3, 2026-12-28. Người học đã chọn cách 1 sau chẩn đoán cùng ngày.

## 1. Yêu cầu

Khi "Nói đuổi", người học nói cùng lúc với mẫu rồi nghe lại. Hiện bản thu mất gần hết giọng. Cần tắt khử vang và khử ồn của trình duyệt, chỉ cho chế độ này, để nghe lại được trọn giọng mình khi đeo tai nghe.

### Tiêu chí nghiệm thu

- AC1. Nếu đeo tai nghe và nói trọn câu cùng lúc với mẫu, khi nghe lại bản thu "Nói đuổi", thì nghe được giọng mình liên tục từ đầu đến cuối câu, không còn đoạn bị cắt thành im lặng.
- AC2. Nếu bấm "Nói đuổi", khi trang mở micro, thì yêu cầu gửi đi có echoCancellation và noiseSuppression đều là false.
- AC3. Nếu bấm "Đọc sau mẫu" hoặc phần tự trả lời, khi trang mở micro, thì yêu cầu gửi đi vẫn đúng như trước (chỉ có echoCancellation là true).
- AC4. Nếu "Nói đuổi" bằng loa ngoài, khi thu xong, thì bản thu có thể lẫn tiếng mẫu nhưng không được chấm điểm, và vẫn hiện hướng dẫn đeo tai nghe.
- AC5. Nếu bấm "Dừng thu" hoặc "Hủy lượt" khi đang nói đuổi, thì mẫu dừng khi hủy, micro được tắt và lượt sau dùng được như trước.

## 2. Đã đọc và đối chiếu

- Kiểm tra cấu trúc dự án: đủ.
- public/studio.js:210–221 (microphone, nơi duy nhất trong studio.js gọi getUserMedia), 223–255 (record), 257–265 (play), 284–323 (practice, kết thúc sớm ở 304 với nói đuổi).
- public/index.html:417–420: nút "Nói đuổi" và câu "Nên dùng tai nghe".
- test_studio_record.cjs: getUserMedia giả hiện không ghi lại tham số.
- docs/tasks/2026122702-technical-english-shadowing.md, AC7 (bản thu phải giữ phần nói chồng lên mẫu) và AC16. Task này sửa chỗ AC7 chưa đạt trên máy thật.
- .ai/INVARIANTS.md:8 và .ai/DECISIONS.md:8: chưa khóa mục nào. .ai/SYSTEM_MAP.md mục Technical English practice: bản thu nói đuổi ở lại trình duyệt.
- Việc đang dở: task 2026122801 (REVIEWED, chưa commit) sửa public/index.html, server.js, speech_worker.py và thêm lookup.js. Không trùng tệp với kế hoạch này.

## 3. Đã biết, suy luận và chưa rõ

- KNOWN — trong video của người học ngày 2026-12-28, lúc thu mẫu phát đủ câu. Lúc nghe lại chỉ còn các mẩu 0,2–0,7 giây, xen giữa là khoảng im khoảng −97 dB.
- KNOWN — "Đọc sau mẫu" mở micro cùng cấu hình và cho bản thu rõ. Khác biệt chính là lúc đó mẫu đã phát xong.
- INFERRED — khử vang xóa giọng người học khi hai tiếng chồng nhau. Căn cứ là hai điều trên.
- Chưa tái hiện được: Chrome headless tắt tiếng với micro giả không ra lỗi khi bật khử vang. Có thể vì tắt tiếng làm khử vang không có tín hiệu để so.
- KNOWN — trong phép thử đó, tắt khử vang làm Chrome tắt luôn tự chỉnh âm lượng, bản thu nhỏ hơn khoảng 10 dB.
- UNKNOWN — người học dùng tai nghe hay loa trong video, và bản thu có đủ to trên micro thật hay không. AC1 sẽ trả lời.

## 4. Ảnh hưởng

Chỉ cấu hình micro của "Nói đuổi". Đánh đổi: dùng loa ngoài thì bản thu lẫn tiếng mẫu, có thêm tiếng ồn nền và có thể nhỏ hơn. Không đổi hội thoại, Drill, máy chủ hay cách chấm. Cần kiểm tra lại dừng, hủy, và "Đọc sau mẫu" ngay sau "Nói đuổi".

## 5. Kế hoạch triển khai

1. test_studio_record.cjs: ghi lại tham số getUserMedia, thêm ca cho nói đuổi, đọc sau mẫu và tự trả lời. Chạy trước khi sửa, ca nói đuổi phải trượt.
2. public/studio.js: microphone nhận thêm thông tin chế độ. Nói đuổi xin { echoCancellation: false, noiseSuppression: false }, các chế độ khác giữ nguyên { echoCancellation: true }. practice truyền chế độ vào.
3. .ai/SYSTEM_MAP.md: thêm một câu về khác biệt này.

**Dùng lại:** hàm microphone hiện có, không thêm đường mở micro mới. Không sửa public/index.html vì đã có câu nhắc đeo tai nghe.

**Phương án đã loại**

- Thêm nút chọn tai nghe hoặc loa ngoài: thêm một lựa chọn mà dùng loa vẫn có thể bị cắt tiếng. Xem lại nếu người học cần dùng loa.
- Chỉ tắt khử vang, giữ khử ồn: khử ồn cũng có thể cắt giọng khi có tiếng khác, và lượt này không cần micro sạch vì không chấm.

**Cách xác minh**

- AC2, AC3: node --test test_studio_record.cjs, trượt trước và đạt sau khi sửa.
- AC1: người học đeo tai nghe thu một câu trước và một câu sau khi sửa, cùng câu và cùng micro, rồi so độ to theo thời gian. Người học chỉ cần cho biết có nghe đủ câu không.
- AC4, AC5: thử tay trên trình duyệt, một lượt loa ngoài, một lượt dừng, một lượt hủy.
- Nếu AC1 vẫn bị cắt tiếng thì suy luận ở mục 3 sai: dừng lại, quay về chẩn đoán, không vá thêm.
- Nếu đủ câu nhưng quá nhỏ: báo lại để quyết định có bật autoGainControl không.
