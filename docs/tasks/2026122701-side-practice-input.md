# Ô nhập từ muốn luyện nằm bên cạnh, luôn trong tầm tay

- **Mã task:** 2026122701
- **Status:** PLANNED
- **Risk:** LOW — chỉ CSS trong một trang, lỗi thấy ngay, revert được. Vẫn chờ duyệt vì `.ai/CONTEXT.md` § 1.
- **Class:** SOFT
- **AI-OS:** 1.4.0

## 1. Yêu cầu

Hội thoại dài thì ô nhập từ muốn luyện trôi lên đầu trang. Đưa nó sang một bên để dùng được ngay, không phải kéo lên.

- AC1. Nếu cửa sổ rộng từ 920 px và hội thoại dài, khi cuộn tới bất kỳ đâu, thì ô nhập từ vẫn hiện ở bên phải, không che hội thoại.
- AC2. Nếu cửa sổ hẹp hơn 920 px và chưa mở khung luyện, khi cuộn, thì ô nhập từ dính ở mép trên, không làm tràn ngang.
- AC3. Nếu đang ở cuối hội thoại, khi nhập từ và bấm "Luyện", thì khung luyện mở như trước.
- AC4. Nếu chọn ngôn ngữ không luyện được, thì ô nhập từ vẫn ẩn.

## 2. Đã đọc

- Cổng cấu trúc: đủ. Không có invariant, quyết định khóa hay ranh giới nào được khai báo.
- `public/index.html`: khối `#drillControls` (công tắc "Luyện từ sai" và `#drillForm`) nằm trên đầu trang; `body` là một cột rộng 600 px ở giữa; khi có `body.drilling`, dòng trạng thái dính ở mép trên; `#composer` dính ở mép dưới.
- 2026122502 (VERIFIED) đã tạo ô này. Các task còn IMPLEMENTED/REVIEWED cũng sửa trang này, nhưng đã merge; không có việc nào đang sửa dở.

## 3. Ảnh hưởng

Bố cục trang. Không đổi JavaScript, API hay khung luyện.

## 4. Kế hoạch

1. `public/index.html`, CSS cho `#drillControls`:
   - Từ 920 px: thẻ rộng 240 px, `position: fixed` bên phải cột hội thoại; ô nhập và nút xếp dọc. Cột hội thoại dịch trái khi cửa sổ không đủ chỗ cho cả hai.
   - Dưới 920 px: `position: sticky` ở mép trên; khi đang luyện thì thôi dính, nhường chỗ cho dòng trạng thái.
   - Công tắc "Luyện từ sai" đi cùng ô nhập, vì cùng một khối.
2. Reuse: giữ nguyên HTML và mã xử lý hiện có, chỉ thêm CSS.
3. Kiểm tra: chạy app, mở trong trình duyệt ở 1440, 960 và 375 px với hội thoại dài; cuộn, nhập từ, đổi ngôn ngữ. Dự án chưa có test tự động.
