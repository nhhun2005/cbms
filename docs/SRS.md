BỘ GIÁO DỤC VÀ ĐÀO TẠO

ĐẠI HỌC CẦN THƠ

TRƯỜNG CÔNG NGHỆ THÔNG TIN VÀ TRUYỀN THÔNG

ĐẶC TẢ YÊU CẦU PHẦN MỀM

NIÊN LUẬN CHUYÊN NGÀNH

CT250H

CBMSHỆ THỐNG QUẢN LÝ KINH DOANH RÈM CỬA

Giảng viên hướng dẫn: TS. Trương Xuân Việt

Sinh viên thực hiện:

Nguyễn Hà Huân

MSSV: B2303869

Học kỳ: 1    Năm học: 2026–2027

Cần Thơ, tháng 11 năm 2026

# TÓM TẮT

Tài liệu trình bày đặc tả yêu cầu phần mềm của Hệ thống quản lý kinh doanh rèm cửa CBMS trong khuôn khổ học phần CT250H – Niên luận chuyên ngành, dưới sự hướng dẫn của TS. Trương Xuân Việt. CBMS phục vụ một cửa hàng, liên kết thông tin khách hàng, đơn hàng, phân công may và lắp đặt, vật tư, nhập xuất kho và hóa đơn. Chủ cửa hàng và nhân viên sử dụng web hoặc ứng dụng di động; khách hàng tra cứu đơn hàng bằng số điện thoại trên web, xem chi tiết, giá và yêu cầu xuất hóa đơn mà không cần tài khoản. Tài liệu xác định luồng trạng thái đơn hàng, điều kiện hủy và hoàn kho, phạm vi truy cập, thống kê và các giới hạn thời gian đáp ứng.

# MỤC LỤC

# DANH MỤC BẢNG

# DANH MỤC HÌNH

# DANH MỤC CHỮ VIẾT TẮT

| Ký hiệu | Ý nghĩa |

| --- | --- |

| AI | Trí tuệ nhân tạo |

| API | Giao diện lập trình ứng dụng |

| CBMS | Curtain Business Management System |

| FR | Yêu cầu chức năng |

| NFR | Yêu cầu phi chức năng |

| SRS | Đặc tả yêu cầu phần mềm |

| VND | Đồng Việt Nam |



Bảng 1. Chữ viết tắt sử dụng trong tài liệu

# CHƯƠNG 1 GIỚI THIỆU

## 1.1 Đặt vấn đề và mục đích tài liệu

Hoạt động kinh doanh rèm may đo cần sự phối hợp giữa tiếp nhận khách hàng, lập đơn hàng, may và lắp đặt. Các bước này sử dụng chung thông tin khách hàng, kích thước rèm, nhân viên phụ trách và vật tư. Việc liên kết thông tin đơn hàng với biến động kho, hóa đơn và doanh thu là cơ sở để theo dõi quá trình thực hiện đơn hàng và tránh ghi nhận không nhất quán giữa các nghiệp vụ.

CBMS được xác định để hỗ trợ các hoạt động đó cho một cửa hàng. Kênh tra cứu trên web cho phép khách theo dõi các đơn hàng của mình mà không cần tài khoản. SRS là căn cứ chung để chủ dự án, người phát triển và người kiểm thử thống nhất hành vi, phạm vi và điều kiện nghiệm thu phần mềm.

## 1.2 Mục tiêu

Xác định các chức năng quản lý khách hàng, đơn hàng, hạng mục rèm, phân công công việc, nhập xuất kho, nhà cung cấp và hóa đơn cùng các liên kết dữ liệu cần bảo đảm.

Thống nhất luồng đơn hàng tuần tự, điều kiện hủy và hoàn vật tư; phân biệt hủy nghiệp vụ với xóa bản ghi.

Xác định các nhóm người dùng và kênh sử dụng; bảo đảm quyền truy cập được đặc tả theo phạm vi đã xác nhận.

Cung cấp căn cứ kiểm chứng yêu cầu tải đồng thời và thời gian đáp ứng, gắn yêu cầu với nguồn và nội dung còn cần làm rõ.

