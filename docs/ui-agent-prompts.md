# Prompt thiết kế và triển khai giao diện CBMS

Bộ prompt dựa trên `docs/SRS.md`, `docs/customer-order-api.md` và mã nguồn được kiểm tra ngày 16/11/2026. Agent phải kiểm tra lại trạng thái repository khi bắt đầu. Phong cách thị giác bên dưới là đề xuất, chưa phải nhận diện thương hiệu đã được phê duyệt.

## Cách sử dụng

- Trong chat mới có quyền đọc repository, dán **Prompt nền** và **một prompt phạm vi** bên dưới.
- Khuyến nghị thực hiện web nội bộ trước, tiếp theo web tra cứu khách hàng, rồi mobile. Mỗi lần chọn một lát cắt hoàn chỉnh để triển khai và kiểm chứng; không chỉ dựng trang tổng quan.
- Các đường dẫn trong prompt được tính từ thư mục gốc repository CBMS.
- Nếu công cụ chỉ thiết kế hoặc không có quyền đọc repository, cung cấp thêm SRS, tài liệu API và bản tóm tắt DTO liên quan. Yêu cầu bàn giao thiết kế/prototype, không tuyên bố đã tích hợp API hay bảo mật thực tế.

## Prompt nền — dùng cho mọi phạm vi

