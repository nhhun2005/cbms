# CBMS Android

Ứng dụng dành cho nhân viên dùng chung màn hình, phân quyền và API với web qua gói nội bộ `@cbms/ui`. Giữ `cbms-web` và `cbms-mobile` trong cùng thư mục dự án. APK đóng gói sẵn giao diện, không cần chạy máy chủ Angular. Chỉ Spring Boot kết nối Supabase.

## Chạy cục bộ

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