Ghi nhận ý tưởng Decision Tree và xem thử 3D để làm cơ sở đặc tả bổ sung, chưa tự xác định đầu vào, thuật toán huấn luyện hoặc thao tác giao diện chưa được chốt.

## 1.3 Phạm vi và sản phẩm tài liệu

CBMS phục vụ một cửa hàng rèm cửa, hỗ trợ quản lý từ tiếp nhận khách, lập đơn hàng, phân công may và lắp đặt, sử dụng vật tư đến lập hóa đơn và theo dõi doanh thu. Khách hàng dùng website để tra cứu đơn hàng bằng số điện thoại, xem chi tiết và giá, đồng thời yêu cầu xuất hóa đơn.

Phạm vi gồm tài khoản nội bộ, vai trò và quyền; khách hàng và địa chỉ; đơn hàng, thông số rèm và phân công; vật tư, nhà cung cấp và kho; hóa đơn; thống kê số lượng đơn hàng trong tháng và doanh thu. Hai chức năng ở mức ý tưởng là gợi ý loại vải bằng Decision Tree và ghép mô hình rèm 3D vào ảnh nhà khách hàng bằng Three.js.

Ngoài phạm vi: nhiều chi nhánh, tiền công, đặt cọc, công nợ, cảnh báo vật tư gần hết, AR, làm việc offline và chức năng sao lưu.

## 1.4 Thuật ngữ nghiệp vụ

| Thuật ngữ | Ý nghĩa |

| --- | --- |

| Rèm | Hạng mục của đơn hàng, có chiều rộng và chiều cao tính bằng mét |

| Vật tư | Hàng hóa hoặc nguyên vật liệu có đơn vị, giá và số lượng tồn |

| Biến động kho | Ghi nhận một lần thay đổi số lượng vật tư, như nhập hoặc xuất |

| Phân công | Gắn nhân viên với đơn hàng theo công việc tạo đơn hàng, may hoặc lắp đặt |

| Hóa đơn | Chứng từ thể hiện giá trị đơn hàng đã hoàn thành trong phạm vi CBMS |

| Decision Tree | Thuật toán cây quyết định dùng cho ý tưởng gợi ý loại vải |

| Three.js | Thư viện được chọn để hiển thị mô hình rèm 3D trên ảnh nhà khách |



Bảng 2. Thuật ngữ nghiệp vụ CBMS

## 1.5 Bố cục tài liệu

Chương 1 trình bày mục đích, mục tiêu, phạm vi và thuật ngữ nghiệp vụ. Chương 2 mô tả tổng quan hệ thống, chức năng, tác nhân, môi trường vận hành và mô hình lớp nghiệp vụ. Chương 3 đặc tả yêu cầu chức năng, yêu cầu phi chức năng và các luồng nghiệp vụ chính bằng sơ đồ hoạt động và lưu đồ.

# CHƯƠNG 2 MÔ TẢ TỔNG QUAN

## 2.1 Bối cảnh sản phẩm

CBMS được xây dựng cho hoạt động kinh doanh rèm của một cửa hàng độc lập. Hệ thống có kênh quản lý nội bộ trên web và mobile, cùng kênh tra cứu trên web cho khách hàng. Thông tin khách, đơn hàng, công việc, kho và hóa đơn được liên kết để theo dõi việc thực hiện đơn hàng và doanh thu.

Web sử dụng Angular; ứng dụng di động sử dụng Angular, Ionic và Capacitor; backend sử dụng Java 21, Spring Boot và PostgreSQL. Three.js được lựa chọn để ghép mô hình rèm 3D vào ảnh nơi lắp đặt rèm. Hiện tại chưa có giao diện người dùng; dự án tập trung hoàn thiện backend trước khi thiết kế giao diện web và ứng dụng di động.

## 2.2 Chức năng sản phẩm

Quản lý tài khoản nội bộ, vai trò và quyền. Chỉ chủ cửa hàng được tạo liên kết đăng ký tài khoản cho nhân viên. Nhân viên sử dụng liên kết này để hoàn tất đăng ký với thông tin và vai trò do chủ cửa hàng chỉ định.

Quản lý khách hàng và địa chỉ lắp đặt đơn hàng.

Lập đơn hàng, quản lý thông số từng hạng mục rèm, phân công công việc may và lắp đặt, theo dõi trạng thái thực hiện đơn hàng.