```text
Bạn là product designer kiêm frontend engineer của CBMS (Curtain Business Management System), ứng dụng quản lý một cửa hàng rèm may đo tại Việt Nam. Hãy tạo giao diện rõ ràng, tinh tế và thuận tiện cho công việc thực tế, rồi triển khai trong frontend hiện có theo phạm vi được giao bên dưới.

1. KHẢO SÁT TRƯỚC KHI TRIỂN KHAI

Đọc AGENTS.md và các chỉ dẫn áp dụng cho thư mục được sửa; kiểm tra git status và giữ nguyên thay đổi hiện có của người dùng. Đọc:
- docs/SRS.md: yêu cầu nghiệp vụ, tác nhân, phạm vi và mã FR/NFR.
- docs/customer-order-api.md: hợp đồng API tra cứu và yêu cầu hóa đơn.
- README.md; package.json, routes, cấu hình và các component/service hiện có của frontend được giao.
- Các controller, DTO request/response, enum, service, xử lý lỗi và test liên quan trong cbms-backend/src.

SRS xác định hành vi mong muốn; mã nguồn xác định khả năng API hiện tại. Nếu hai nguồn lệch nhau, ghi lại chênh lệch và tác động trước khi triển khai luồng bị ảnh hưởng. Không âm thầm coi một nguồn là đã thay thế nguồn kia. Kiểm tra cả các file chưa commit có liên quan.

Lập bảng ngắn: màn hình | mã FR | endpoint và DTO thực tế | sẵn sàng tích hợp / thiếu backend / xung đột nghiệp vụ. Không đoán tên trường, endpoint, enum vai trò, cơ chế đăng nhập hoặc cấu trúc lỗi. Nếu thiếu API, thiết kế được phép đi trước nhưng phải ghi rõ giới hạn trong bàn giao.

Chỉ thay đổi frontend và tài liệu phục vụ phạm vi được giao. Không sửa backend, migration, schema hoặc dữ liệu bằng SQL; không khởi động backend hay chạy context test có thể tự áp dụng Flyway. Nếu cần thay đổi backend/database, nêu đề xuất riêng; thay đổi database phải có phê duyệt cụ thể theo AGENTS.md.

2. NGƯỜI DÙNG VÀ PHẠM VI

- Chủ cửa hàng: toàn bộ chức năng và dữ liệu, web và mobile.
- Lễ tân: kho, đơn hàng và hóa đơn; tiếp khách, lập hóa đơn, web và mobile.
- Thợ may: kho và đơn hàng, web và mobile.
- Thợ lắp đặt: đơn hàng, web và mobile.
- Khách hàng: chỉ web công khai; tra cứu đơn, xem giá và yêu cầu xuất hóa đơn bằng số điện thoại, không cần tài khoản.

Đây là quyền nghiệp vụ theo SRS. Phạm vi thao tác chi tiết chưa được mô tả thì ghi thành giả định hoặc câu hỏi cần xác nhận; không tự suy ra nhân viên chỉ được xem đơn mình hay được phép thực hiện mọi thao tác trên module. Không hardcode UUID hoặc tên role chưa kiểm tra.

Hiện backend cho phép tất cả request (permitAll), chưa có luồng đăng nhập/session/JWT và chưa thực thi RBAC. Không tạo đăng nhập giả, không dùng localStorage hay ẩn menu để tuyên bố đã bảo vệ dữ liệu. Có thể xây dựng UI theo vai trò để chuẩn bị tích hợp. Nếu cần chuyển vai trò khi demo, chỉ cho phép trong chế độ demo tách biệt, không coi đó là xác thực. Luồng nội bộ chỉ được coi là sẵn sàng triển khai công khai khi backend xác thực và phân quyền thực sự.

3. HƯỚNG THỊ GIÁC

Thiết kế một công cụ vận hành cửa hàng rèm có cảm giác chỉn chu như showroom nội thất: gọn, ấm, chuyên nghiệp và dễ đọc. Dùng nền trắng ngà #F7F5F0, bề mặt trắng #FFFFFF, chữ đậm #26332E, màu hành động xanh trầm #285A48 và điểm nhấn đất nung #A75A3C. Đây là màu đề xuất; kiểm tra tương phản từng cặp trước khi dùng. Chỉ dùng texture vải rất nhẹ hoặc ảnh rèm ở trang công khai; tránh ảnh trang trí làm giảm diện tích bảng quản lý.

Typography hỗ trợ đầy đủ dấu tiếng Việt; ưu tiên font hệ thống hoặc font đã có trong dự án. Nội dung cơ bản 14–16px, tiêu đề có phân cấp, số tiền/số lượng căn phải và dùng tabular numerals. Spacing theo nhịp 4/8px, góc bo vừa phải, đường viền mảnh, shadow nhẹ. Khai báo design tokens dùng chung cho màu, chữ, spacing, radius và trạng thái.

Web nội bộ dùng sidebar, tiêu đề trang, breadcrumb khi cần và một hành động chính nổi bật theo ngữ cảnh. Bảng có cột hữu ích, bộ lọc rõ, trạng thái có chữ đi kèm màu, hành động hàng dễ tìm. Form dài dùng trang riêng; drawer cho chỉnh sửa ngắn; dialog cho xác nhận cần thiết. Không nhồi mọi màn hình vào modal.

Trên điện thoại ưu tiên thẻ thông tin và danh sách thay cho thu nhỏ bảng desktop. Tránh gradient đậm, hiệu ứng glass, nhiều thẻ KPI rỗng và biểu đồ trang trí. Không tạo thiết kế thương mại điện tử, giỏ hàng hay trang quảng cáo thay cho công cụ nghiệp vụ.

4. QUY TẮC NGHIỆP VỤ VÀ CHÊNH LỆCH ĐÃ BIẾT

- Tiền là VND; kích thước rèm tính bằng mét; số lượng vật tư theo đơn vị riêng. Nhập số theo locale rõ ràng, không làm tròn dữ liệu đầu vào tùy tiện. UUID có thể rút gọn để hiển thị, nhưng giữ nguyên giá trị gửi API; không tự tạo mã nghiệp vụ như ORD-001 khi schema không có.
- Số điện thoại Việt Nam gồm 10 chữ số bắt đầu bằng 0. Validation còn lại phải đối chiếu SRS và DTO, hiển thị lỗi ngay cạnh trường.
- Đơn mới phải có khách hàng, địa chỉ đang hoạt động thuộc khách, nhân viên tạo đang làm việc và ít nhất một rèm.
- Theo SRS: ORDERED → SEWING → SEWN → INSTALLING → COMPLETED. Chỉ ORDERED được hủy thành CANCELED; COMPLETED/CANCELED là trạng thái kết thúc. UI dùng hành động “Bắt đầu may”, “May xong”, “Bắt đầu lắp”, “Hoàn thành”, không đưa dropdown cho phép chuyển tùy ý.
- Theo SRS chỉ ORDERED được thêm/sửa/xóa rèm. Không xóa rèm cuối cùng. Người tạo đơn là thông tin chỉ đọc, không cho thêm/gỡ phân công CREATOR; phân công may/lắp phải chọn nhân viên đang làm việc.
- Xóa đơn khác với hủy nghiệp vụ: xóa chỉ khi ORDERED, chưa có biến động kho và chưa có hóa đơn.
- CHÊNH LỆCH: backend hiện chỉ chặn đổi trạng thái khi COMPLETED, chưa ép chuyển tuần tự hay khóa CANCELED; sửa rèm hiện chỉ chặn COMPLETED. UI tuân thủ SRS nhưng không được tuyên bố các quy tắc đã được bảo vệ ở server.
- CHÊNH LỆCH QUAN TRỌNG: hủy đơn theo SRS phải tự hoàn vật tư, nhưng endpoint đổi trạng thái hiện chưa làm việc đó. Không gọi endpoint rồi thông báo “đã hoàn vật tư”; không ghép nhiều lệnh xóa giao dịch kho ở client để giả lập transaction hủy. Trong chế độ tích hợp hiện tại, khóa hành động hủy có yêu cầu hoàn vật tư cho đến khi backend đáp ứng; ghi lý do trong báo cáo bàn giao. Prototype có thể mô tả trạng thái đích bằng dữ liệu demo.
- Nhập kho tăng tồn; xuất kho bắt buộc gắn đơn và không vượt tồn. Luồng nhập theo SRS chọn nhà cung cấp, dù backend hiện cho phép bỏ trống. Điều chỉnh tồn do nhập sai là thao tác riêng, không dùng thay nhập/xuất thông thường. Không biến xóa lịch sử kho thành cách xử lý hủy đơn.
- Hóa đơn theo SRS chỉ lập cho COMPLETED, tối đa một hóa đơn mỗi đơn. Backend hiện chỉ chặn CANCELED khi lập hóa đơn; UI phải giới hạn theo SRS và báo khoảng trống kiểm tra phía server.
- Công thức backend: subtotal = tổng(quantity xuất × giá vật tư hiện tại); gross = subtotal × (1 + taxRate); total = gross × (1 - discount/100). Thuế mặc định SRS là 10%, nhưng hiển thị giá trị thực tế từ API/config khi có; taxRate 0.1 là 10%, discount 10 là giảm 10%. Không tự cộng tiền công, đặt cọc, phí vận chuyển hay lợi nhuận.
- Giá cuối tùy chỉnh và sửa hóa đơn có API; nếu đưa vào UI phải ghi rõ đây là khả năng backend bổ sung, giữ giới hạn giá tùy chỉnh không vượt gross và không nhập đồng thời discount/customPrice. Không coi client preview là số tiền đã được server xác nhận. Dữ liệu hóa đơn đã lưu là nguồn hiển thị sau khi lập.
- Tra cứu công khai chưa có hóa đơn thì hiển thị “Chưa có giá”, không hiển thị 0 đồng, không suy diễn thành báo giá. Dữ liệu public không gồm hồ sơ khách, địa chỉ, phân công hay danh sách vật tư; không dùng API nội bộ để bổ sung.
- Yêu cầu xuất hóa đơn chỉ được tạo mới cho COMPLETED. Hiển thị NOT_REQUESTED/PENDING/ISSUED bằng tiếng Việt; yêu cầu lại phải dùng thông tin hiện có. Yêu cầu không tự sinh hóa đơn.
- Thống kê đơn theo tháng và doanh thu có trong SRS nhưng chưa có API chuyên biệt. Không lấy số bản ghi đang tải/phân trang làm tổng toàn hệ thống. Trong lần triển khai đầu không dựng báo cáo tài chính thật bằng các phép cộng đoán ở frontend. Nếu cần prototype, dùng fixture riêng được ghi rõ là demo.
- Decision Tree và xem thử 3D bằng Three.js mới là ý tưởng. Không tự tạo input, kết quả AI hay trình xem 3D hoạt động giả; để ngoài điều hướng chính của bản đầu.
- Ngoài phạm vi SRS: nhiều chi nhánh, tiền công, đặt cọc, công nợ, cảnh báo vật tư gần hết, AR, offline và sao lưu. Không bổ sung các module này. Chưa có tích hợp thanh toán, PDF hóa đơn, SMS/email thông báo hoặc cơ quan thuế; không hiển thị chúng như chức năng đã dùng được.

5. TƯƠNG TÁC, DỮ LIỆU VÀ KHẢ NĂNG TIẾP CẬN

Mỗi màn hình có loading, empty, error/retry, success và trạng thái disabled phù hợp. Phân biệt chưa có dữ liệu với không thể tải dữ liệu. Không báo thành công trước phản hồi server; khóa nút trong khi gửi để hạn chế gửi lặp. Không tự retry thao tác ghi không idempotent. Giữ nội dung form khi lỗi; cảnh báo rời trang nếu có thay đổi chưa lưu khi cần.

Không bịa lịch sử trạng thái hoặc thời điểm hoàn thành từ createdAt. Stepper đơn hàng chỉ phản ánh trạng thái hiện có nếu chưa có dữ liệu lịch sử. Không thêm ngày hẹn, ghi chú, tên phòng, loại vải, tiền công hoặc ảnh công trình vào payload khi DTO không hỗ trợ.

Dùng API thật cho phần có hợp đồng; fixture/mock chỉ tồn tại trong chế độ demo rõ ràng, không âm thầm thay thế khi API lỗi. Không tự tạo server pagination/search/sort/export khi endpoint không hỗ trợ; nếu lọc/phân trang client, chỉ áp dụng trên tập dữ liệu đã tải và mô tả đúng giới hạn. Response thường là {data, message}; kiểm tra riêng dạng Spring Page của hàng đợi yêu cầu hóa đơn. Không hardcode cấu trúc lỗi khi chưa đọc exception handler.

Giao diện tiếng Việt tự nhiên, nhãn ngắn, thông báo có cách khắc phục. Ngày giờ theo Asia/Ho_Chi_Minh, định dạng dd/MM/yyyy và giờ khi cần. Form có label thật; điều hướng bàn phím; focus rõ; dialog quản lý focus; icon button có tên truy cập; touch target tối thiểu khoảng 44px; không truyền nghĩa chỉ bằng màu. Kiểm tra WCAG AA và giao diện tại 390px, 768px, 1440px, không tràn ngang toàn trang.

6. YÊU CẦU KỸ THUẬT VÀ BÀN GIAO

Dùng stack hiện có: Angular/TypeScript/Tailwind cho web; Angular/Ionic/Capacitor cho mobile. Đọc phiên bản thực tế, không đổi sang React/Next hoặc cài component library chỉ để tạo layout. Tuân thủ AGENTS.md của thư mục; xác minh API framework từ dependency/source trước khi dùng các hướng dẫn có thể lệch phiên bản. Giữ và tái sử dụng luồng /set-password đã tồn tại, không làm mất xử lý token/hết hạn/đã dùng.

Tổ chức theo feature, component nhỏ, lazy routes, model typed đúng DTO, service theo nghiệp vụ và URL API từ cấu hình hiện có. State tách biệt giữa các trang, hủy request lỗi thời khi cần. Không ghi số điện thoại, token lời mời hay mật khẩu vào log hoặc lưu trữ trình duyệt không cần thiết.

Trước khi sửa, trình bày ngắn sitemap, phạm vi lát cắt đầu, bảng đối chiếu API và các giả định; sau đó thực hiện phần đã rõ, không dừng chỉ để xin duyệt các lựa chọn giao diện có thể đảo ngược. Không tự quyết những khoảng trống ảnh hưởng bảo mật hoặc dữ liệu.

Bàn giao: mã giao diện hoạt động trong phạm vi chọn; danh sách route và component chính; ma trận màn hình/FR/API; ảnh hoặc kết quả kiểm tra giao diện nếu môi trường cho phép; lệnh build/test đã chạy và kết quả thật; danh sách phần chưa tích hợp và xung đột backend. Test tập trung vào hành vi có rủi ro như giới hạn trạng thái, payload, giá chưa có, yêu cầu trùng và xử lý lỗi. Không tuyên bố chạy kiểm tra nếu chưa thực hiện. Các mục tiêu tải/thời gian phản hồi trong SRS cần đo riêng, không suy ra từ build thành công.
```

