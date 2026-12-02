# Permission theo nhóm chức năng — đã triển khai

Phiên bản này thay thế đề xuất37 quyền trước đó theo góp ý của người dùng. Mô hình mới là READ_X / WRITE_X theo nhóm chức năng. Các điều kiện phân công, trạng thái và kiểm tra dữ liệu là chính sách nghiệp vụ riêng, không sinh thêm permission cho từng thao tác. Đã được người dùng phê duyệt và triển khai qua các REST API hiện có; kết quả ghi ở cuối tài liệu.

## Hiện trạng giữ nguyên

- Nguồn đặc tả: `SRS_updated.docx`, mục2.3 và các yêu cầu FR liên quan. SRS không định nghĩa sẵn tên mã permission.
- Có role Chủ tiệm và permission cũ Quyền quản lý tài khoản; giữ nguyên cả hai cùng liên kết hiện có.
- Tài khoản0354023611 (ID96e3cf2d-2934-40d4-8a25-a51e86eb54a4) đã WORKING và đã có role Chủ tiệm. Không tạo tài khoản, không đổi mật khẩu/trạng thái, không gán trùng.
- Frontend đã bổ sung alias CHU_TIEM và regression test để nhận diện đúng role đang có.

## Danh mục15 permission

| Nhóm X | Quyền đọc | Quyền ghi | Bao gồm |
|---|---|---|---|
| CUSTOMERS | `READ_CUSTOMERS` | `WRITE_CUSTOMERS` | Khách hàng và địa chỉ |
| ORDERS | `READ_ORDERS` | `WRITE_ORDERS` | Đơn hàng, hạng mục rèm và phân công |
| INVENTORY | `READ_INVENTORY` | `WRITE_INVENTORY` | Vật tư, nhập/xuất kho và lịch sử |
| SUPPLIERS | `READ_SUPPLIERS` | `WRITE_SUPPLIERS` | Nhà cung cấp |
| INVOICES | `READ_INVOICES` | `WRITE_INVOICES` | Hóa đơn và yêu cầu xuất hóa đơn |
| EMPLOYEES | `READ_EMPLOYEES` | `WRITE_EMPLOYEES` | Nhân viên, tài khoản nội bộ và lời mời |
| ACCESS_CONTROL | `READ_ACCESS_CONTROL` | `WRITE_ACCESS_CONTROL` | Vai trò, permission và gán quyền/vai trò |
| STATISTICS | `READ_STATISTICS` | — | Thống kê đơn hàng và doanh thu |

READ và WRITE là hai quyền độc lập; WRITE không ngầm cấp READ. Role cần cả hai sẽ được gán cả hai. Thống kê chỉ có READ_STATISTICS vì SRS không có nghiệp vụ ghi thống kê. Dashboard sử dụng dữ liệu của các nhóm liên quan, không tạo permission dashboard riêng.

## Ma trận vai trò

R = READ; W = WRITE; — = không gán. Đây là quyền vào nhóm chức năng; phạm vi của nhân viên vẫn phải giới hạn như phần sau.

| Nhóm | Chủ tiệm | Lễ tân | Thợ may | Thợ lắp đặt |
|---|:---:|:---:|:---:|:---:|
| Khách hàng và địa chỉ | R/W | R/W | — | — |
| Đơn hàng, hạng mục rèm và phân công | R/W | R/W | R/W | R/W |
| Vật tư, nhập/xuất kho và lịch sử | R/W | R/W | R/W | — |
| Nhà cung cấp | R/W | R/W | — | — |
| Hóa đơn và yêu cầu xuất hóa đơn | R/W | R/W | — | — |
| Nhân viên, tài khoản nội bộ và lời mời | R/W | R | — | — |
| Vai trò, permission và gán quyền/vai trò | R/W | — | — | — |
| Thống kê đơn hàng và doanh thu | R | — | — | — |

| Role | Số permission mới |
|---|---:|
| Chủ tiệm | 15 |
| Lễ tân | 11 |
| Thợ may | 4 |
| Thợ lắp đặt | 2 |

## Phạm vi dữ liệu và điều kiện nghiệp vụ

