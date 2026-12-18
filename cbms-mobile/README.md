# CBMS Android

Ứng dụng dành cho nhân viên dùng chung màn hình, phân quyền và API với web qua gói nội bộ `@cbms/ui`. Giữ `cbms-web` và `cbms-mobile` trong cùng thư mục dự án. APK đóng gói sẵn giao diện, không cần chạy máy chủ Angular. Chỉ Spring Boot kết nối Supabase.

## Chạy cục bộ qua USB hoặc máy ảo

Dùng Node.js 24, npm, JDK 21, Android SDK 36 và ADB. Khởi động backend cục bộ ở cổng 8080 với cấu hình cơ sở dữ liệu của backend. Điện thoại cần bật gỡ lỗi USB và tin cậy máy tính. Có thể dùng máy ảo Android thay cho điện thoại.

Từ `cbms-mobile` chạy các lệnh sau trong cùng môi trường có ADB kết nối thiết bị.

```sh
npm ci
npm run android
npm run android:connect
cd android
./gradlew installDebug
```

Trên Windows dùng `gradlew.bat installDebug`. Chạy lại `npm run android:connect` sau khi kết nối lại thiết bị. Nếu chạy backend trong WSL và ADB trên Windows, kiểm tra Windows truy cập được `http://localhost:8080/api/v1/auth/csrf`.

WebView phục vụ nội dung trong APK tại `http://localhost:4200`. ADB chuyển tiếp cổng 8080 từ thiết bị tới Spring Boot trên máy phát triển. Android chỉ cho phép HTTP không mã hóa tới `localhost`. Giữ cookie HttpOnly và SameSite=Lax, dùng cấu hình cookie cục bộ mặc định cho HTTP. Khi dùng xong, chạy `adb reverse --remove tcp:8080` để đóng chuyển tiếp.

Nhân viên mới chọn **Đăng ký bằng liên kết mời** và dán liên kết do chủ tiệm cấp. Ứng dụng chỉ trích mã để gửi tới backend cục bộ.

## Kiểm thử

Chạy `npm test -- --watch=false` trong `cbms-mobile` và `cbms-web`. Sau khi đồng bộ APK bằng `npm run android`, chạy `./gradlew connectedDebugAndroidTest` trong `cbms-mobile/android` với thiết bị đã kết nối.

## Kết nối điện thoại qua Tailscale

Bật Tailscale trên desktop và điện thoại trong cùng mạng riêng. Chỉ cho phép thiết bị cần thiết truy cập TCP 8080 qua Tailscale. Không chuyển tiếp cổng trên router. Giao diện nằm trong APK nên không cần mở cổng 4200 trên desktop.

Tại thư mục gốc của dự án, dùng cùng một giá trị `CBMS_TAILSCALE_IP` cho backend và APK. Biến này là IPv4 Tailscale của **desktop**, không kèm giao thức hoặc cổng. Nếu chạy backend trong IDE, đặt biến trong cấu hình chạy của IDE.

```sh
export CBMS_TAILSCALE_IP="$(tailscale ip -4)"
(cd cbms-mobile && npm ci && npm run android && cd android && ./gradlew assembleDebug)
(cd cbms-backend && bash mvnw spring-boot:run)
```

Kiểm tra cấu hình cơ sở dữ liệu trước khi chạy Spring Boot vì Flyway áp dụng migration khi khởi động. Trong chế độ này backend lắng nghe tại loopback và IP Tailscale trên cổng 8080. Web vẫn dùng proxy cục bộ. Giữ cấu hình cookie HTTP cục bộ với HttpOnly và SameSite=Lax. WebView dùng cùng IP với API trên cổng 4200 và chỉ cho phép HTTP tới IP đã cấu hình.

Cài `android/app/build/outputs/apk/debug/app-debug.apk` trong thư mục mobile. Có thể ngắt USB sau khi cài. Kiểm tra từ điện thoại bằng cách mở `http://<IPv4-desktop>:8080/api/v1/auth/csrf` và xác nhận có phản hồi JSON. Không chia sẻ nội dung mã. Nếu không kết nối được, kiểm tra Tailscale, quyền truy cập mạng riêng, tường lửa và địa chỉ backend đang lắng nghe. Không dùng IP LAN thay thế. Chỉ sử dụng bản APK này khi Tailscale đang bật.

Khi IP thay đổi, cập nhật biến, chạy lại bước đồng bộ và build APK, cài lại ứng dụng rồi khởi động lại backend. Để chuyển về ADB, bỏ biến bằng `unset CBMS_TAILSCALE_IP` rồi thực hiện lại phần chạy cục bộ. Liên kết mời được dán trong ứng dụng ở cả hai chế độ.

## Kiểm thử xuyên suốt bốn vai trò

Lệnh `npm run test:roles` dùng Playwright kết nối WebView của APK debug qua ADB. Chỉ chạy với PostgreSQL thử nghiệm riêng. Mỗi lần chạy tạo một đơn, xuất 6 m vật tư và lập một hóa đơn. Dữ liệu được giữ lại để đối chiếu.

Chuẩn bị dữ liệu thử sau khi chạy migration trên cơ sở dữ liệu trống. Dùng bốn tài khoản đang làm việc với cùng mật khẩu thử ngẫu nhiên, mỗi tài khoản có một vai trò chuẩn.

| Số điện thoại | Vai trò | Họ tên dùng trong kiểm thử |
| --- | --- | --- |
| 0900000001 | Chủ tiệm | Chủ tiệm |
| 0900000002 | Lễ tân | Lễ tân |
| 0900000003 | Thợ may | Thợ may |
| 0900000004 | Thợ lắp đặt | Thợ lắp đặt |

Tạo khách hàng QA Client, số 0922222222, địa chỉ lắp đặt đang dùng `12 QA`. Tạo vật tư `QA Cotton`, đơn vị m, giá 100.000 đồng, nhập ít nhất 6 m. Giữ thuế suất mặc định 10%. Các bản ghi cần nằm trên trang đầu của danh sách lựa chọn.

Mở APK debug ở màn hình đăng nhập. ADB điều khiển WebView. Với Tailscale, giữ biến `CBMS_TAILSCALE_IP` như khi build và bỏ chuyển tiếp cổng 8080. Với localhost, bỏ biến và dùng `npm run android:connect`. Đặt `ANDROID_SERIAL` theo `adb devices`, nạp `CBMS_TEST_PASSWORD` từ môi trường thử nghiệm và chạy `CBMS_DISPOSABLE_DB=yes npm run test:roles`. Kịch bản kiểm tra phân quyền, phân công, xuất kho, may, lắp, yêu cầu hóa đơn lặp, giảm giá 10%, số tiền và thống kê theo nhân viên. Yêu cầu của khách hàng được gửi qua API công khai của backend cục bộ.