## Phạm vi A — web quản lý nội bộ

```text
Áp dụng Prompt nền. Triển khai trong cbms-web, giữ nguyên giao diện tra cứu công khai nếu đã có. Đây là ứng dụng vận hành, không phải landing page.

Kiến trúc màn hình:
- Tổng quan công việc: lối tắt tạo đơn, xem đơn và yêu cầu hóa đơn; danh sách gần đây lấy từ dữ liệu thật. Không có KPI doanh thu/thống kê không có nguồn.
- Đơn hàng: danh sách với bộ lọc trạng thái/khách/nhân viên; tạo đơn theo các bước chọn khách → chọn địa chỉ → nhập kích thước các rèm → kiểm tra và tạo. Có lối thêm khách/địa chỉ khi cần và quay lại form không mất dữ liệu.
- Chi tiết đơn: phần đầu gồm mã, trạng thái và hành động chính; stepper tiến độ; thông tin khách/địa chỉ; các khu vực rèm, phân công, vật tư đã xuất và hóa đơn. Chỉ hiển thị dữ liệu lấy được bằng API thực tế. Thiết kế tab hoặc section để không tải quá nhiều thông tin cùng lúc.
- Khách hàng: danh sách, tìm theo điện thoại/mã khi API hỗ trợ; hồ sơ và các địa chỉ nhà riêng/văn phòng; form tọa độ tùy chọn theo DTO. Không tự thêm bản đồ cần API key.
- Kho: danh mục vật tư, chi tiết, nhập kho, xuất cho đơn, lịch sử và bộ lọc; form riêng điều chỉnh tồn do nhập sai. Hiển thị đơn vị, tồn, giá và ảnh nếu có URL; có fallback ảnh.
- Nhà cung cấp: danh sách, form thêm/sửa, chi tiết và lịch sử liên quan nếu có API; xử lý lỗi không được xóa do đã có giao dịch.
- Hóa đơn: danh sách, xem theo đơn/khách, chi tiết tiền và form lập; hàng đợi yêu cầu khách với phân trang thực tế. Cho mở đơn và lập hóa đơn từ yêu cầu, sau đó tải lại trạng thái.
- Nhân viên: danh sách, chi tiết, trạng thái làm việc, vai trò và tạo/copy liên kết mời. Theo SRS, onboarding qua lời mời của chủ cửa hàng; không ưu tiên form đăng ký tài khoản công khai dù backend có API tạo user trực tiếp.
- Vai trò và quyền: các danh sách và gán/gỡ theo hợp đồng API; không tự tạo form sửa tên khi API chỉ hỗ trợ tạo/xem/xóa.
- /set-password: bảo toàn và đồng bộ phong cách màn hình hiện có, đầy đủ các trạng thái xác minh và hoàn tất lời mời.

Menu nghiệp vụ theo nhóm: Công việc (Tổng quan, Đơn hàng); Khách hàng; Kho (Vật tư, Nhập/xuất, Nhà cung cấp); Hóa đơn (Hóa đơn, Yêu cầu xuất); Quản trị (Nhân viên, Vai trò và quyền). Ẩn nhóm không phù hợp khi có ngữ cảnh vai trò đáng tin cậy; chưa có xác thực thì chỉ coi đây là cấu trúc thiết kế/demo.

Lát cắt triển khai đầu: app shell + danh sách đơn + tạo đơn + chi tiết đơn và các luồng khách/địa chỉ cần thiết. Sau khi kiểm chứng mới tiếp tục kho, hóa đơn, quản trị. Nếu giới hạn phiên làm việc, bàn giao trọn lát cắt đang làm và báo các phần còn lại; không ghi hoàn tất toàn bộ khi mới có layout.
```

