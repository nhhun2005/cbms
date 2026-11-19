# CBMS Web

**Cập nhật19/11/2026:** Blocker database trong lần triển khai ban đầu đã được xử lý sau phê duyệt: repair đúng history V1/V2, áp dụng V7; backend đã khởi động và8 smoke checks HTTP thật qua. Chưa thử đăng nhập bằng tài khoản thật hay CRUD E2E. Xem [biên bản khôi phục](../docs/flyway-startup-repair-plan.md).

Frontend Angular 22.1 cho hệ thống quản lý kinh doanh rèm cửa. Các page nghiệp vụ dùng HttpClient với backend thật; không có mock API hoặc dữ liệu demo trong ứng dụng.

## Môi trường và chạy development

Node hỗ trợ theo Angular đã cài: `^22.22.3 || ^24.15.0 || >=26.0.0`. Đã kiểm chứng bằng Node26.8.1/npm12.0.2; backend Java21.

```bash
cd cbms-web
npm ci
npm start
```

Mở http://localhost:4200. Development API URL nằm tại `src/environments/environment.ts`, mặc định `http://localhost:8080/api/v1`. Dùng cùng hostname localhost cho frontend/backend để cookie SameSite hoạt động đúng. Backend CORS hiện hỗ trợ localhost/127.0.0.1:4200.

## Backend và phiên đăng nhập

API phiên: GET `/auth/csrf`, POST `/auth/login`, GET `/auth/me`, POST `/auth/logout` trong tiền tố `/api/v1`. Cookie HttpOnly, SameSite=Lax; không lưu JWT/token trong localStorage. Chi tiết ở [hợp đồng phiên](../docs/auth-session-api.md).

Chỉ khởi động backend trên database đã được chuẩn bị và các migration hiện có đã được duyệt. Không có migration mới trong frontend/session task. Lần kiểm chứng không thay database dùng:

```bash
cd cbms-backend
./mvnw spring-boot:run '-Dspring-boot.run.arguments=--spring.flyway.enabled=false --spring.jpa.hibernate.ddl-auto=none --spring.sql.init.mode=never --server.address=127.0.0.1'
```

Lần thử hiện tại bị PostgreSQL từ chối tenant/user của cấu hình kết nối, nên chưa xác minh E2E có DB. Cần sửa cấu hình kết nối trong môi trường của bạn; không đưa credential vào frontend. Tài khoản dùng được phải WORKING và có mật khẩu BCrypt. Chưa tạo tài khoản hay dữ liệu kiểm thử trong DB hiện hữu.

Theo yêu cầu, backend vẫn `permitAll` cho API nghiệp vụ. Guards/sidebar chỉ kiểm soát trải nghiệm UI. Role tên tự do được ánh xạ trong `features/auth/access-policy.ts` từ OWNER/SHOP_OWNER, RECEPTIONIST, SEWER, INSTALLER và tên tiếng Việt tương ứng SRS. Role lạ chỉ vào trang tài khoản, không mặc định quyền chủ cửa hàng. Danh mục permission quản lý được nhưng chưa có hợp đồng thực thi permission→chức năng từ backend.

## Cấu trúc

- `src/app/core`: types/envelope/error/API interceptor.
- `src/app/features`: auth, customers, orders, assignments, inventory, suppliers, invoices, employees, access-control, dashboard, statistics, public-order-tracking, curtain-preview; mỗi feature có API/page riêng.
- `src/app/layouts`: shell nội bộ và công khai.
- `src/app/shared`: xác nhận bằng dialog, status badge, validators.

Routes chính: `/tracking`, `/preview`, `/login`, `/set-password?token=...`; `/manage/*` cho nội bộ, `/employee/work` cho thợ may/lắp đặt. Routes lớn lazy load; Forms typed Reactive Forms, UI state Signals, API HttpClient/RxJS.

## Build và kiểm thử

```bash
npm run build
npm test -- --watch=false
```

Production tự thay environment sang `src/environments/environment.production.ts`, API mặc định `/api/v1`; phục vụ frontend và proxy API cùng HTTPS origin, fallback SPA về index.html. Đặt `CBMS_SESSION_SECURE_COOKIE=true` ở backend production. Không hardcode key/secret vào source.

Để không ghi đè các build artifacts cũ đang được Git theo dõi trong repository:

```bash
CI=true npm run build -- --output-path=/tmp/cbms-web-production
CI=true npm test -- --watch=false
```

Không có ESLint trong dự án; dùng Angular strict compilation, Vitest và Prettier cho phần source thay đổi. Test fixtures chỉ được import từ `.spec.ts`, không dùng trong runtime.

## Giới hạn đã xác định

- Google Maps: **Sắp ra mắt**, không yêu cầu key, không script/marker giả. Sửa địa chỉ giữ nguyên tọa độ có sẵn.
- Three.js: hoãn theo yêu cầu. Upload JPG/PNG/WebP tối đa10MB/40MP, chọn/kéo bốn góc, polygon, kiểm tra vùng và tọa độ chuẩn hóa đã có. `PreviewState.selection()` là điểm nối renderer sau này; ảnh giữ trong memory, không upload/lưu khi chưa có API.
- Chưa có public fabric catalog/texture hay liên kết vải với Curtain. Không gọi API kho nội bộ để lộ tồn/giá cho khách. Chọn vải/renderer được ghi rõ chưa hỗ trợ.
- Phone-only public lookup chưa xác minh sở hữu số/OTP/rate limit. UI chỉ hiển thị DTO công khai, không lấy tên/địa chỉ nội bộ theo dữ liệu mẫu Penpot.
- Dashboard/thống kê tổng hợp từ danh sách đầy đủ thật, chưa có endpoint thống kê riêng; chưa kiểm thử tải50 người/NFR thời gian.
- Chưa có local font Inter/Inter Tight assets; CSS dùng fallback hệ thống khi không cài font.

Xem [bản đồ API và quyết định triển khai](../docs/frontend-implementation.md), [tham chiếu Penpot](../docs/penpot-reference.md) và [kết quả kiểm chứng](../docs/frontend-validation.md).
