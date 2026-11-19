# Khôi phục khởi động Flyway — đã hoàn thành

Ngày19/11/2026: người dùng đã phê duyệt rõ phạm vi dưới đây và việc thực thi đã hoàn thành. Các bước kiểm tra trước/sau sử dụng JDBC `transaction_read_only=on`, kết thúc bằng rollback; các thay đổi đã duyệt thực hiện qua Flyway repair/migrate, không sửa file migration.

## Bằng chứng trước khôi phục

- Backend kết nối được PostgreSQL. Lỗi hiện tại là Flyway validation, không phải lỗi API đăng nhập.
- `public.flyway_schema_history` có V1–V6, đều success, không có bản ghi failed/missing. Checksum V3–V6 trùng file hiện tại.
- V1/V2 giữ description từ lịch sử khác (`create gamestore schema`, `enforce purchase and review rules`), trong khi script hiện ghi tên file CBMS. Chưa biết nội dung SQL gốc đã dùng; không kết luận chỉ là khác formatting.
- File V1/V2 hiện khớp phiên bản được lưu trong Git; không có bản lịch sử Git nào khớp checksum trong DB. Commit frontend/session trước đó không sửa các migration này.
- Bảng users thực có id UUID PK; name VARCHAR(50) NOT NULL; phone VARCHAR(10) NOT NULL UNIQUE; password VARCHAR(255) NOT NULL; status VARCHAR(20) NOT NULL DEFAULT WORKING. Đây là cấu trúc mà V1/V2 hiện tại định nghĩa.
- Database chỉ thấy các bảng nghiệp vụ CBMS trong public; địa chỉ đã có latitude/longitude. Chưa có invoice_requests và V7 chưa áp dụng.

## Phạm vi đã phê duyệt và thực hiện

1. Chấp nhận V1/V2 hiện tại làm baseline cho cấu trúc users đã kiểm tra. Dùng Flyway repair cùng locations migration đang dùng để chỉ căn chỉnh hai bản ghi history sau:

| version | checksum hiện tại | checksum mới | description hiện tại | description mới |
|---|---:|---:|---|---|
|1|2090520500|-1191469631|create gamestore schema|create users|
|2|674366356|33193328|enforce purchase and review rules|add user status|

Không chạy lại SQL V1/V2, không sửa file migration, không xóa history, không đổi dữ liệu users. Kiểm tra lại ngay trước repair và dừng nếu trạng thái khác; không chấp nhận thêm migration alignment/removal/deletion ngoài hai hàng này.

2. Áp dụng nguyên file V7__create_invoice_requests.sql đang có, checksum1987441317, chỉ tạo public.invoice_requests:
   - id UUID PRIMARY KEY DEFAULT gen_random_uuid();
   - order_id UUID NOT NULL UNIQUE;
   - requested_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
   - FK fk_invoice_requests_order → orders(id) ON DELETE RESTRICT.
   Flyway ghi thêm history V7 theo quy trình bình thường. Không cập nhật/xóa đơn hàng hoặc dữ liệu hiện có; bảng mới ban đầu trống. Không thêm cột/index/tính năng khác ngoài các đối tượng do nguyên migration V7 tạo.

3. Validate và chạy backend với Hibernate DDL tắt, SQL init tắt; kiểm chứng /auth/csrf và /auth/me không đăng nhập. Không tạo tài khoản/dữ liệu nghiệp vụ để thử nếu chưa có phạm vi riêng.

## Rollback và giới hạn

- Lưu snapshot hai history row trước repair; có thể phục hồi checksum/description cũ khi cần rollback, nhưng trạng thái đó sẽ làm validation lỗi trở lại.
- Rollback V7 cần dừng tính năng invoice requests, xác nhận bảng còn trống hoặc chấp nhận mất lịch sử, rồi gỡ bảng/FK và xử lý bản ghi Flyway V7 theo quy trình rollback riêng. Không tự thực hiện rollback phá hủy dữ liệu.
- Không dùng repair để chứng minh các migration gốc tương đương về nội dung. Đề xuất này chấp nhận baseline CBMS hiện tại sau khi đối chiếu cấu trúc users thực tế; các object lịch sử khác không bị xóa hoặc viết lại.
- Chỉ sửa metadata history có thể qua lỗi checksum, nhưng V7 vẫn pending; khởi động bình thường sau đó sẽ áp dụng V7. Vì vậy cần phê duyệt rõ cả bước repair và bước áp dụng V7 nếu muốn kiểm chứng backend chạy bình thường.


## Kết quả thực thi

- Preflight đối chiếu lại chính xác6 history row, checksum/description V1/V2 và V3–V6, danh sách7 migration; dừng nếu có thay đổi ngoài phạm vi. Chỉ V7 ở trạng thái PENDING.
- Flyway repair căn chỉnh đúng V1 và V2; migrationsRemoved và migrationsDeleted đều trống. Bốn history row V3–V6 giữ nguyên các trường đã kiểm tra.
- Flyway migrate chạy đúng1 migration từ version6 lên7. Không chạy lại SQL V1/V2.
- Flyway validate thành công cho cả7 migration; bảng invoice_requests có đúng3 cột đã duyệt và0 bản ghi ngay sau migration. So sánh metadata định nghĩa cột của toàn bộ bảng nghiệp vụ cũ không thấy thay đổi.
- Snapshot trước repair được lưu tại `operations/flyway-history-before-2026-11-19.tsv`; không chứa credential hay dữ liệu nghiệp vụ.
- Backend khởi động thành công tại http://localhost:8080. Log xác nhận validate7 migration, schema public up-to-date, không cần thêm migration, Hibernate schema validation qua, Tomcat cổng8080.
-8 smoke checks HTTP thực qua: GET auth/csrf200 + no-store; GET auth/me401 khi chưa đăng nhập; POST auth/login403 khi thiếu CSRF; POST auth/login400 khi DTO sai nhưng CSRF hợp lệ; POST auth/logout200; GET invoice-requests200 với Spring Page trống; POST public/orders/lookup200 truy vấn DB thật; OPTIONS từ localhost:4200 cho phép đúng origin và credentials.
- Không tạo tài khoản/khách/đơn/yêu cầu hóa đơn để thử. Chưa kiểm chứng đăng nhập thành công bằng credential thật hay CRUD E2E.

Backend đang chạy bằng lệnh giới hạn migration đếnV7 và không tự sửa schema bằng Hibernate:

```bash
cd cbms-backend
./mvnw spring-boot:run '-Dspring-boot.run.arguments=--spring.flyway.enabled=true --spring.flyway.validate-on-migrate=true --spring.flyway.target=7 --spring.jpa.hibernate.ddl-auto=validate --spring.sql.init.mode=never --server.address=127.0.0.1'
```

Không tắt Flyway validation, không chạy clean, không đổi application.yaml, không thay file migration. `permitAll` vẫn được giữ theo chỉ thị trước đó.