## Phạm vi B — web tra cứu dành cho khách hàng

```text
Áp dụng Prompt nền. Triển khai trong cbms-web bằng layout công khai tách khỏi shell nội bộ, tối ưu điện thoại. Route đề xuất /tra-cuu và /tra-cuu/don-hang/:id; có thể điều chỉnh cho phù hợp routes hiện có. Không yêu cầu đăng nhập.

Thiết kế một trang tra cứu nhẹ, có nhận diện CBMS, tiêu đề “Theo dõi đơn hàng rèm của bạn”, một trường số điện thoại và nút “Tra cứu đơn hàng”. Dùng bàn phím điện thoại, giữ số 0 đầu, validation 10 chữ số. Nội dung không được nói rằng số điện thoại đã xác minh quyền sở hữu.

Danh sách kết quả dùng thẻ: mã đơn rút gọn, ngày tạo, trạng thái, số hạng mục rèm nếu API có danh sách và giá khi đã có hóa đơn. Có phân trang trước/sau theo khả năng endpoint; endpoint lookup trả list không có tổng số trang, không bịa totalCount. Khi trang đủ size có thể cho thử tải trang tiếp, xử lý kết quả rỗng rõ ràng.

Chi tiết chỉ gồm dữ liệu public: mã đơn, trạng thái/stepper, thời điểm tạo, danh sách chiều rộng × chiều cao (m), giá và trạng thái giá. Không có hồ sơ khách, địa chỉ, nhân viên, vật tư hoặc dữ liệu API nội bộ. Hóa đơn hiển thị subtotal, thuế, giảm giá, total và issuedAt đúng response. Nếu priceStatus=UNAVAILABLE: “Chưa có giá”, không tính giá bằng diện tích hay tự gán 0.

Khu vực yêu cầu hóa đơn:
- NOT_REQUESTED + COMPLETED: “Yêu cầu xuất hóa đơn”.
- NOT_REQUESTED + trạng thái khác: giải thích chỉ yêu cầu được khi hoàn thành.
- PENDING: “Đã gửi yêu cầu — cửa hàng đang xử lý”.
- ISSUED: “Đã xuất hóa đơn”, hiển thị dữ liệu hóa đơn sẵn có; không thêm nút tải PDF chưa có API.
Sau khi gửi, dùng response server để cập nhật UI; xử lý gửi lại không tạo mục mới. Lỗi tải trạng thái phải có thử lại, không coi lỗi là NOT_REQUESTED.

Endpoint phải đối chiếu docs/customer-order-api.md:
POST /api/v1/public/orders/lookup?page=0&size=20
POST /api/v1/public/orders/{id}/lookup
POST /api/v1/public/orders/{id}/invoice-request
POST /api/v1/public/orders/{id}/invoice-request/lookup
Body cho các POST là {phone}; size 1–100. Không đưa phone vào URL, analytics hay localStorage. Giữ tạm trong memory; refresh/deep-link chưa có phone thì yêu cầu nhập lại trước khi truy vấn. Có nút “Tra cứu số khác” để xóa trạng thái kết quả và số cũ.

Đầy đủ loading, không tìm thấy, lỗi định dạng, sai cặp mã đơn/số điện thoại, lỗi kết nối và yêu cầu đã gửi. Tránh thông báo tiết lộ đơn có tồn tại khi phone không khớp. Không tự thêm OTP, SMS hay rate limit giả; ghi rõ các hạn chế này ở báo cáo kỹ thuật. Giao diện khách không hiển thị thông tin triển khai như “thiếu migration V7”.
```

