# Dữ liệu demo CBMS

Bộ dữ liệu này đã thay dữ liệu nghiệp vụ cũ sau phê duyệt. Tài khoản `0354023611` và mật khẩu giữ nguyên; toàn bộ role, permission, liên kết quyền, schema và lịch sử Flyway đã được đối chiếu giữ nguyên trong transaction. Backend vẫn `permitAll`.

## Dữ liệu hiện có

Có 7 user (Chủ tiệm giữ lại + 6 nhân viên demo), 10 khách hàng, 12 địa chỉ, 3 nhà cung cấp, 8 vật tư, 18 đơn, 36 hạng mục rèm, 54 phân công, 44 biến động kho, 3 yêu cầu hóa đơn và 2 hóa đơn. Mỗi trạng thái đơn có 3 bản ghi. Dữ liệu giả lập mang nhãn DEMO; thông tin liên hệ không dùng để gửi tin nhắn hoặc gọi ra ngoài.

## Đăng nhập nhân viên

| Nhân viên | Số điện thoại | Vai trò |
|---|---|---|
| DEMO Trần Thị Mai | 0900000101 | Lễ tân |
| DEMO Lê Thu Hà | 0900000102 | Lễ tân |
| DEMO Nguyễn Thị Lan | 0900000103 | Thợ may |
| DEMO Phạm Văn Hùng | 0900000104 | Thợ may |
| DEMO Đỗ Minh Tuấn | 0900000105 | Thợ lắp đặt |
| DEMO Hoàng Quốc Bảo | 0900000106 | Thợ lắp đặt |

Mật khẩu ngẫu nhiên riêng của từng tài khoản nằm ở `/home/nghhuan2005/.local/state/cbms/backups/demo-reset-2026-11-19T01-52-05.095602323Z/demo-credentials.json`. Tệp có quyền 0600, nằm ngoài Git. Không sao chép mật khẩu vào mã nguồn, chat hoặc tài liệu công khai.

## Các tình huống có thể trình diễn

- Chủ tiệm: xem đơn hàng và thống kê ở nhiều tháng; quản lý nhân viên, vai trò và quyền.
- Lễ tân: tạo/sửa đơn đang đặt, chọn địa chỉ phụ, phân công thợ, xem kho và xử lý yêu cầu hóa đơn chờ.
- Thợ may/thợ lắp đặt: mỗi người đều có đơn được phân công; có đơn ở các giai đoạn để trình diễn chuyển trạng thái tiếp theo.
- Kho: 8 lần nhập đầu kỳ và 36 dòng xuất gắn với 12 đơn đang thực hiện/hoàn thành; tồn bằng nhập trừ xuất, không âm.
- Tra cứu khách hàng: dùng các số điện thoại trong bảng dưới. Có 2 đơn đã tính giá/xuất hóa đơn và 1 đơn hoàn thành còn chờ xuất hóa đơn.

| Mã demo trong manifest | UUID đơn | Trạng thái | Điện thoại tra cứu | Hóa đơn |
|---|---|---|---|---|
| DEMO-01 | 647bd316-7738-54df-ad1b-85665e22b02b | ORDERED | 0910000201 | not_eligible |
| DEMO-02 | eb0619c4-a131-5d26-ae7b-e5f1bd3f2704 | ORDERED | 0910000202 | not_eligible |
| DEMO-03 | c184e827-ef46-55e9-b3af-af2adb1713b1 | ORDERED | 0910000203 | not_eligible |
| DEMO-04 | b87b7605-7eda-558c-9df9-b2a359c10a59 | SEWING | 0910000204 | not_eligible |
| DEMO-05 | 9887e78d-b279-5228-b104-54bb6fef89ac | SEWING | 0910000205 | not_eligible |
| DEMO-06 | 77a50f92-6202-5db1-9801-f1510bbe904b | SEWING | 0910000206 | not_eligible |
| DEMO-07 | 7df33a50-9103-59cb-a50a-364bada2b2d4 | SEWN | 0910000207 | not_eligible |
| DEMO-08 | ae556786-69cd-5418-84da-f76bde3904c0 | SEWN | 0910000208 | not_eligible |
| DEMO-09 | 1815a200-6993-5499-b0e3-98b8d9a4e46a | SEWN | 0910000209 | not_eligible |
| DEMO-10 | 606f9a58-738b-5c02-97a9-91b6f5abee26 | INSTALLING | 0910000210 | not_eligible |
| DEMO-11 | bb42e743-4a4a-52b3-91a1-86eefc4e8178 | INSTALLING | 0910000201 | not_eligible |
| DEMO-12 | c95ab7b2-daff-59dc-bc30-04530c04c85a | INSTALLING | 0910000202 | not_eligible |
| DEMO-13 | f40f33f5-ca43-5fb8-9192-abbde0282c15 | COMPLETED | 0910000203 | issued |
| DEMO-14 | bb64315a-4335-5753-86a1-ed3051f615c4 | COMPLETED | 0910000204 | issued |
| DEMO-15 | a7c10b06-b0de-5b8c-8ec1-7fc74921b150 | COMPLETED | 0910000205 | requested_pending |
| DEMO-16 | c1c8e3d5-4c42-5250-95ed-5abde8aa0995 | CANCELED | 0910000206 | not_eligible |
| DEMO-17 | 7ee2ec93-fbc7-5d2b-83de-125e35f72086 | CANCELED | 0910000207 | not_eligible |
| DEMO-18 | 67f3d5ac-6632-5565-b1b2-e4f8e1866d77 | CANCELED | 0910000208 | not_eligible |

