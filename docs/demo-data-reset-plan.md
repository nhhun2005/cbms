# Dọn dữ liệu và tạo bộ demo CBMS — đã triển khai

Nguồn: yêu cầu giữ user `0354023611`, role, permission; thay dữ liệu còn lại bằng dữ liệu demo. Phạm vi dưới đây đã được người dùng xác nhận bằng “ok” trước khi thực hiện. Dữ liệu đã được sao lưu, thay thế và kiểm chứng; kết quả ghi ở cuối tài liệu.

## Đối tượng giữ nguyên

- User `0354023611`, UUID `96e3cf2d-2934-40d4-8a25-a51e86eb54a4`: giữ toàn bộ hàng dữ liệu, gồm mật khẩu băm, tên, trạng thái WORKING và ID; không tạo lại hoặc đổi mật khẩu.
- Liên kết user này với Chủ tiệm, UUID role `d9b925dd-f6d4-423a-9103-d086173a2ba4`.
- Toàn bộ 4 role, 16 permission và 33 liên kết role_permissions hiện có; không đổi tên, UUID hoặc tập quyền.
- Schema, constraint, index và 7 hàng flyway_schema_history. Không tạo/chỉnh sửa/chạy migration, không TRUNCATE CASCADE.
- Mã nguồn và cấu hình hiện có; backend vẫn permitAll. Không xóa tệp ảnh, tài liệu hay dữ liệu ngoài database đã kiểm tra.

## Dữ liệu hiện có sẽ xóa

Kiểm kê bằng transaction read-only trên datasource PostgreSQL hiện cấu hình trong backend. Các số lượng sẽ được kiểm tra lại ngay trước khi áp dụng; nếu có thay đổi đáng kể ngoài phạm vi thì dừng và báo lại.

| Bảng | Số hàng sẽ xóa | Phạm vi |
|---|---:|---|
| invoice_requests | 0 | Toàn bộ |
| invoices | 1 | Toàn bộ |
| stock_movements | 1 | Toàn bộ |
| order_assignments | 4 | Toàn bộ |
| curtains | 3 | Toàn bộ |
| orders | 2 | Toàn bộ |
| customer_addresses | 2 | Toàn bộ |
| customer_information | 1 | Toàn bộ |
| materials | 2 | Toàn bộ |
| suppliers | 1 | Toàn bộ |
| user_roles | 1 | Chỉ liên kết của user khác tài khoản giữ lại |
| users | 1 | Chỉ user khác tài khoản giữ lại |

Không tái sử dụng dữ liệu cá nhân cũ trong bộ demo. Xóa theo thứ tự quan hệ khóa ngoại, bằng DELETE có phạm vi rõ ràng.

## Bộ dữ liệu demo sẽ tạo

| Đối tượng | Số lượng | Nội dung |
|---|---:|---|
| Nhân viên | 6 | 2 Lễ tân, 2 Thợ may, 2 Thợ lắp đặt; WORKING, mỗi người đúng role tương ứng |
| user_roles mới | 6 | Mỗi nhân viên một liên kết tới role có sẵn; tổng sau seed là 7 user và 7 user_roles |
| Khách hàng | 10 | Tên và số điện thoại giả lập, gắn nhãn DEMO |
| Địa chỉ | 12 | 10 địa chỉ RESIDENTIAL và 2 OFFICE thuộc đúng khách; có địa chỉ phụ để demo lựa chọn |
| Nhà cung cấp | 3 | Nhà cung cấp vải, thanh ray và phụ kiện giả lập |
| Vật tư | 8 | 4 loại vải, 2 loại ray, 2 loại phụ kiện; đơn vị và đơn giá VND phù hợp |
| Đơn hàng | 18 | Mỗi trạng thái ORDERED, SEWING, SEWN, INSTALLING, COMPLETED, CANCELED có 3 đơn |
| Hạng mục rèm | 36 | Mỗi đơn 2 hạng mục, kích thước dương |
| Phân công | 54 | Mỗi đơn 1 CREATOR, 1 SEWER và 1 INSTALLER; dùng đúng nhân viên/role và có công việc cho từng thợ |
| Biến động kho | 44 | 8 IN ban đầu và 36 OUT: mỗi đơn SEWING/SEWN/INSTALLING/COMPLETED có 3 dòng vật tư; đơn ORDERED/CANCELED không xuất kho |
| Yêu cầu hóa đơn | 3 | Thuộc 3 đơn COMPLETED |
| Hóa đơn | 2 | 2 đơn COMPLETED đã có yêu cầu; còn 1 yêu cầu chờ để demo xử lý |

Ngày tạo/phân công/xuất kho/hóa đơn hợp lý trong 90 ngày gần thời điểm seed; không có sự kiện tương lai hoặc xuất trước nhập. Có dữ liệu hoàn thành ở nhiều tháng để demo thống kê. Tồn kho bằng tổng IN trừ OUT và không âm. Hóa đơn tính từ vật tư xuất thực tế, thuế theo cấu hình backend, chiết khấu 0% và 5%; làm tròn cùng quy tắc ứng dụng. Không bổ sung trạng thái, trường dữ liệu hoặc loại vai trò mới.

