# Báo cáo triển khai frontend CBMS

**Cập nhật19/11/2026:** Blocker database trong lần triển khai ban đầu đã được xử lý sau phê duyệt: repair đúng history V1/V2, áp dụng V7; backend đã khởi động và8 smoke checks HTTP thật qua. Chưa thử đăng nhập bằng tài khoản thật hay CRUD E2E. Xem [biên bản khôi phục](flyway-startup-repair-plan.md).

Ngày kiểm chứng: **19/11/2026, Asia/Saigon**.

## A. Tổng quan và trạng thái

| Phân loại | Nội dung |
|---|---|
| Hoàn thành phần độc lập và đã kiểm thử | Angular routing/layout/API configuration; API phiên BCrypt/cookie/CSRF; guards/interceptor; logic trạng thái đơn; thống kê theo tháng Việt Nam; upload ảnh/chọn bốn góc/kéo/bàn phím/resize/kiểm tra tứ giác. |
| Đã triển khai, có kiểm thử contract hoặc logic nhưng chưa E2E với DB | Khách hàng/địa chỉ; tạo/chi tiết đơn/rèm; phân công/công việc nhân viên; vật tư/sửa sai tồn/nhà cung cấp/nhập xuất/lịch sử; hóa đơn/yêu cầu; nhân viên/lời mời/roles/permissions; dashboard/thống kê; tra cứu công khai. |
| Blocker thực tế | Backend không khởi động với cấu hình DB hiện có: PostgreSQL trả lỗi **ENOTFOUND, tenant/user không tìm thấy**. Không tạo dữ liệu/tài khoản kiểm thử trong DB hiện hữu. Chưa có public fabric catalog/texture hay quan hệ vải↔Curtain. |
| Hoãn theo yêu cầu | Google Maps: Sắp ra mắt. Renderer Three.js: chưa triển khai, không có hình rèm giả. |
| Chưa kiểm chứng | Browser E2E CRUD có DB, visual toàn bộ màn nội bộ, AXE tự động, tải50 người và NFR thời gian, deployment HTTPS thực tế. Không tuyên bố hoàn thành toàn bộ Definition of Done. |

Backend vẫn `permitAll` theo yêu cầu. Phiên và frontend guards có thật nhưng không thực thi authorization của các API nghiệp vụ.

## B. Kiến trúc

Angular22.1/TypeScript6 strict, standalone lazy feature routes, typed Reactive Forms, Signals và HttpClient/RxJS. Model bám DTO; chỉ adapter HTTP mỏng dùng chung, không generic repository/state framework. API service đặt trong feature; shell công khai/nội bộ tách riêng. Màu/spacing/typography tham chiếu Penpot; chưa có font Inter assets nên dùng fallback khi máy chưa cài.

Dev API ở `src/environments/environment.ts`; production file replacement sang `environment.production.ts`, dùng `/api/v1` qua cùng HTTPS reverse proxy. Route /tracking và /preview công khai, /manage và /employee có session/role guards. Danh tính creator lấy từ session thật. Các request nội bộ xác minh lại phiên; API ngoài base không nhận cookie qua interceptor.

## C. Backend integration

Đã có typed client và UI thực hiện các nhóm khách hàng/địa chỉ, đơn/rèm/phân công, kho/vật tư/nhà cung cấp, hóa đơn/yêu cầu, nhân viên/lời mời/vai trò/quyền và public lookup. Xem bảng endpoint/DTO tại `frontend-implementation.md`; API phiên tại `auth-session-api.md`.

Không đổi backend nghiệp vụ có sẵn, schema/migration hoặc mobile. Chỉ thêm phân hệ auth và cấu hình cookie/CSRF trong SecurityConfig, giữ `permitAll`. Không thêm endpoint thống kê suy đoán; tổng hợp từ toàn bộ danh sách orders/invoices. Price công khai thiếu invoice hiển thị “Chưa được tính”, không thay bằng0. Không gọi API nội bộ để lấp thông tin riêng tư thiếu trong DTO công khai.

Xung đột/giới hạn: backend cấm sửa địa chỉ của cả COMPLETED/CANCELED, chặt hơn câu mô tả SRS; UI tuân backend. Curtain không có loại vải; material không có type/public catalog; không tự phân loại theo tên. Role là tên tự do, chưa có seed chuẩn hay contract permission→chức năng. Phone-only lookup không chứng minh sở hữu số.

## D. Kiểm thử đã thực hiện

