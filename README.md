# J-HUSH Bio V4.5 — Three Layer Motion

Chỉ nhập 3 ảnh đã tách: nền xa kín, hiệu ứng giữa và nhân vật gần có alpha. Cùng kích thước và tọa độ. Không còn AI, worker, tự phân vùng hay cọ sửa. Nền AI cũ hiển thị ảnh tĩnh cho đến khi nhập 3 lớp mới.

Sao lưu repository trước khi cập nhật. Giải nén ZIP, thay các tệp cùng tên ở thư mục gốc GitHub Pages; xóa motion-ai-core.js và motion-ai-worker.js cũ trên GitHub. Giữ nguyên cấu hình Firebase hiện tại nếu đã chỉnh riêng. Commit và đợi Pages triển khai. Mở trang chỉnh sửa, Nền trang, Nền 3D, chọn 3 ảnh, Ghép & xem thử, Thử nghiêng, Áp dụng & lưu. Kiểm tra trạng thái lưu Firebase. Trang motion-test.html kiểm tra riêng không cần Firebase.

Ảnh được nén WebP để phù hợp giới hạn tài liệu Firestore; có thể giảm kích thước. Không sửa mặt nạ, không phục hồi nền. Bóng tạo trước từ alpha. Chất lượng texture cố định trong chuyển động. Mục tiêu 60 FPS, không bảo đảm mọi thiết bị.

Kiểm thử Chromium headless với ảnh Gojo/Geto: nhập thành công, 3 lớp + bóng, không có pageerror trong thử 5 giây, không đổi texture, khoảng 52.5 callback/giây. Chưa xác minh đăng nhập/lưu Firebase thật, cảm biến điện thoại hoặc chất lượng viền bằng quan sát trực tiếp.
