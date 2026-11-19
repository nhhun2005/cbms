# Frontend CBMS — triển khai và tích hợp

**Cập nhật19/11/2026:** Blocker database trong lần triển khai ban đầu đã được xử lý sau phê duyệt: repair đúng history V1/V2, áp dụng V7; backend đã khởi động và8 smoke checks HTTP thật qua. Chưa thử đăng nhập bằng tài khoản thật hay CRUD E2E. Xem [biên bản khôi phục](flyway-startup-repair-plan.md).

Nguồn: `SRS_updated.docx`, `SRS.md`, controller/DTO/service hiện tại, đủ32 board Penpot qua MCP. Chỉ thị mới: Maps Sắp ra mắt; Three.js hoãn; thêm login/logout backend nhưng giữ permitAll. Không thay đổi schema/migration hay các thay đổi backend có sẵn.

## Kế hoạch

Contract/design tokens/phiên → khách hàng/địa chỉ → đơn/rèm/phân công → nhân viên → kho/nhà cung cấp → hóa đơn → dashboard/thống kê → công khai/chọn ảnh → QA.

Angular22.1/TS6 strict, standalone lazy routes, Signals, typed Reactive Forms, HttpClient/RxJS. `core`: envelope/model/error/interceptor; `features`: page/API nghiệp vụ; `layouts`: shell; `shared`: badge/xác nhận. API URL một chỗ trong environment. Không mock trong ứng dụng.

## API, tiền tố `/api/v1`

| Nhóm | Endpoint | Lưu ý |
|---|---|---|
| Phiên mới | GET `/auth/csrf`, POST `/auth/login`, GET `/auth/me`, POST `/auth/logout` | BCrypt, WORKING, session30phút, HttpOnly, CSRF login/logout. |
| Khách hàng | GET/POST `/customers`; GET/PUT/DELETE `/{id}` | tên2–100; phone `0[0-9]{9}`; GET trả mảng. |
| Địa chỉ | POST `/customers/{id}/addresses`; PUT/DELETE `/{addressId}`; PATCH `/{addressId}/enable\|disable` | RESIDENTIAL/OFFICE, address1–255; cặp lat/lng tùy chọn đã có. |
| Đơn | GET/POST `/orders`; GET/DELETE `/{id}`; PATCH `/{id}/status`; PUT `/{id}/address` | lọc status/customerId/userId; tạo cần customerId/customerAddressId/creatorUserId/curtains. |
| Rèm | POST `/curtains`; GET/PUT/DELETE `/{id}`; GET `/curtains/order/{orderId}` | width/height >0; chỉ sửa ORDERED; không có liên kết vải. |
| Phân công | GET/POST `/orders/{id}/assignments`; DELETE `/{assignmentId}`; GET `/orders/assignments/user/{userId}` | SEWER/INSTALLER; không thêm/gỡ CREATOR; WORKING. |
| Vật tư | GET/POST `/materials`; GET/PUT/DELETE `/{id}` | name/description/unit/quantity/price/imageUrl, không upload tệp. |
| Nhà cung cấp | GET/POST `/suppliers`; GET/PUT/DELETE `/{id}` | name/contact, email hoặc phone. |
| Kho | POST `/stock-movements/in\|out`; GET `/stock-movements/history`; DELETE `/{id}` | IN supplier tùy backend, SRS chọn nhà cung cấp; OUT bắt buộc orderId; lọc type/materialId/supplierId/from/to Instant. |
| Hóa đơn | GET/POST `/invoices`; POST `/custom-price`; GET/PUT `/{id}`; GET/PUT `/order/{id}`; GET `/customer/{id}` | COMPLETED và có yêu cầu để lập; discount %, taxRate phân số; backend tính tiền. |
| Yêu cầu | GET `/invoice-requests?page&size` | data là Spring Page. |
| Công khai | POST `/public/orders/lookup?page&size`; POST `/{id}/lookup`; POST `/{id}/invoice-request`; POST `/{id}/invoice-request/lookup` | body phone, chỉ memory; không dùng API nội bộ lấy thêm dữ liệu cá nhân. |
| Nhân viên | GET `/users`; GET/PATCH/DELETE `/{id}`; PATCH `/{id}/enable\|disable`; GET/POST `/{id}/roles`; POST/DELETE `/{id}/roles/{roleId}` | roles là tên hoặc null; đổi tên cần password tài khoản đích. |
| Lời mời | POST `/invitations`; GET `/verify?token`; POST `/accept` | verify chỉ name/phone/expiresAt. |
| Vai trò/quyền | GET/POST `/roles`; GET/DELETE `/{id}`; GET/POST `/{id}/permissions`; POST/DELETE `/{id}/permissions/{permissionId}`; GET/POST `/permissions`; GET/DELETE `/{id}` | POST gán bổ sung, không thay toàn bộ liên kết. |
| Thống kê | GET `/orders` và `/invoices` | không endpoint riêng; tổng hợp toàn bộ dữ liệu thật; doanh thu chỉ hóa đơn đơn COMPLETED. |

Envelope `{data,message}`. ORDERED→SEWING→SEWN→INSTALLING→COMPLETED; CANCELED chỉ từ ORDERED. Xóa đơn cần ORDERED, không kho/hóa đơn. Backend cấm sửa địa chỉ cả COMPLETED/CANCELED, chặt hơn SRS; UI tuân backend.

## Ranh giới

- `permitAll` được giữ theo yêu cầu: guards/sidebar không bảo vệ API nội bộ.
- Role là tên tự do chưa có seed/enum. `access-policy.ts` nhận tên Anh/Việt theo SRS; không cấp quyền mặc định cho tên lạ. Chưa có contract permission→chức năng.
- Phone-only không chứng minh sở hữu số, thiếu OTP/rate limit; public DTO không có tên/địa chỉ dù Penpot minh họa có.
- Chưa có public fabric catalog, loại vật tư, texture/renderer3D, liên kết vải với rèm. Không lộ API kho cho khách; không dựng rèm giả. Chọn vùng ảnh độc lập, tọa độ chuẩn hóa.
- Maps hoãn, không script/key/marker mẫu; giữ tọa độ đã có khi sửa địa chỉ.
- Không khởi động backend với Flyway/DDL tự chạy. Đã thử khởi động với Flyway/DDL/SQL init tắt; kết nối PostgreSQL bị từ chối tenant/user. E2E thật cần cấu hình DB hợp lệ và migration đã được duyệt.
- CORS hiện localhost/127.0.0.1:4200. Cookie cần withCredentials; production HTTPS đặt `CBMS_SESSION_SECURE_COOKIE=true`, cùng site hoặc reverse proxy phù hợp SameSite=Lax.

Kết quả kiểm thử và hướng dẫn chạy tại `frontend-validation.md` và `cbms-web/README.md`. Không suy ra hoàn thành nghiệp vụ từ build.
