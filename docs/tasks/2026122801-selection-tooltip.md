# Tra nghĩa và IPA khi bôi đen từ hoặc cụm từ

- **Mã task:** 2026122801
- **Status:** PLANNED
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

## 7. Review

## 8. Xác minh