Quản lý vật tư, nhà cung cấp, nhập xuất kho và sửa sai số lượng nhập liệu.

Lập và tra cứu hóa đơn; tiếp nhận yêu cầu xuất hóa đơn của khách.

Thống kê số lượng đơn hàng theo tháng và doanh thu theo tháng hoặc năm. Doanh thu được tính từ hóa đơn của các đơn hàng đã Hoàn thành.

Cho phép khách hàng nhập số điện thoại để tra cứu danh sách đơn hàng, chi tiết đơn hàng và giá của từng đơn hàng mà không cần tài khoản.

Ghi nhận ý tưởng gợi ý loại vải bằng thuật toán Decision Tree và xem thử rèm 3D trên ảnh nhà của khách hàng bằng Three.js.

## 2.3 Tác nhân và phạm vi truy cập

Chủ cửa hàng và nhân viên sử dụng cả web và ứng dụng di động. Khách hàng chỉ sử dụng web và không cần tài khoản. Các quyền trong bảng sau xác định phạm vi nghiệp vụ.

| Tác nhân | Kênh sử dụng | Phạm vi đã xác nhận |

| --- | --- | --- |

| Chủ cửa hàng | Web và mobile | Toàn bộ chức năng và dữ liệu |

| Lễ tân | Web và mobile | Kho, đơn hàng và hóa đơn; tiếp khách và lập hóa đơn |

| Thợ may | Web và mobile | Kho và đơn hàng |

| Thợ lắp đặt | Web và mobile | Đơn hàng |

| Khách hàng | Web | Tra cứu các đơn hàng của mình bằng số điện thoại, xem chi tiết và giá, yêu cầu xuất hóa đơn |



Bảng 3. Tác nhân và phạm vi truy cập

## 2.4 Môi trường vận hành và ràng buộc

Hệ thống phục vụ một cửa hàng và bắt buộc có kết nối Internet.

Nền tảng gồm trình duyệt web, Android và iOS.

Tiền tệ là VND; kích thước rèm tính bằng mét; vật tư có đơn vị theo loại.

Thuế mặc định là 10 phần trăm.

Hệ thống phục vụ ít nhất 50 người đồng thời.

Không cung cấp chế độ offline hoặc chức năng sao lưu.

## 2.5 Các yếu tố phụ thuộc

Các kênh sử dụng cần kết nối Internet để trao đổi dữ liệu với backend. Chức năng gợi ý loại vải phụ thuộc tập dữ liệu đã có để xây dựng mô hình Decision Tree. Chức năng xem thử rèm 3D phụ thuộc ảnh nơi lắp đặt rèm do khách hàng cung cấp và mô hình rèm 3D.

## 2.6 Mô hình lớp nghiệp vụ

Các sơ đồ lớp dưới đây trình bày các thực thể và liên kết chính từ backend, chia thành ba nhóm để bảo đảm khả năng đọc. Các thuộc tính được chọn là những thông tin liên quan trực tiếp đến nghiệp vụ; sơ đồ không trình bày các phương thức truy cập dữ liệu hoặc chi tiết triển khai. Một lớp xuất hiện ở nhiều hình vẫn là cùng một thực thể trong hệ thống.

CustomerInformation biểu diễn khách hàng; CustomerAddress biểu diễn địa chỉ; Order biểu diễn đơn hàng; Curtain biểu diễn hạng mục rèm. Invoice và InvoiceRequest lần lượt biểu diễn hóa đơn và yêu cầu xuất hóa đơn. Mỗi đơn hàng phải có ít nhất một rèm. Liên kết địa chỉ trong backend hiện cho phép để trống, nhưng khi lập đơn hàng theo yêu cầu FR-ORD-01 phải chọn địa chỉ đang hoạt động của khách hàng.

![Sơ đồ 1](diagrams/srs/diagram-0.png)

Hình 1. Sơ đồ lớp nghiệp vụ

![Sơ đồ 2](diagrams/srs/diagram-1.png)

Hình 2. Sơ đồ lớp tài khoản và phân công

![Sơ đồ 3](diagrams/srs/diagram-2.png)

Hình 3. Sơ đồ lớp vật tư và kho