| Kiểm tra | Kết quả |
|---|---|
| `npm run build` | Qua bản production ban đầu. |
| `CI=true npm run build -- --output-path=/tmp/cbms-web-production` | Qua bản production cuối, không warning/error budget; initial307.41kB, transfer87.42kB; các feature lazy load. |
| `CI=true npm test -- --watch=false` | **45/45 test,15 file** qua ở integration cuối. |
| `CI=true npm test -- --watch=false --include=src/app/features/inventory/stock.page.spec.ts` | **3/3 test bổ sung** qua sau đó. Chỉ thêm test, không đổi runtime sau production build. Tổng48 test frontend đã thực thi thành công. |
| `./mvnw -q -DskipTests compile` | Backend auth biên dịch qua. |
| `./mvnw -q -Dtest=*Test,!CurtainBusinessEntitiesTest test` | Bộ service/standalone controller không DB qua. |
| `./mvnw -q -Dtest=SessionCookieConfigTest test` | Hai test cookie bổ sung qua. Tổng báo cáo34 suite,449 test,0 fail/error/skip, gồm10 test auth/session/cookie. |
| Prettier trên source/config thay đổi | Qua. Không có ESLint trong cấu hình dự án. |
| Git whitespace/line ending | `git -c core.whitespace=cr-at-eol diff --check` qua; giữ CRLF của SecurityConfig gốc. |
| Bảo toàn công việc sẵn có | SHA256 các file modified/untracked ban đầu ngoài frontend không thay đổi; không sửa migration. Artifacts `.angular`/`dist` được trả về trạng thái ban đầu. |

Các test frontend quan trọng: CSRF→login, cookie restore/401/network/logout failure; role/guards và returnURL; cookie không đi tới host ngoài; address edit giữ tọa độ/new address không invent tọa độ; tạo đơn với creator từ phiên/địa chỉ active/nhiều rèm; chặn zero dimensions/inactive address; order transitions và worker assignments; metadata vật tư không overwrite quantity cũ; nhập/xuất đúng order và reload; yêu cầu hóa đơn trước issuance; customPrice không gửi đồng thời discount; public phone trong body/pagination/errors; tứ giác/bounds/resize; thống kê timezone và dedupe nhân viên.

Test doubles/fixtures chỉ trong `.spec.ts` và `testing/fixtures.ts`, không dùng làm backend runtime. Các test này không chứng minh giao dịch/row-lock thực tế trên PostgreSQL.

Kiểm tra browser thực tại1440×900 và390×844: tra cứu validation/lỗi kết nối, login validation/mobile, guard khi không kết nối phiên, upload PNG kiểm thử cục bộ, bốn góc/polygon, kéo tạo vùng giao nhau bị vô hiệu xác nhận, điều chỉnh bàn phím, giữ tọa độ khi resize và xác nhận vùng. Không thấy horizontal overflow trên màn ảnh mobile được kiểm tra; console không có lỗi JS trong luồng UI độc lập đã xem. Đã sửa tiêu đề brand login thiếu tương phản. Đối chiếu design bằng MCP text/geometry đủ32 board và hình export tiêu biểu; không tuyên bố pixel-perfect toàn bộ32 màn.

Ảnh kiểm chứng dùng **fixture hình học tổng hợp**, không phải render rèm: `preview-desktop.jpg`, `login-mobile.jpg` trong thư mục visualization của chat.

Lần chạy backend phục vụ kiểm tra kết nối dùng rõ `--spring.flyway.enabled=false --spring.jpa.hibernate.ddl-auto=none --spring.sql.init.mode=never --server.address=127.0.0.1`. Đã kiểm tra không có startup seed runner. Backend thất bại tại kết nối PostgreSQL; không có migration/DDL/init SQL được áp dụng. Không thay credential để lách lỗi.

Gemini đã được thử cho hai checkpoint, đều timeout và không tạo file theo phạm vi giao. Các thay đổi trong báo cáo audit trùng với công việc primary đang thực hiện; đã kiểm tra, không nhận chúng là kết quả Gemini. Phần còn lại triển khai/rà soát trực tiếp.

## E. Hướng dẫn chạy và follow-up

Xem `cbms-web/README.md`: Node26.8.1/npm12.0.2 đã kiểm chứng; `npm ci`, `npm start`, `npm run build`. Backend Java21. Frontend dev tại localhost:4200, backend mặc địnhlocalhost:8080. Production dùng cùng HTTPS origin/proxy, backend `CBMS_SESSION_SECURE_COOKIE=true`. Không cần Maps key hiện tại.

Cần sửa cấu hình PostgreSQL tenant/user trong môi trường backend và xác nhận migration hiện hữu đã được duyệt/áp dụng trước khi chạy bình thường; sau đó thực hiện E2E tạo khách→địa chỉ→đơn→phân công→may→lắp→kho→yêu cầu/lập hóa đơn. Không cần migration mới cho frontend/auth. Hoàn thiện server authorization theo kế hoạch riêng của người dùng, public fabric catalog/asset contract rồi nối phần chọn vải/renderer về sau.

## F. Kết luận nghiệm thu

Source frontend và API phiên đã triển khai; build/unit/contract tests và tương tác ảnh/browser độc lập có bằng chứng. Nghiệp vụ với database thật và toàn bộ visual nội bộ còn chưa nghiệm thu do blocker kết nối. Không đưa tỷ lệ hoàn thành ước lượng và không coi build qua là toàn bộ feature đã hoàn tất.
