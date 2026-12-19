# J-HUSH Bio V4.7

Xem **HUONG_DAN_CAP_NHAT.txt** để cập nhật từ V4.6. Chọn **Màn chào** trong trang sửa hoặc truy cập trực tiếp `edit.html#man-chao` sau khi triển khai.

## Màn chào

- Mặc định hiện khi mở trang. Tên shop lấy từ trang bio khi chưa đặt tên riêng. Lời mời mặc định là “Chạm để tiếp tục”. Toàn bộ màn hình là một nút. Khách dùng bàn phím có thể nhấn Enter hoặc phím cách.
- Video nền mặc định phát lặp, tắt tiếng, dùng đường dẫn [video.mp4 của kho N-n-ng](https://huyvu201226-commits.github.io/N-n-ng/video.mp4). Trang vẫn hoạt động nếu không phát được video. Chỉ nên dùng tệp công khai mà bạn có quyền sử dụng.
- Trong trang sửa, tên shop, lời mời, nền, màu, độ tối, tâm ảnh, hiệu ứng và tùy chọn cảm biến nằm trong trường `welcome` của tài liệu `site/data`. Khi bấm lưu, trình sửa gửi cấu hình này theo cơ chế ghi từng trường hiện có. Dữ liệu video nằm trên máy chủ chứa tệp. Phiên xem thử không xin quyền cảm biến hay ghi cấu hình.
- Màn chào chỉ xuất hiện ở lần hiển thị dữ liệu đầu tiên của mỗi lượt tải. Cập nhật Firebase trong cùng lượt xem, đóng đánh giá hoặc quay về từ liên kết đã mở sẽ không dựng lại màn chào nếu trình duyệt vẫn giữ trang.
- Cú chạm trên màn chào có thể mở yêu cầu cấp quyền khi nền 3 lớp đang bật và trình duyệt yêu cầu thao tác. Cảm biến đã phát dữ liệu thì bỏ qua yêu cầu. Khách luôn vào được trang dù quyền bị từ chối hay đang chờ phản hồi. Trang không thể tự xác nhận thay người xem.
- Chế độ Giảm chuyển động tắt hoạt ảnh mở đầu và bỏ qua video, GIF và yêu cầu cảm biến khi chạm. Các ảnh tĩnh vẫn hiển thị. Nếu tắt màn chào hoặc tính năng xin quyền, trang giữ cách điều khiển nghiêng của V4.6.

## Cách hoạt động

- Nền chạy theo một quỹ đạo khép kín bằng CSS ngay khi ảnh sẵn sàng. Ba lớp dùng chung thời gian và các biên độ khác nhau. Bộ xử lý JavaScript chỉ chạy vòng lặp khung hình khi cần làm mượt chuyển động do thao tác.
- Cảm biến là tùy chọn. Không gọi hộp xin quyền khi khởi động. Khi cần xin quyền, trang dùng cú chạm thật trên màn chào hoặc nút bật nghiêng nếu đã tắt tính năng này. Không chặn cuộn, liên kết hay thao tác trên nút.
- Khi chế độ giảm chuyển động đang bật, người xem có thể chủ động phát nền. Trang tạm dừng khi bị ẩn hoặc khi đang xem đánh giá.
- Hiện ảnh ghép trước, thay cả ba lớp trong một lần sau khi đọc thành công. Lỗi ảnh lớp dùng lại ảnh ghép. Khi không tải được motion.js, CSS vẫn có thể chuyển động ảnh ghép nếu style.css và dữ liệu trang đã tải.
- Chế độ toàn cảnh đặt ảnh ngang ở đầu trang dọc rồi hiển thị thẻ bio bên dưới. Chế độ này mặc định bật cho bộ ảnh mới có tỷ lệ ngang từ 1,3 trở lên. Bố cục đã lưu từ V4.5 được giữ cho tới khi bạn chọn thay đổi.
- Phần nhận diện, phân đoạn và tự vẽ viền không có trong gói. Nếu ảnh nền chứa bản sao nhân vật hoặc nét cắt lệch, cần sửa tệp nguồn.

## Tệp và dữ liệu

| Thành phần | Vai trò |
| --- | --- |
| index.html, view.js | Trang khách, nhận cập nhật đang lưu |
| edit.html, edit.js | Đăng nhập, chỉnh trang, ghép lớp và lưu |
| welcome.js, welcome.css | Màn chào và chuyển tiếp quyền cảm biến cho nền 3 lớp |
| welcome-editor.js, welcome-editor.css | Bản nháp, chọn nền GitHub, xem trước và lưu |
| common.js, style.css | Bố cục, nền, nạp mô-đun và chuyển động CSS |
| motion.js | Nén ảnh trong trang sửa, ghép lớp, tạo bóng và nhận thao tác |
| motion-test.html, motion-test.js | Bản thử cục bộ có cảnh minh họa, không dùng mạng |
| reviews.js, reviews-admin.js, reviews.css | Đánh giá và quản lý đánh giá giữ từ V4.5 |
| firebase-config.js | Cấu hình dự án gốc |
| migrate.html | Công cụ chuyển dữ liệu cũ, không dùng để nâng cấp lần này |

Trang chính đọc tài liệu site/data. Ba ảnh nằm trong stageBgMotion.cutLayers, ảnh ghép dự phòng nằm trong stageBgImage. Trình sửa kiểm tra dung lượng trước khi ghi. Khi nhập, kích thước cạnh dài tối đa 1600 px và có thể giảm thêm. Nền và ảnh ghép được nén JPEG. Hai lớp trong suốt dùng WebP hoặc PNG tùy trình duyệt. Giữ các tệp gốc để chỉnh sửa lại sau này.

Bản dành cho khách không ghi dữ liệu chuyển động. Tệp xem thử ảnh cá nhân nằm ngoài gói triển khai.

## Ghi chú tương thích

Kết quả kiểm tra có trong **KET_QUA_KIEM_TRA.txt**. Tốc độ hiển thị phụ thuộc thiết bị. Trình duyệt có thể hạn chế cảm biến hoặc dừng hoạt ảnh trong tab ẩn. Xem [quyền cảm biến trên MDN](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static) và [tùy chọn giảm chuyển động](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion).