User là tài khoản nội bộ, liên kết với Role và Permission để xác định phạm vi chức năng. OrderAssignment liên kết nhân viên với đơn hàng và vai trò công việc. Material, Supplier và StockMovement quản lý vật tư, nhà cung cấp và biến động kho. Biến động nhập kho gắn với nhà cung cấp; biến động xuất vật tư gắn với đơn hàng. Không sử dụng quan hệ kế thừa giữa khách hàng và tài khoản nhân viên vì hai loại đối tượng có cách sử dụng hệ thống khác nhau.

# CHƯƠNG 3 YÊU CẦU CỤ THỂ

## 3.1 Giao diện bên ngoài

Hiện tại chưa có giao diện người dùng. Giao diện web và ứng dụng di động sẽ được thiết kế sau khi hoàn thiện backend.

## 3.2 Yêu cầu chức năng

### 3.2.1 Tài khoản và phân quyền

| Mã yêu cầu | Chức năng | Yêu cầu |

| --- | --- | --- |

| FR-USR-01<br> | Tạo và xem tài khoản nội bộ | Hệ thống hỗ trợ quản lý thông tin và danh sách tài khoản nội bộ. Chỉ chủ cửa hàng được tạo liên kết để nhân viên đăng ký tài khoản theo yêu cầu FR-INV-01. Thông tin tài khoản gồm họ tên, số điện thoại, mật khẩu và vai trò được chỉ định. Hệ thống từ chối số điện thoại đã có tài khoản hoặc vai trò không tồn tại. |

| FR-USR-02<br> | Cập nhật thông tin họ tên và trạng thái làm việc của nhân viên | Khi đổi tên, người dùng phải cung cấp mật khẩu của tài khoản được cập nhật. Hệ thống cho phép cập nhật trạng thái làm việc của nhân viên để ghi nhận nhân viên nghỉ việc hoặc đi làm lại. |

| FR-INV-01 | Tạo và sử dụng liên kết đăng ký | Chủ cửa hàng tạo liên kết đăng ký cho nhân viên với họ tên, số điện thoại và vai trò được chỉ định. Nhân viên truy cập liên kết để đặt mật khẩu và hoàn tất tạo tài khoản. Khi tạo lại lời mời cho cùng số điện thoại, lời mời trước mất hiệu lực. Hệ thống từ chối tạo lời mời nếu số điện thoại đã có tài khoản hoặc vai trò không tồn tại; từ chối sử dụng liên kết không hợp lệ, đã hết hạn hoặc đã được sử dụng. |

| FR-RBAC-01<br> | Phân quyền truy cập chức năng hệ thống | Khách hàng không được phép truy cập và sử dụng các chức năng quản lý nội bộ của hệ thống. Nhân viên chỉ được phép sử dụng các chức năng hệ thống theo đúng vai trò được phân công. |

| FR-RBAC-02<br> | Quản lý vai trò, quyền và gán quyền | Người dùng có thẩm quyền có thể tạo và xem vai trò, quyền; gán hoặc gỡ vai trò cho người dùng; gán hoặc gỡ quyền cho vai trò. Tên của vai trò và tên của quyền không được trùng lặp trong từng danh mục tương ứng. Khi thực hiện gán, các đối tượng người dùng, vai trò và quyền phải tồn tại trên hệ thống. Khi gán mới vai trò hoặc quyền, hệ thống phải giữ nguyên các liên kết hiện có khác. |

| FR-RBAC-03 | Xóa vai trò và quyền | Hệ thống từ chối xóa vai trò vẫn còn được gán cho người dùng. Hệ thống từ chối xóa quyền vẫn còn thuộc một vai trò. |



Bảng 4. Yêu cầu tài khoản và phân quyền

### 3.2.2 Khách hàng và địa chỉ

| Mã yêu cầu | Chức năng | Yêu cầu |

| --- | --- | --- |

| FR-CUS-01 | Quy định thông tin khách hàng | Khi người dùng tạo hoặc cập nhật thông tin khách hàng, họ tên khách hàng phải có độ dài từ 2 đến 100 ký tự; số điện thoại phải là số điện thoại Việt Nam gồm đúng 10 chữ số, bắt đầu bằng chữ số 0 và không được trùng lặp trong hệ thống. |