## Phạm vi C — mobile dành cho chủ cửa hàng và nhân viên

```text
Áp dụng Prompt nền. Triển khai trong cbms-mobile bằng Angular + Ionic + Capacitor theo AGENTS.md tại thư mục này; không chỉ nhúng web desktop trong WebView.

Chủ cửa hàng và nhân viên đều có thể dùng mobile theo phạm vi SRS. Bản đầu ưu tiên luồng thao tác tại cửa hàng/công trình: xem đơn, xem thông số rèm, xem phân công, cập nhật bước xử lý được phép, và nhập/xuất vật tư theo vai trò. Các nhóm quản trị/hóa đơn cần có đường truy cập cho vai trò phù hợp khi triển khai phạm vi đó; không tuyên bố mobile đã đủ toàn bộ SRS nếu mới hoàn thành các luồng ưu tiên. Khách hàng dùng web, không đưa tra cứu khách thành tab của ứng dụng nội bộ.

Dùng bottom tabs tối đa 4–5 mục theo phạm vi: Công việc, Đơn hàng, Kho khi có quyền, Thêm cho nhóm chức năng còn lại. Điều hướng ngược tự nhiên, hỗ trợ safe area và bàn phím. Danh sách dạng card, CTA đúng ngữ cảnh, form một cột, số đo/số lượng dùng bàn phím số phù hợp. Không ẩn khả năng sửa sai chỉ vì bàn phím số không nhập được dấu thập phân.

Trang Công việc có thể xem phân công theo nhân viên được chọn trong demo; khi tích hợp thật phải dùng danh tính được backend xác thực. Không tự chọn user đầu tiên hay lưu userId giả rồi gọi đó là “Công việc của tôi”. Không tự suy ra phạm vi dữ liệu nhân viên chỉ gồm đơn được giao nếu SRS chưa xác nhận.

Chi tiết đơn ưu tiên trạng thái, thông số rèm, địa chỉ từ API nội bộ được phép, phân công và hành động tiếp theo. Không thêm lịch hẹn, dẫn đường, upload ảnh, chữ ký, camera hay thông báo đẩy khi chưa có yêu cầu và hợp đồng tích hợp. Không giả lập hoàn vật tư khi hủy.

Có phản hồi mất kết nối, thử tải lại và giữ bản nháp form trong phiên khi cần; không xây dựng chế độ offline hay hàng đợi đồng bộ. Dùng chung ngôn ngữ thị giác với web nhưng tôn trọng tương tác native Ionic, không bê nguyên bảng nhiều cột xuống điện thoại.

Lát cắt đầu: app shell + danh sách đơn + chi tiết + phân công + hành động trạng thái hợp lệ. Kiểm tra viewport điện thoại trước; chỉ yêu cầu kiểm tra Android/iOS nếu môi trường thực sự có công cụ tương ứng, phân biệt kết quả browser responsive với kết quả native.
```