Mã DEMO-xx là nhãn trong manifest/tài liệu để tìm UUID tương ứng; không thêm cột hoặc mã đơn mới vào ứng dụng.

## Nhật ký và sao lưu

- Đã commit database lúc `2026-11-19T01:52:22.822261213Z`.
- Snapshot trước thay đổi: `/home/nghhuan2005/.local/state/cbms/backups/demo-reset-2026-11-19T01-52-05.095602323Z/before.json`; checksum ở `before.sha256`.
- SHA-256 snapshot: `6792f4b516ee1c8a988da9c29b899a01fd51c9dfa3ba6189132049836bba50ba`.
- Thư mục snapshot quyền 0700; các tệp riêng tư quyền 0600. Bản sao bao gồm dữ liệu tài khoản cũ nên không commit, tải lên hoặc in nội dung ra log.
- Trước khi xóa đã đọc lại bản sao và kiểm tra chuyển đổi JSON về kiểu record PostgreSQL của từng bảng bằng SELECT; không dùng database khác hoặc tạo bảng kiểm thử.
- Phạm vi được duyệt: [demo-data-reset-plan.md](demo-data-reset-plan.md). Danh sách dữ liệu/UUID đầu vào: [demo-data-manifest.json](demo-data-manifest.json). Kết quả kiểm chứng: [demo-data-application.json](demo-data-application.json).

## Script vận hành

- `scripts/demo-data/generate.py` chỉ tạo manifest giả lập, không kết nối DB; từ chối ghi đè manifest đã có.
- `scripts/demo-data/ApplyDemoData.java` là tiện ích một lần cho phạm vi đã duyệt: chỉ chấp nhận đúng baseline cũ, khóa các bảng trong transaction, backup trước DELETE, kiểm tra rồi commit. Không tích hợp vào startup hoặc Flyway. Sau lần áp dụng này baseline không còn khớp nên không thể chạy lại để xóa bộ demo.
- `scripts/demo-data/verify.py` kiểm tra API đọc/tra cứu và đăng nhập, đăng xuất 6 tài khoản; không tạo hoặc sửa bản ghi nghiệp vụ.
- Java dùng dependency classpath có sẵn của backend (PostgreSQL JDBC, Jackson 3, Spring config và BCrypt); không thêm dependency. Tiện ích không được đưa vào source/build ứng dụng.

## Khôi phục nếu cần

Dùng snapshot đã kiểm tra sau khi thống nhất thời điểm dừng ghi và duyệt riêng việc khôi phục. Trong transaction, giữ nguyên user Chủ tiệm và các bảng roles, permissions, role_permissions, flyway_schema_history; xóa dữ liệu demo theo thứ tự FK đã duyệt rồi phục hồi các bảng bị tác động bằng dữ liệu JSON có kiểu record tương ứng. Chỉ phục hồi các user/user_roles đã xóa ngoài tài khoản giữ lại. Kiểm tra checksum, schema, tập quyền và mọi dữ liệu phát sinh kể từ khi seed trước khi commit. Không tự chạy lại seed hoặc ghi đè dữ liệu mới.


## Kiểm chứng đã thực hiện

76 yêu cầu HTTP đã đạt, gồm dữ liệu danh mục, quan hệ đơn hàng, trang yêu cầu hóa đơn, login/me/logout cho cả 6 nhân viên, phân công và 18 lượt tra cứu đơn công khai. Sau đó đã restart backend để xóa phiên và lời mời cũ, rồi kiểm tra lại 18 đơn/7 user cùng login/me/logout; đều đạt. Backend đang chạy cổng 8080. Cần đăng nhập lại trên giao diện.

Không sửa source ứng dụng nên không chạy lại bộ unit test/build frontend hoặc backend; đã biên dịch tiện ích Java, kiểm tra cú pháp Python và kiểm chứng tích hợp nêu trên. Manifest là bản đầu vào đã áp dụng, giữ nguyên để đối chiếu SHA-256 trong nhật ký.