| FR-CUS-02 | Tìm kiếm và xem danh sách khách hàng cùng địa chỉ | Người dùng có thể tìm kiếm khách hàng theo mã khách hàng hoặc số điện thoại; xem danh sách khách hàng và danh sách địa chỉ tương ứng của khách hàng. |

| FR-CUS-03<br> | Quản lý danh sách địa chỉ của khách hàng | Mỗi khách hàng có thể có nhiều địa chỉ với phân loại là nhà riêng hoặc văn phòng. Người dùng có thể thêm, sửa, ngừng dùng hoặc kích hoạt lại địa chỉ của khách hàng. Nội dung địa chỉ phải có độ dài từ 1 đến 255 ký tự. Thông tin tọa độ là tùy chọn, nhưng nếu nhập thì người dùng phải cung cấp đủ cặp tọa độ gồm vĩ độ trong khoảng [-90, 90] và kinh độ trong khoảng [-180, 180]. |

| FR-CUS-05<br> | Tra cứu thông tin đơn hàng trên website | Khách hàng truy cập website có thể tra cứu thông tin bằng số điện thoại mà không cần đăng nhập tài khoản; xem danh sách đơn hàng, chi tiết đơn hàng và giá tương ứng của đơn hàng. |

| FR-CUS-06 | Yêu cầu xuất hóa đơn | Khách hàng sử dụng số điện thoại của mình để gửi yêu cầu xuất hóa đơn cho đơn hàng đã Hoàn thành. Hệ thống ghi nhận yêu cầu theo đơn hàng và cho phép tra cứu tình trạng chưa yêu cầu, chờ xuất hoặc đã xuất hóa đơn. Nếu đơn hàng đã có yêu cầu hoặc đã có hóa đơn, hệ thống trả lại thông tin tương ứng mà không tạo thêm yêu cầu trùng lặp. Chủ cửa hàng hoặc lễ tân tiếp nhận yêu cầu và thực hiện xuất hóa đơn. |



Bảng 5. Yêu cầu khách hàng và tra cứu đơn hàng

### 3.2.3 Đơn hàng và hạng mục rèm

| Mã yêu cầu | Chức năng | Yêu cầu |

| --- | --- | --- |

| FR-ORD-01 | Tạo đơn hàng mới | Người dùng có thể tạo đơn hàng mới với các điều kiện: khách hàng phải tồn tại trong hệ thống, địa chỉ lắp đặt phải đang hoạt động và thuộc về khách hàng đó, người tạo đơn hàng phải đang trong trạng thái làm việc, và đơn hàng phải có ít nhất 1 rèm. Khi tạo thành công, đơn hàng ở trạng thái 'Đã đặt' và hệ thống tự động ghi nhận người tạo đơn hàng. |

| FR-ORD-02 | Xem và lọc danh sách đơn hàng | Người dùng có thể xem danh sách đơn hàng và chi tiết đơn hàng; lọc danh sách đơn hàng theo trạng thái đơn hàng, theo khách hàng hoặc theo nhân viên được phân công. |

| FR-ORD-03<br> | Chuyển trạng thái xử lý đơn hàng | Người dùng chỉ được phép chuyển trạng thái đơn hàng sang bước kế tiếp theo đúng trình tự: 'Đã đặt' -> 'Đang may' -> 'May xong' -> 'Đang lắp' -> 'Hoàn thành', hệ thống không cho phép lùi trạng thái hoặc nhảy cóc qua các bước. Đơn hàng ở trạng thái 'Đã đặt' được phép chuyển sang trạng thái hủy. |

| FR-ORD-04<br> | Quy định hủy và mở lại đơn hàng | Người dùng chỉ được phép hủy đơn hàng khi đơn hàng đang ở trạng thái 'Đã đặt'. Khi hủy đơn hàng, hệ thống tự động hoàn trả lại số lượng vật tư đã xuất cho đơn hàng đó. Kể từ trạng thái 'Đang may' trở đi, đơn hàng không được phép hủy. Đơn hàng đã ở trạng thái 'Hoàn thành' hoặc 'Đã hủy' thì hệ thống không cho phép mở lại. |