Tài khoản nhân viên demo dùng số giả lập 10 chữ số, kiểm tra không trùng tài khoản giữ lại; mật khẩu ngẫu nhiên riêng, lưu BCrypt trong DB. Thông tin đăng nhập demo được lưu ở tệp cục bộ ngoài Git có quyền 0600 và cung cấp đường dẫn cho người dùng; không hardcode trong mã nguồn, không in mật khẩu trong chat/log. Không gửi SMS, email hoặc thông báo ra ngoài.

## Thực hiện và kiểm chứng sau phê duyệt

1. Kiểm tra lại datasource, schema/FK, số lượng, tài khoản giữ lại và fingerprint role/permission/liên kết; không hiển thị credential kết nối. Nếu môi trường hoặc phạm vi thay đổi thì dừng.
2. Tạo snapshot dữ liệu trước thay đổi ngoài repository ở thư mục `/home/nghhuan2005/.local/state/cbms/backups/demo-reset-<UTC>/`, thư mục quyền 0700, tệp quyền 0600. Snapshot chứa dữ liệu nhạy cảm nên không commit hoặc in nội dung. Kiểm tra số hàng, khả năng đọc lại và checksum trước khi xóa.
3. Dùng một transaction để khóa các bảng bị tác động, snapshot nhất quán, xóa dữ liệu cũ và chèn bộ demo. Không tắt FK/trigger. Nếu bất kỳ kiểm tra nào thất bại, rollback toàn bộ transaction.
4. Trước commit, đối chiếu nguyên vẹn user giữ lại, role, permission, liên kết quyền và lịch sử Flyway; kiểm tra số hàng, FK, phone duy nhất, địa chỉ thuộc khách, phân công, trạng thái, tồn kho và phép tính hóa đơn.
5. Sau commit, kiểm tra lại qua API đọc và kiểm thử đăng nhập bằng tài khoản demo; không cần biết mật khẩu user được giữ lại. Không dùng bài kiểm thử sinh thêm dữ liệu nghiệp vụ ngoài bộ demo.
6. Ghi nhật ký kết quả, UUID demo và hướng dẫn demo trong tài liệu; credential và snapshot luôn ở ngoài Git. Chỉ khởi động lại backend nếu cần để xóa phiên/lời mời cũ lưu trong bộ nhớ; khi đó các phiên đăng nhập hiện tại sẽ hết hiệu lực và cần đăng nhập lại. Tài khoản/mật khẩu giữ lại không đổi.

## Khôi phục

- Nếu chưa commit: rollback transaction sẽ giữ nguyên dữ liệu cũ.
- Nếu cần khôi phục sau commit: dùng snapshot đã kiểm tra, trong khoảng dừng ghi dữ liệu, xóa bộ demo và phục hồi các hàng dữ liệu đã bị xóa theo thứ tự FK trong transaction; không thay schema, tài khoản giữ lại hay danh mục quyền. Khôi phục sau khi đã có dữ liệu mới phải được duyệt riêng để không ghi đè công việc phát sinh.
- Không tự động chạy lại seed mỗi lần khởi động. Mọi lần reset phá hủy tiếp theo đều cần phạm vi và phê duyệt mới.


## Kết quả thực tế

- Đã commit dữ liệu lúc `2026-11-19T01:52:22.822261213Z` theo đúng số lượng đề xuất. Tài khoản 0354023611, password hash, role Chủ tiệm và liên kết được so sánh nguyên vẹn trong transaction.
- Đã giữ nguyên 4 role, 16 permission, 33 role_permissions và 7 hàng lịch sử Flyway; không thay schema/constraint/index.
- Đã kiểm chứng trước commit: số hàng, quan hệ khách/địa chỉ, phân công, tồn kho hiện tại và lịch sử không âm, trạng thái, thời gian, điều kiện/phép tính hóa đơn; sai sót sẽ rollback toàn bộ.
- Snapshot ở `/home/nghhuan2005/.local/state/cbms/backups/demo-reset-2026-11-19T01-52-05.095602323Z/before.json`, quyền 0600; đã kiểm tra checksum, đọc lại JSON và SELECT chuyển về kiểu record PostgreSQL của từng bảng trước khi xóa.
- Kiểm chứng HTTP: 76 request thành công, gồm đăng nhập/đăng xuất đủ 6 nhân viên và tra cứu đủ 18 đơn; không tạo thêm dữ liệu nghiệp vụ trong kiểm chứng.
- Đã restart backend để xóa các phiên/lời mời cũ lưu trong bộ nhớ. Khi chạy lại đã tắt Flyway/SQL init, Hibernate validate; kiểm tra dữ liệu bền vững và login/me/logout sau restart đạt. Người dùng cần đăng nhập lại.
- Hướng dẫn và số điện thoại demo: [demo-data-guide.md](demo-data-guide.md). Nhật ký không chứa mật khẩu: [demo-data-application.json](demo-data-application.json). Manifest là đầu vào bất biến đã áp dụng, không phải trạng thái công việc chưa hoàn thành.
- Không chạy lại bộ test/build ứng dụng vì không sửa source ứng dụng trong đợt này. Các tiện ích mới đã được kiểm tra cú pháp Python, biên dịch Java và kiểm chứng tích hợp trực tiếp.
