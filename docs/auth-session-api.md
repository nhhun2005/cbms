# Xác thực phiên CBMS

API bổ sung theo yêu cầu trong chat; không thay schema, không thêm dependency. Authorization của các API nghiệp vụ vẫn `permitAll` theo chỉ thị của người dùng.

| Method | Endpoint | Contract |
|---|---|---|
| GET | `/api/v1/auth/csrf` | Envelope `{data:{token,headerName},message}`, cookie `XSRF-TOKEN`. |
| POST | `/api/v1/auth/login` | JSON `{phone,password}`, header CSRF nhận từ bước trên, cookie credentials. Trả `SessionUserResponse`. |
| GET | `/api/v1/auth/me` | Phiên hợp lệ trả user hiện tại; không có phiên/nghỉ việc/đã xóa trả401. |
| POST | `/api/v1/auth/logout` | Header CSRF, vô hiệu phiên; gọi lại vẫn an toàn. |

User trả về `id,name,phone,status,roles,permissions`; không trả password/hash. Login kiểm tra BCrypt của tài khoản đang WORKING, thông báo chung cho số không tồn tại/mật khẩu sai/nghỉ việc. Session ID được đổi khi đăng nhập, giữ trong cookie HttpOnly, SameSite=Lax, không dùng URL tracking; hết hạn sau30phút không hoạt động. Mỗi lần gọi me đọc lại trạng thái/role/permission trong database.

Frontend lấy token CSRF vào memory qua `/auth/csrf`, truyền header cho login/logout kể cả khi URL API khác origin. Không lưu access token, password hoặc phone tra cứu vào localStorage/sessionStorage. Interceptor chỉ gửi cookie tới API base đã cấu hình; xác minh lại phiên trước request nội bộ và chuyển về login khi xác nhận401. Lời mời verify/accept và tra cứu public không cần phiên nội bộ.

Development: localhost:4200→localhost:8080, CORS hiện có hỗ trợ credentials. Production: HTTPS cùng site qua reverse proxy, đặt `CBMS_SESSION_SECURE_COOKIE=true`. Session lưu trong bộ nhớ server, mất khi restart; chưa có shared session cho nhiều instance. Không thêm refresh token/OTP.

CSRF được yêu cầu cho login/logout; các API nghiệp vụ cũ vẫn giữ trạng thái mở và không có CSRF/authorization server theo yêu cầu. Không coi guards hay quản lý danh mục quyền ở frontend là bảo vệ API. Cần hoàn thiện kiểm soát truy cập/rate limiting trước khi triển khai ra Internet.

Kiểm thử: `SessionAuthServiceTest`, `SessionAuthControllerTest` (MockMvc với Spring Security filter chain, không load Boot/JPA), `SessionCookieConfigTest`. Bao gồm BCrypt, generic credential errors, inactive/deleted accounts, CSRF, xoay sessionID, me/logout, cookie attributes và giữ nguyên permitAll. Không cần database.