| FR-ORD-05 | Sửa địa chỉ lắp đặt và xóa đơn hàng | Người dùng có thể sửa địa chỉ lắp đặt của đơn hàng sang một địa chỉ khác đang hoạt động của cùng khách hàng khi đơn hàng chưa ở trạng thái 'Hoàn thành'. Người dùng chỉ được phép xóa đơn hàng khi đơn hàng đang ở trạng thái 'Đã đặt', chưa có biến động kho và chưa phát sinh hóa đơn. |

| FR-CUR-02<br> | Quản lý hạng mục rèm trong đơn hàng | Hệ thống cho phép xem các hạng mục rèm trong đơn hàng. Chỉ khi đơn hàng ở trạng thái Đã đặt, người dùng mới được thêm rèm, xóa rèm hoặc sửa chiều rộng và chiều cao của rèm. Đơn hàng phải luôn có ít nhất một hạng mục rèm. Khi đơn hàng ở trạng thái khác Đã đặt, hệ thống không cho phép thêm, xóa hoặc sửa kích thước rèm. |



Bảng 6. Yêu cầu đơn hàng và rèm

| Trạng thái hiện tại | Trạng thái tiếp theo được phép |

| --- | --- |

| Đã đặt | Đang may hoặc Đã hủy |

| Đang may | May xong |

| May xong | Đang lắp |

| Đang lắp | Hoàn thành |

| Hoàn thành | Không có |

| Đã hủy | Không có |



Bảng 7. Các chuyển trạng thái đơn hàng được phép

### 3.2.4 Phân công công việc

| Mã yêu cầu | Chức năng | Yêu cầu |

| --- | --- | --- |

| FR-ASG-01 | Phân công nhân viên cho đơn hàng | Người dùng có thể gán nhân viên đang trong trạng thái làm việc vào đơn hàng để thực hiện công việc. |

| FR-ASG-02<br> | Xem và quản lý phân công nhân viên cho đơn hàng | Người dùng có thể xem danh sách phân công theo đơn hàng hoặc theo nhân viên; có thể gỡ phân công may hoặc gỡ phân công lắp đặt đối với nhân viên. Người tạo đơn hàng được hệ thống tự động ghi nhận khi lập đơn hàng, không được thêm hoặc gỡ bỏ như nhân viên được phân công. |



Bảng 8. Yêu cầu phân công

### 3.2.5 Vật tư nhà cung cấp và nhập xuất kho

| Mã yêu cầu | Chức năng | Yêu cầu |

| --- | --- | --- |

| FR-MAT-01 | Quản lý danh mục vật tư | Người dùng có thể tạo mới, xem danh sách và chi tiết, chỉnh sửa thông tin và xóa vật tư trong hệ thống. |

| FR-MAT-02 | Điều chỉnh số lượng tồn kho vật tư do sai sót nhập liệu | Người dùng có thể chỉnh sửa số lượng tồn kho của vật tư để khắc phục các sai sót trong quá trình nhập liệu; thao tác điều chỉnh này không thay thế cho các hoạt động nhập kho hoặc xuất kho thông thường. |

| FR-SUP-01 | Quản lý danh mục nhà cung cấp | Người dùng có thể tạo mới, xem danh sách và chi tiết, chỉnh sửa thông tin và xóa nhà cung cấp. Tên nhà cung cấp và thông tin liên hệ không được để trống, độ dài không vượt quá 100 ký tự. Tên nhà cung cấp không được trùng lặp. Thông tin liên hệ phải là định dạng email hợp lệ hoặc số điện thoại gồm 10 chữ số bắt đầu bằng chữ số 0. Hệ thống không cho phép xóa nhà cung cấp khi đã có giao dịch phát sinh. |

| FR-STK-01<br> | Ghi nhận biến động kho thông thường | Hệ thống tự động ghi nhận thông tin biến động kho đối với các hoạt động nhập kho và xuất kho vật tư thông thường của người dùng. |

| FR-STK-02 | Nhập kho vật tư từ nhà cung cấp | Người dùng có thể thực hiện nhập kho vật tư từ nhà cung cấp đã có trong hệ thống. |