- **Chủ tiệm/lễ tân:** quản lý đơn trong phạm vi toàn bộ cửa hàng; quyền ghi vẫn tuân điều kiện tạo/sửa/hủy/xóa và trạng thái SRS. Quyền phân công nằm trong WRITE_ORDERS; vẫn không thêm/gỡ CREATOR.
- **Thợ may:** READ_ORDERS chỉ truy cập đơn được giao SEWER cho chính mình. WRITE_ORDERS chỉ chuyển Đã đặt→Đang may→May xong; không tạo/hủy/xóa đơn, sửa rèm/địa chỉ hoặc tự phân công.
- **Thợ lắp đặt:** chỉ truy cập đơn được giao INSTALLER cho chính mình; WRITE_ORDERS chỉ chuyển May xong→Đang lắp→Hoàn thành.
- **Kho của thợ may — thiết kế đã duyệt, enforcement sẽ triển khai sau:** READ_INVENTORY xem vật tư/tồn/lịch sử; WRITE_INVENTORY chỉ xuất cho đơn được giao may. Không nhập kho, sửa sai tồn, tạo/sửa/xóa danh mục vật tư. SRS mới nêu phạm vi module kho, chưa quy định chi tiết các thao tác của thợ may; giới hạn này là lựa chọn thiết kế đã được duyệt cho bước enforcement sau.
- **Lễ tân đọc nhân viên:** READ_EMPLOYEES phục vụ chọn nhân viên đang làm để phân công, không cho tạo lời mời hay chỉnh sửa tài khoản/role/permission.
- **Thông tin cá nhân:** user đã xác thực được xem và sửa họ tên của chính mình với mật khẩu hợp lệ. Đây là self-service có kiểm tra ownership, không cấp WRITE_EMPLOYEES cho mọi nhân viên.
- **Khách hàng:** không tạo role CUSTOMER. Tra cứu/yêu cầu hóa đơn bằng phone và xem thử rèm công khai theo SRS không cần quyền nội bộ. Maps/Three.js vẫn hoãn theo yêu cầu trước.
- **Chú ý khi triển khai enforcement:** chỉ hasAuthority(WRITE_ORDERS) hoặc hasAuthority(WRITE_INVENTORY) chưa đủ cho nhân viên; phải kiểm tra phạm vi, công việc được giao và thao tác hợp lệ tại backend. Đợt seed này vẫn giữ permitAll theo chỉ thị trước, chưa triển khai các kiểm tra authorization đó.

## Ý nghĩa quyền ghi và phạm vi SRS

Quyền WRITE cho phép các nghiệp vụ ghi thuộc nhóm theo SRS và chính sách vai trò; không bỏ qua validation, password khi đổi tên, tồn kho, địa chỉ active, điều kiện hóa đơn hoặc trạng thái. Không tự mở rộng sang chức năng ngoài đặc tả. Các API cũ chưa được SRS quy định chi tiết (xóa khách/địa chỉ, sửa hóa đơn đã lập, xóa biến động kho, tạo user trực tiếp) cần được chốt hành vi/quyền khi triển khai enforcement, không suy ra từ wildcard.

## Phạm vi đã phê duyệt

1. Tạo15 permission theo đúng danh mục trên; tạo3 role còn thiếu (Lễ tân, Thợ may, Thợ lắp đặt); thêm32 liên kết role_permissions. Chủ tiệm có15 quyền mới và giữ1 quyền cũ, tổng16.
2. Giữ nguyên liên kết user0354023611→Chủ tiệm vốn đã có; hiện không cần thêm user_role. Không gán vai trò cho tài khoản khác.
3. Chỉ dùng các bảng hiện có, không thay schema/migration. Không đổi tên/xóa permission cũ hoặc xóa liên kết hiện có. Mô tả tiếng Việt và SRS refs chỉ nằm trong tài liệu/manifest, không thêm cột DB.
4. Thêm alias CHU_TIEM vào frontend và regression test. Giữ backend permitAll; không coi seed là đã bảo vệ API.

## Trình tự thực hiện