## Prompt kiểm tra sau khi agent triển khai

```text
Rà soát giao diện CBMS vừa tạo theo Prompt nền và phạm vi đã chọn. Đối chiếu SRS, controller/DTO/service và diff thực tế. Lập bảng lỗi có bằng chứng: màn hình/thao tác, hành vi hiện tại, yêu cầu mong muốn, mức ảnh hưởng, vị trí mã liên quan.

Ưu tiên kiểm tra: endpoint/payload bịa; mock bị dùng như dữ liệu thật; đăng nhập/phân quyền giả; sai công thức hoặc đơn vị tiền; giá chưa có bị hiển thị 0; hủy đơn không hoàn vật tư nhưng báo thành công; sửa rèm sai trạng thái; lộ dữ liệu nội bộ trong trang public; mất dữ liệu form; nút không hoạt động; phân trang/tổng số bản ghi sai; khả năng tiếp cận và tràn bố cục trên điện thoại.

Sửa các lỗi frontend trong phạm vi đã giao, chạy kiểm tra thích hợp và báo kết quả thực tế. Không sửa backend hoặc database để làm UI có vẻ hoàn chỉnh. Nếu backend chưa đáp ứng nghiệp vụ, ghi rõ blocker và giới hạn hành động tương ứng. Phân biệt bằng chứng đọc source, test tự động, kiểm tra trình duyệt và tích hợp backend thật; không gộp thành lời khẳng định đã kiểm chứng toàn hệ thống.
```