| FR-STK-03 | Ghi nhận đơn hàng nhận khi xuất kho vật tư | Khi người dùng thực hiện xuất kho vật tư, hệ thống bắt buộc phải ghi nhận thông tin đơn hàng tiếp nhận số vật tư xuất đó. |

| FR-STK-04 | Tra cứu tồn kho và lịch sử biến động kho | Người dùng có thể xem số lượng tồn kho của vật tư, chi tiết các biến động kho và lịch sử biến động kho; cho phép lọc lịch sử theo vật tư, nhà cung cấp, loại giao dịch nhập kho hoặc xuất kho, và khoảng thời gian. |



Bảng 9. Yêu cầu vật tư và kho

### 3.2.6 Hóa đơn

| Mã yêu cầu | Chức năng | Yêu cầu |

| --- | --- | --- |

| FR-BIL-02 | Tạo và tính toán giá trị hóa đơn cho đơn hàng | Hệ thống cho phép lập tối đa một hóa đơn cho một đơn hàng đã Hoàn thành và liên kết hóa đơn với khách hàng của đơn hàng đó. Hệ thống từ chối lập trùng hóa đơn cho cùng đơn hàng. Tiền vật tư được tính bằng tổng của từng số lượng vật tư đã xuất cho đơn hàng nhân với giá hiện tại của vật tư tương ứng. Hệ thống cộng tiền thuế vào tiền vật tư, sau đó áp dụng tỷ lệ giảm giá để xác định tổng tiền hóa đơn. Thuế suất mặc định là 10%; đơn vị tiền tệ là VND. |

| FR-BIL-05 | Xem hóa đơn theo đơn hàng hoặc theo khách hàng | Người dùng có thể xem danh sách và chi tiết hóa đơn theo đơn hàng hoặc theo khách hàng. |



Bảng 10. Yêu cầu hóa đơn

### 3.2.7 Thống kê

| Mã yêu cầu | Chức năng | Yêu cầu |

| --- | --- | --- |

| FR-STAT-01 | Thống kê số lượng đơn hàng theo tháng | Chủ cửa hàng có thể xem thống kê số lượng đơn hàng theo tháng, phân loại theo khách hàng hoặc theo nhân viên; nếu nhân viên có tham gia vào đơn hàng thì đơn hàng đó được tính là 1 đơn hàng đối với nhân viên đó. |

| FR-STAT-02<br> | Thống kê doanh thu theo thời gian | Chủ cửa hàng có thể xem thống kê doanh thu theo tháng hoặc theo năm, được tính toán từ các hóa đơn của các đơn hàng đã ở trạng thái 'Hoàn thành'. |



Bảng 11. Yêu cầu thống kê

### 3.2.8 Các ý tưởng chức năng

| Mã yêu cầu | Chức năng | Yêu cầu |

| --- | --- | --- |

| FR-REC-01 | Gợi ý loại vải phù hợp | Chức năng dự kiến sử dụng mô hình máy học dựa trên thuật toán Decision Tree và dữ liệu đã có để gợi ý loại vải phù hợp với nhà của khách hàng. Nội dung hiện được ghi nhận ở mức ý tưởng. |

| FR-3D-01 | Xem thử rèm 3D trên ảnh nhà | Chức năng dự kiến sử dụng Three.js để ghép mô hình rèm 3D vào ảnh nhà của khách hàng, giúp khách hàng hình dung rèm tại nơi lắp đặt. Nội dung hiện được ghi nhận ở mức ý tưởng. |



Bảng 12. Ý tưởng gợi ý vải và xem thử 3D

## 3.3 Yêu cầu phi chức năng

| Mã yêu cầu | Chức năng | Yêu cầu |

| --- | --- | --- |

| NFR-PERF-01 | Tải đồng thời | Hệ thống phải phục vụ tối thiểu 50 người dùng đồng thời. |

| NFR-PERF-02 | Thao tác thường | Thời gian chờ kết quả mỗi thao tác thông thường không được vượt 3 giây. |

| NFR-PERF-03 | Thống kê | Thời gian chờ thao tác thống kê không được vượt 10 giây. |

| NFR-PERF-04 | Gợi ý vải | Khi được triển khai, thời gian chờ gợi ý vải không được vượt 5 giây.  |

