# HaNoi Realty

HaNoi Realty là website mua bán nhà riêng, nhà phố, đất thổ cư và chung cư tại Hà Nội.

**Tài liệu này mô tả yêu cầu sản phẩm và các phương án dự kiến.** Khi làm tính năng, hãy đọc mã nguồn và schema Supabase, bao gồm các chính sách RLS, để xác minh luồng đã triển khai và quyền truy cập thực tế của từng vai trò.

## Người dùng và cấu trúc website

Ba nhóm khách hàng là chủ nhà, cộng tác viên (CTV)/môi giới và người mua. Admin kiểm duyệt và vận hành website. Trưởng phòng kinh doanh (TPKD) là quyền mở rộng của môi giới để phân công công việc và quản lý đội nhóm.

Sơ đồ website gồm Trang chủ, Tìm kiếm, Tin tức, Về chúng tôi, Đăng tin, Tài khoản, Bảng điều khiển và Quản trị.

## Hồ sơ bán và giao dịch

1. Chủ nhà gửi hồ sơ bán. Admin kiểm tra và phản hồi cho chủ nhà.
2. Mỗi căn có một hồ sơ và một mã BDS. Nhiều CTV đủ điều kiện có thể cùng khai thác căn đó trong kho hàng.
3. Người mua có thể lưu các căn quan tâm vào Giỏ nhà. Chủ nhà và CTV trực tiếp tư vấn, dẫn khách xem nhà và thương lượng.
4. Website hỗ trợ theo dõi lịch xem, hợp đồng và đối soát.

## Mã định danh và giới thiệu

| Mã | Ý nghĩa |
| --- | --- |
| BDS | Mã căn |
| MG | Mã môi giới hoặc TPKD, đồng thời là mã giới thiệu |
| CN | Mã chủ nhà |
| HD | Mã hợp đồng |

Khách nhập mã MG để xem thông tin và xác nhận người giới thiệu. Nếu người giới thiệu và người phụ trách giao dịch là hai người khác nhau, hệ thống ghi nhận riêng từng vai trò. Hai CTV cần thống nhất cách chia phí theo thỏa thuận của từng giao dịch.

## Doanh thu và phân chia phí dự kiến

Doanh thu dự kiến gồm gói CTV 189.000 đồng/tháng, gói TPKD 499.000 đồng/tháng và phần phí môi giới mà nền tảng được hưởng.

Các tỷ lệ dưới đây tính trên **phí môi giới**. TPKD chỉ được hưởng phí khi có đóng góp được ghi nhận.

| Nguồn khách | Có TPKD tham gia | Nền tảng | CTV | TPKD |
| --- | --- | ---: | ---: | ---: |
| CTV | Không | 25% | 75% | 0% |
| CTV | Có | 25% | 65% | 10% |
| Nền tảng | Không | 40% | 60% | 0% |
| Nền tảng | Có | 35% | 55% | 10% |

## Trung tâm giao dịch và chi trả dự kiến

Trung tâm dự kiến theo dõi các khoản tiền đã nhận, đang giữ, đã phân chia, có thể rút và đã chi trả. Người nhận có thể tạo lệnh rút tiền về tài khoản ngân hàng.

Trước khi triển khai thực tế, cần xác nhận phạm vi các khoản tiền nền tảng được giữ và phương án tích hợp với đối tác thanh toán.
