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

Mở http://localhost:4200 hoặc http://127.0.0.1:4200. Angular dev server chuyển tiếp `/api/**` đến backend ở `http://127.0.0.1:8080` theo `proxy.conf.json`. Trình duyệt gửi API cùng origin với trang web để cookie phiên và CSRF hoạt động với cả hai hostname. Khởi động lại `npm start` sau khi đổi cấu hình proxy.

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

## Chi tiết đơn hàng

Khi đổi công việc, màn hình giữ nhân viên đang chọn và chặn phân công nếu nhân viên thiếu vai trò tương ứng. Người quản lý có quyền đọc và xuất kho có thể chọn vật tư và số lượng ngay trên đơn đang xử lý. Đơn đã hoàn thành hoặc đã hủy không cho phép xuất kho. Xác nhận xuất kho sẽ trừ tồn và ghi giao dịch cho đơn đang mở.

Mục **Vật tư đã xuất** lấy dữ liệu từ `GET /api/v1/stock-movements/orders/{orderId}/materials`. Người quản lý có quyền đọc đơn hàng và kho có thể xem tổng số lượng theo từng vật tư, kể cả khi đơn đã hoàn thành. Phiếu xuất đã hủy không được tính. Đơn đã hủy được hoàn kho nên không hiển thị mục này.

## Lập hóa đơn

Chọn đơn hoàn thành hoặc mở từ chi tiết đơn hàng để hiện biểu mẫu ngay dưới ô chọn đơn. Chỉ khi bấm **Xác nhận hóa đơn** và đồng ý trong hộp thoại thì hệ thống mới gửi yêu cầu tạo hóa đơn.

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

- Địa chỉ khách hàng gồm loại địa chỉ và nội dung từ 1 đến 255 ký tự.
- Xem thử rèm 3D tại `/preview`. Ảnh JPG, PNG và WebP hỗ trợ tối đa 10 MB và 40 MP. Chọn bốn góc theo thứ tự trên trái, trên phải, dưới phải và dưới trái. Trên trình duyệt hỗ trợ WebGL 2, khu vực xem thử cho phép chỉnh chiều rộng, chiều cao và vị trí rèm. Ảnh chỉ được giữ trong bộ nhớ của trang và được giải phóng khi rời đi.
- Three.js tải khi xác nhận vùng chọn. Renderer chiếu mô hình GLB lên một texture trong suốt và dùng homography để ghép khớp với tứ giác trên ảnh. `public/models/curtain-default.glb` là mô hình hai tấm rèm nguyên bản của dự án với vật liệu PBR và trục Y hướng lên, mặt trước theo +Z.
- Sau khi render, kéo bốn góc hoặc dùng phím mũi tên để chỉnh trực tiếp. Có thể ẩn các góc khi xem. Tìm mẫu theo một phần mã vải, không phân biệt hoa thường. Thêm ảnh JPG, JPEG, PNG hoặc WebP vào `../assets/material/` với tên file là mã duy nhất. Chạy lại `npm start` hoặc `npm run build` để cập nhật danh sách từ tên file. Angular sao chép ảnh khi build. Ảnh dùng cho cả màu và độ nổi của vân vải.
- Phone-only public lookup chưa xác minh sở hữu số/OTP/rate limit. UI chỉ hiển thị DTO công khai, không lấy tên/địa chỉ nội bộ theo dữ liệu mẫu Penpot.
- Dashboard/thống kê tổng hợp từ danh sách đầy đủ thật, chưa có endpoint thống kê riêng; chưa kiểm thử tải50 người/NFR thời gian.
- Chưa có local font Inter/Inter Tight assets; CSS dùng fallback hệ thống khi không cài font.

Xem [bản đồ API và quyết định triển khai](../docs/frontend-implementation.md), [tham chiếu Penpot](../docs/penpot-reference.md) và [kết quả kiểm chứng](../docs/frontend-validation.md).