| NFR-DATA-01 | Nhất quán kho | Nhập, xuất và hoàn vật tư phải nhất quán với tồn và lịch sử liên quan. Hủy thành công một đơn hàng không được hoàn lặp cùng lượng vật tư khi gửi lại yêu cầu. |

| NFR-COMP-01 | Nền tảng sử dụng | Hệ thống hướng đến hỗ trợ trình duyệt web, Android và iOS. Chủ cửa hàng và nhân viên sử dụng web hoặc ứng dụng di động; khách hàng sử dụng web để tra cứu đơn hàng và yêu cầu xuất hóa đơn. |



Bảng 13. Yêu cầu phi chức năng

| Nhóm thao tác | Thời gian tối đa | Điều kiện đã xác nhận |

| --- | --- | --- |

| Quản lý và tra cứu thông thường | 3 giây | Phục vụ ít nhất 50 người dùng đồng thời |

| Thống kê | 10 giây | Phục vụ ít nhất 50 người dùng đồng thời |

| Gợi ý loại vải | 5 giây | Khi chức năng được triển khai; ít nhất 50 người dùng đồng thời |



Bảng 14. Giới hạn thời gian đáp ứng

## 3.4 Các luồng nghiệp vụ chính

Các hình dưới đây mô tả hoạt động phối hợp giữa người tham gia và hệ thống, sau đó mô tả trình tự xử lý của cùng nghiệp vụ bằng lưu đồ. Các sơ đồ tập trung vào luồng đơn hàng, nhập xuất kho và yêu cầu xuất hóa đơn. Đây là mô tả hành vi nghiệp vụ, chưa phải thiết kế màn hình.

### 3.4.1 Quản lý vòng đời đơn hàng

Đơn hàng được lập ở trạng thái Đã đặt. Khi tiếp tục thực hiện, trạng thái đi lần lượt qua Đang may, May xong, Đang lắp và Hoàn thành. Nhánh hủy chỉ áp dụng ở Đã đặt và phải hoàn vật tư đã xuất. Việc thêm, xóa hoặc sửa kích thước rèm chỉ được thực hiện khi Đã đặt.

![Sơ đồ 4](diagrams/srs/diagram-3.png)

Hình 4. Sơ đồ hoạt động Đơn hàng

![Sơ đồ 5](diagrams/srs/diagram-4.png)

Hình 5. Lưu đồ Đơn hàng

### 3.4.2 Nhập và xuất vật tư

Nhân viên cung cấp thông tin vật tư và số lượng. Nhập kho phải ghi nhận nhà cung cấp và tăng tồn kho; xuất kho phải ghi nhận đơn hàng nhận vật tư và giảm tồn kho. Cả hai luồng đều phải lưu biến động kho tương ứng. Sửa sai số lượng do nhập liệu là chức năng riêng, không thay thế luồng nhập xuất thông thường.

![Sơ đồ 6](diagrams/srs/diagram-5.png)

Hình 6. Sơ đồ hoạt động Nhập xuất kho

![Sơ đồ 7](diagrams/srs/diagram-6.png)

Hình 7. Lưu đồ Nhập xuất kho

### 3.4.3 Tra cứu đơn hàng và yêu cầu xuất hóa đơn

Khách hàng tra cứu bằng số điện thoại để xem các đơn hàng của mình. Khách hàng có thể gửi yêu cầu xuất hóa đơn cho đơn hàng đã Hoàn thành. Chủ cửa hàng hoặc lễ tân tiếp nhận yêu cầu và lập hóa đơn; hệ thống tính tổng tiền và trả thông tin hóa đơn. Khi yêu cầu hoặc hóa đơn đã tồn tại, hệ thống sử dụng thông tin hiện có để tránh tạo trùng.

![Sơ đồ 8](diagrams/srs/diagram-7.png)

Hình 8. Sơ đồ hoạt động Tra cứu và xuất hóa đơn

![Sơ đồ 9](diagrams/srs/diagram-8.png)

Hình 9. Lưu đồ Tra cứu và xuất hóa đơn

# TÀI LIỆU THAM KHẢO

[1] IEEE, IEEE Std 830-1998, IEEE Recommended Practice for Software Requirements Specifications.