1. Snapshot danh mục/liên kết và kiểm tra lại đúng user, role, trạng thái WORKING; dừng nếu có thay đổi ngoài phạm vi đã duyệt.
2. Tạo các permission còn thiếu qua POST /permissions; reuse đúng mã khi chạy lại; ghi UUID và thao tác thực sự tạo mới.
3. Reuse Chủ tiệm, tạo3 role còn thiếu với permissionIds; dùng POST /roles/{id}/permissions để bổ sung quyền còn thiếu, không thay toàn bộ liên kết.
4. Kiểm chứng user đã có role Chủ tiệm và skip thao tác gán trùng. Chỉ sửa alias frontend sau khi duyệt phạm vi.
5. Kiểm tra tập quyền theo manifest, không mất dữ liệu/liên kết cũ; chạy test alias/route và build cho thay đổi frontend. Báo cáo số bản ghi/link thực tế được tạo.

## Rollback

- Snapshot/nhật ký phân biệt dữ liệu có sẵn và dữ liệu do đợt này tạo. Gỡ chỉ32 role_permission link mới; không gỡ permission cũ hoặc user→Chủ tiệm có sẵn.
- Xóa3 role mới nếu chưa có user khác sử dụng; xóa15 permission mới nếu chưa phát sinh liên kết ngoài phạm vi. Nếu có phụ thuộc mới thì dừng, không xóa lan.
- Nếu thực tế chỉ tạo một phần, rollback chỉ phần được ghi trong nhật ký; alias frontend hoàn tác riêng. Không đụng dữ liệu nghiệp vụ hoặc schema.

## Kiểm chứng kế hoạch

Đã kiểm tra15 mã duy nhất,2–100 ký tự;8 nhóm chức năng; đúng4 role; các SRS refs tồn tại; tổng32 liên kết mới; user mục tiêu đã có vai trò. Đã thực thi và kiểm chứng thay đổi dữ liệu trong phạm vi phê duyệt. Manifest ở `rbac-permission-plan.json` là dữ liệu tương ứng với ma trận này.


## Kết quả triển khai

- Trạng thái: đã tạo và kiểm chứng qua GET API trên database đang cấu hình của backend. Thời điểm UTC: `2026-11-19T01:34:49.197578+00:00`.
- Tạo mới đúng 15 permission, 3 role (Lễ tân, Thợ may, Thợ lắp đặt), 32 liên kết role_permissions; không tạo user_roles vì tài khoản mục tiêu đã có Chủ tiệm.
- Số quyền sau triển khai: Chủ tiệm 16 (15 mới + 1 cũ), Lễ tân 11, Thợ may 4, Thợ lắp đặt 2. Đã đối chiếu chính xác tập UUID của từng role theo manifest; giữ nguyên quyền cũ và liên kết cũ.
- Đã kiểm tra lại ID, số điện thoại, trạng thái WORKING, thông tin user và tập vai trò của tài khoản mục tiêu; giữ nguyên tất cả.
- Frontend nhận diện tên Chủ tiệm, cho vào dashboard và các khu vực quản trị của chủ tiệm. Regression test policy: 4/4 đạt. Production build đạt, initial bundle 307.43 kB; output `/tmp/cbms-web-rbac-production`.
- Backend đã khởi động ở `127.0.0.1:8080`; khi chạy thao tác này đã tắt Flyway, tắt SQL init và dùng Hibernate validate để không tự thay schema. Không sửa backend source/migration; không chạy lại bộ unit test backend trong đợt dữ liệu này.
- Vẫn giữ `permitAll`. Danh mục và liên kết quyền đã tồn tại, nhưng chưa thực thi authorization hay các giới hạn phạm vi nhân viên đã mô tả ở trên tại backend.
- Nhật ký UUID, snapshot trước thay đổi, các POST thực tế và kiểm chứng: [rbac-permission-application.json](rbac-permission-application.json). Dùng các `added_role_permissions`, `created_roles`, `created_permissions` để xác định chính xác phạm vi rollback; không chạy xóa toàn bộ danh mục. Nhật ký không chứa mật khẩu hoặc cấu hình kết nối database.
