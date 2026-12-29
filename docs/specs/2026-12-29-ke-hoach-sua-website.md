# HaNoi Realty — Kế hoạch sửa và nghiệm thu website

Ngày lập 29/12/2026 · Mốc mã nguồn 5941de5 · Đang triển khai luồng trình bày. Còn chờ kiểm tra trên Supabase thật.

Phạm vi gồm các trang, API, quyền, dữ liệu và tích hợp phục vụ website. Đối chiếu [nghiệp vụ](../PROJECT_CONTEXT.md) và [thuật ngữ](../../GLOSSARY.md). Mỗi ô chỉ được đánh dấu khi có bằng chứng trên môi trường thử nghiệm. Các tên bảng và API mới dưới đây là đề xuất. Phải kiểm tra schema đang chạy trước khi viết migration.

### Kết quả kiểm tra bản trình bày ngày 29/12

- [x] Đối chiếu kết nối tại máy phát triển. Tên miền dự án Supabase trả ENOTFOUND, khóa dịch vụ đang là giá trị mẫu. API kho hàng trả 503. Cần xác nhận lại cấu hình trước khi chạy thật.
- [x] Kiểm tra TypeScript, kiểm tra khoảng trắng Git và phản hồi từ localhost. 14 yêu cầu thiếu phiên vào các API riêng bị trả 401, kể cả yêu cầu tự khai quyền Admin.
- [x] Kiểm tra 21 tình huống với danh tính và dữ liệu thử trong bộ nhớ. Có kiểm tra chủ nhà gửi lại yêu cầu, tin chờ duyệt, từ chối sai quyền, duyệt, lưu căn, đặt lịch trùng và lỗi lưu.
- [x] Thử SQL hai lần trên PostgreSQL cục bộ với các bảng lấy từ lib/supabase/schema.sql. Kiểm tra duyệt, lưu, giành cùng khung giờ, xác nhận, hủy, đặt lại và thông báo. Phần không gian chỉ dùng cột văn bản thay thế trong bài thử.
- [x] Chrome cục bộ với màn hình 390 và 1440 px. Đã thử mở trang đăng nhập, đăng ký, tìm kiếm, đăng tin và kiểm tra chuyển hướng khi chưa đăng nhập. Kiểm tra kích thước trang chỉ xác nhận chiều ngang.
- [ ] Đối chiếu schema thực tế và quyền hiện có trước khi chạy [SQL thử nghiệm](../migrations/20261229_firebase_demo_flow.sql). Chọn đúng dự án staging, sao lưu trước. Tệp thay đổi quyền truy cập trực tiếp từ trình duyệt và ràng buộc trạng thái. Đối chiếu cả bảng users với profiles, trigger cấp mã cũ và lịch trùng. Chưa chạy trên máy chủ thật.
- [ ] Điền NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY hoặc NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY và SUPABASE_SERVICE_ROLE_KEY trong .env.local của môi trường thử. Chỉ đặt khóa dịch vụ ở máy chủ. Khởi động lại Next.js. Kiểm tra GET /api/listings?status=active trả 200 và đọc được dữ liệu.
- [ ] Firebase Authentication cần bật Email/Password hoặc Google, cho phép tên miền trình bày và kiểm tra project ID. Tạo tài khoản mới theo vai trò. Với Admin và tài khoản cũ phải liên kết UID đã kiểm chứng vào đúng UUID trong public.users và rà quyền cũ. Không cấp Admin qua biểu mẫu hoặc theo email chưa xác minh.
- [ ] Nghiệm thu bằng ba phiên trình duyệt riêng. Chủ nhà gửi hồ sơ có ảnh và giấy tờ, tải lại xem trạng thái chờ duyệt. Admin xem hồ sơ riêng, duyệt. Người mua tìm theo mã BDS, lưu Giỏ nhà, tải lại, đặt lịch ngày mai. Chủ nhà mở Bảng điều khiển → Lịch hẹn, xác nhận. Khách tải lại thấy kết quả. Kiểm tra trực tiếp Supabase với cùng các ID, thử mất mạng, đặt trùng và đổi tài khoản.
- [ ] Xác minh riêng Firebase OAuth/OTP, Storage, thông báo trên hai thiết bị, mã MG và hồ sơ tài khoản cũ. Tiếp tục các phần còn lại theo từng mục bên dưới.

## 01. Chặn lỗi nghiêm trọng và lập danh sách kiểm thử

- [ ] Ghi nhận phiên bản triển khai, kiểm tra DNS, kết nối Supabase từ localhost và máy chủ triển khai. Phân biệt sai địa chỉ dự án, dự án tạm dừng, lỗi mạng và lỗi quyền. Dùng dự án thử nghiệm riêng cho Firebase, Supabase, Storage và cổng thanh toán.
- [ ] Sao lưu dữ liệu, chính sách, hàm, trigger và danh mục file. Thử phục hồi trên môi trường tách biệt. Ghi số bản ghi, khóa ngoại bị thiếu, số dư theo tài khoản trước khi sửa.
- [ ] Liệt kê từng trang trong app, nút, API, bảng, quyền, dữ liệu mẫu và cách kiểm tra sau khi tải lại. Tìm cả mock, localStorage, bộ nhớ tiến trình, nút chỉ hiện toast, liên kết trống và trang thử thanh toán. Gắn trạng thái chưa kiểm tra, lỗi, bị chặn hoặc đạt.
- [ ] Chặn tạm thao tác cấp Admin, xem danh sách khách, duyệt chi và cập nhật tài khoản khác nếu máy chủ chưa xác minh được quyền. Ưu tiên app/api/sync-user, finances, referral, broker/leads/register. Kiểm tra cả đường gọi trực tiếp Supabase và các chính sách cho khách chưa đăng nhập.
- [ ] Chuẩn bị người mua A/B, chủ nhà A/B, hai CTV cùng nhóm, CTV ngoài nhóm, TPKD, Admin, tài khoản bị khóa và gói hết hạn. Dùng dữ liệu thử có thể xóa theo mã đợt kiểm tra.

**Nghiệm thu:** có bản phục hồi đã thử, xác định được môi trường đang kết nối, khách lạ bị chặn khi yêu cầu dữ liệu riêng, trang công khai vẫn đọc được tin đã duyệt.

## 02. Thống nhất Firebase đăng nhập và Supabase lưu dữ liệu

Hiện AuthPageContent dùng nhiều nhà cung cấp qua hai SDK, AppContext nghe hai phiên, một số API dùng Supabase Auth. Chuyển đồng bộ cả giao diện lẫn máy chủ để tránh đăng nhập thành công nhưng gửi hồ sơ bị 401.

- [ ] Đối chiếu docs/database-schema.sql, lib/supabase/schema.sql, migration_missing.sql, docs/migrations, docs/identification_codes.sql và scripts/supabase-migrations.sql với database thật. Chốt bảng hồ sơ chính, quan hệ users/profiles, trạng thái active/pending, tên vai trò agent/broker và các mã cũ. Lưu migration có thứ tự và sinh lại types từ schema đã kiểm tra.
- [ ] Giữ UUID nội bộ và khóa ngoại hiện có. Ánh xạ Firebase UID kiểu text duy nhất tới UUID tài khoản qua bảng riêng có ràng buộc duy nhất hai chiều. Không ép UID thành UUID. Lập danh sách tài khoản trùng, email chưa xác minh và hồ sơ thiếu liên kết.
- [ ] Chạy thử chuyển tài khoản cũ. Với người đã có Supabase Auth, yêu cầu chứng minh quyền sở hữu tài khoản cũ và phiên Firebase mới trước khi liên kết. Trường hợp không chứng minh được chuyển sang hỗ trợ xác minh. Chuẩn bị quy trình thiết lập lại mật khẩu qua Firebase. Đối chiếu tin, giỏ, mã MG/CN, hợp đồng và số dư trước/sau. Chạy lại không sinh tài khoản phụ.
- [ ] Triển khai Firebase Email/mật khẩu và Google, xác minh email, quên mật khẩu, đổi mật khẩu, đăng xuất, khôi phục phiên và xử lý tài khoản bị vô hiệu hóa. Kiểm tra Facebook/Apple đang có trên form, cấu hình Firebase và thử từng nút trước khi mở cho khách. Gỡ đường dự phòng tự chuyển sang Supabase Auth sau khi chuyển tài khoản thành công.
- [ ] Dùng một nguồn trạng thái Firebase trong lib/context/AppContext.tsx. Khi đổi tài khoản, hủy truy vấn cũ, xóa dữ liệu riêng trong bộ nhớ, ngắt kênh realtime và tải lại hồ sơ đúng UID. Bỏ cơ chế cấp quyền từ dữ liệu tài khoản lưu trên trình duyệt.
- [ ] Cấu hình Supabase Third-Party Auth cho đúng Firebase project. Truyền ID token mới qua accessToken cho truy vấn phía trình duyệt, cấu hình claim role=authenticated theo hướng dẫn Supabase và làm mới token sau khi cấp claim. Tách quyền ứng dụng khỏi claim kỹ thuật này.
- [ ] Next.js xác minh Firebase ID token bằng Firebase Admin cho API. Với trang riêng render trên server, dùng cookie phiên Firebase HttpOnly, Secure trên HTTPS, SameSite và bảo vệ CSRF khi tạo/hủy phiên. Kiểm tra thu hồi phiên cho thao tác nhạy cảm. Cookie Firebase chỉ dùng cho server, truy vấn Supabase theo người dùng dùng ID token hợp lệ. Khi cookie hết hạn yêu cầu tạo lại phiên đã xác minh.
- [ ] Thay chính sách auth.uid() = id phụ thuộc UUID cũ bằng đối chiếu sub dạng text và dự án phát hành token với bảng liên kết đã bảo vệ. Chặn mặc định khi thiếu liên kết. Kiểm thử SELECT, INSERT, UPDATE, DELETE, Storage và Realtime theo từng vai trò. Giới hạn quyền sửa cột nhạy cảm. Chỉ dùng khóa đặc quyền trong tác vụ máy chủ đã kiểm tra quyền.
- [ ] Kiểm tra cấu hình thiếu, xóa cơ chế dùng khóa mẫu để chạy tiếp, rà soát khóa đặc quyền từng đưa vào repo và thay khóa đã lộ nếu có. Phân biệt biến Firebase công khai dùng cho SDK với khóa quản trị.

**Nghiệm thu:** cùng tài khoản trên điện thoại và máy tính thấy cùng UUID, mã và dữ liệu. Đăng nhập lại nhiều lần tạo đúng một hồ sơ. Khi đổi từ A sang B, B không thấy giỏ hoặc hồ sơ của A. Token sai dự án, hết hạn, bị thu hồi và tài khoản bị khóa bị từ chối phù hợp. Thử tài khoản cũ trước khi ngừng luồng cũ.

Tham chiếu [Supabase và Firebase Auth](https://supabase.com/docs/guides/auth/third-party/firebase-auth), [xác minh ID token](https://firebase.google.com/docs/auth/admin/verify-id-tokens), [phiên máy chủ](https://firebase.google.com/docs/auth/admin/manage-cookies).

## 03. Hồ sơ, phân quyền và quy tắc lưu dữ liệu

- [ ] Tách hồ sơ công khai, liên hệ riêng, hồ sơ xét duyệt, thành viên nhóm, gói dịch vụ và quyền Admin. Chủ nhà/người mua có thể sử dụng chức năng theo quyền được cấp. TPKD là quyền quản lý bổ sung của môi giới. Chuyển giao diện vai trò không tự cấp quyền.
- [ ] Xây quy trình CTV nộp hồ sơ → chờ duyệt → bổ sung/được duyệt/từ chối → tạm khóa hoặc phục hồi. TPKD có bước duyệt riêng. Xác định điều kiện vào kho theo phê duyệt và hiệu lực gói. Dùng quyền thử nghiệm có ngày hết hạn để kiểm thử trước khi nối cổng tiền.
- [ ] Cấp mã CN, MG, BDS, HD bằng cơ sở dữ liệu, giữ mã cũ hợp lệ, kiểm tra va chạm và giới hạn độ dài. CTV lên TPKD giữ mã MG. Ghi lịch sử người thao tác, trước/sau, thời gian và lý do cho thay đổi quyền.
- [ ] Chuẩn hóa API bằng Zod và kiểu trong types/. Thành công trả { success: true, data }, lỗi trả { success: false, error: { code, message } }. Kiểm tra cả error của Supabase và số dòng được tác động. 401 thiếu phiên, 403 thiếu quyền, 404 không thấy, 409 xung đột, 422 sai dữ liệu, 429 quá tần suất, 503 dịch vụ tạm lỗi.
- [ ] Server Components tải nội dung công khai và dữ liệu có kiểm tra phiên. Client Components xử lý biểu mẫu, bản đồ và tương tác. Dữ liệu riêng không dùng bộ nhớ đệm chung. Mọi thao tác ghi phải kiểm tra lại quyền tại API và cơ sở dữ liệu.
- [ ] Thay dữ liệu mẫu lần lượt theo từng đợt dưới đây. Chỉ dùng localStorage cho tùy chọn và nháp đã tách theo tài khoản. Không tự đưa dữ liệu mẫu cũ lên Supabase. Cho người dùng xem và xác nhận bản nháp cần khôi phục. Giao diện có trạng thái đang tải, trống, lỗi, thử lại và đang chờ xác nhận.

| Vai trò | Được làm | Giới hạn cần thử |
| --- | --- | --- |
| Khách | Xem tin công khai, tìm kiếm, đọc tin tức | Không xem hồ sơ pháp lý, khách hàng, tiền hoặc tin chưa duyệt |
| Người mua | Quản lý giỏ, nhu cầu, mã MG, lịch và giao dịch của mình | Không xem lịch hoặc dữ liệu người mua khác |
| Chủ nhà | Gửi, bổ sung, theo dõi căn và lịch liên quan | Không tự duyệt hoặc sửa căn người khác |
| CTV | Khai thác kho đủ điều kiện, quản lý khách được giao, xác nhận đóng góp | Không lấy danh sách khách CTV khác bằng mã MG |
| TPKD | Phân công, xem báo cáo trong nhóm được giao | Không xem nhóm khác hoặc mặc nhiên nhận phí |
| Admin | Duyệt theo quyền vận hành, giải quyết tranh chấp, đối soát | Mọi thay đổi nhạy cảm phải có lịch sử và kiểm tra quyền |

**Nghiệm thu:** kiểm tra cả nút giao diện, URL trực tiếp, API và RLS bằng hai người dùng khác nhau. Quyền bị thu hồi có hiệu lực cả khi người dùng vẫn mở trang.

## 04. Chủ nhà gửi hồ sơ → Admin duyệt → kho chung

- [ ] Hợp nhất /post-property, các bước [step], /listings/create và màn hình tạo của Admin vào cùng dịch vụ. Giữ liên kết cũ. Lưu nháp theo chủ nhà, kiểm tra giá VND, diện tích, loại, địa chỉ, tọa độ và giấy tờ. Đánh dấu vị trí ước lượng khi chỉ biết khu vực.
- [ ] Lưu ảnh và giấy tờ vào Supabase Storage. Tách ảnh được phép công khai khỏi giấy tờ riêng tư. Kiểm tra tệp, dung lượng, quyền đọc, URL tạm và dọn file tải dở. Lưu đường dẫn tệp gắn với hồ sơ.
- [ ] Sửa listing-service, CreateListingWizard và API. Gửi một lần có mã chống trùng, lưu thành công mới xóa nháp. Nếu mất mạng giữa chừng, tra lại theo mã yêu cầu rồi cho gửi lại. Chủ nhà thấy trạng thái và mã tiếp nhận trên thiết bị khác.
- [ ] Tách yêu cầu gửi bán khỏi căn chuẩn khi cần. Đối chiếu địa chỉ chuẩn hóa, căn/tầng, thửa đất, tọa độ và hồ sơ liên quan. Admin quyết định gộp hoặc giữ riêng, bảo toàn lịch sử và quyền. Hai căn cùng tòa không tự động bị gộp.
- [ ] Triển khai trạng thái nháp → chờ duyệt → cần bổ sung/từ chối/đã duyệt → tạm ẩn/đã bán/hết hạn. Lưu lý do, người duyệt, phiên bản, giá và điều kiện phí chủ nhà xác nhận. Khi sửa nội dung quan trọng, duyệt lại và kiểm soát phiên bản đang công khai.
- [ ] Tách truy vấn active, author=me và quản trị. Giữ điều kiện chủ sở hữu khi xử lý lỗi. Sửa yêu cầu status=all trong AppContext. Loại tin mẫu khỏi tìm kiếm, trang chủ, trang chi tiết và kho CTV. Đồng bộ khi duyệt, ẩn, bán và khi mở lại trang.

**Nghiệm thu:** gửi hai lần cùng hồ sơ chỉ tạo một yêu cầu. Admin yêu cầu bổ sung, chủ nhà sửa và gửi lại, Admin duyệt. Hai CTV cùng thấy một mã BDS. Khách chỉ thấy bản duyệt. Khi Supabase lỗi, giao diện giữ nháp và cho thử lại.

## 05. Tìm nhà, Giỏ nhà và nhu cầu mua

- [ ] Dùng chung truy vấn cho trang chủ, /search, /mua-ban, khu vực, tuyến phố, chi tiết theo ID và slug. Kiểm tra liên kết đang có ở /cho-thue và tách bộ lọc mua/thuê. Giữ phạm vi mua bán tại Hà Nội theo tài liệu.
- [ ] Thống nhất bộ lọc giá, diện tích, loại nhà, địa bàn, mã BDS, phân trang, sắp xếp và URL khi quay lại. Đối chiếu số lượng thẻ và điểm bản đồ. PostGIS dùng kinh độ trước, vĩ độ sau, EPSG:4326, chỉ mục GiST. Khi thiếu tọa độ, vẫn cho xem thông tin phù hợp và ghi rõ thiếu vị trí.
- [ ] Kiểm tra tiện ích lân cận, lớp quy hoạch, chỉ đường, chia sẻ, gọi điện và thông tin riêng. Khi nhà cung cấp bản đồ lỗi, danh sách vẫn dùng được. Hiển thị nguồn, ngày dữ liệu và trạng thái thiếu dữ liệu bản đồ.
- [ ] Giỏ nhà lưu duy nhất theo người mua và căn. Hợp nhất danh sách khách vãng lai khi người dùng đồng ý. Cho bỏ lưu, hiển thị căn đã bán hoặc bị ẩn theo quyền. Đồng bộ giữa thiết bị.
- [ ] Nối /buyer-request, /api/buyer-requests và /admin/buyer-requests. Người mua tạo, sửa, đóng nhu cầu. Admin kiểm tra và phân công. CTV được giao thấy thông tin phù hợp, đề xuất căn, ghi nhận phản hồi. Bảo vệ số điện thoại và lịch sử khách.

**Nghiệm thu:** lọc đúng tập căn đã duyệt, mở link trên điện thoại đúng căn, lưu trên máy này thấy trên máy khác. Một nhu cầu đi từ người mua đến Admin, đến đúng CTV và quay về người mua.

## 06. Mã MG, CRM, lịch xem và thông báo

- [ ] Tra MG chỉ trả thông tin công khai tối thiểu. Khách nhập hoặc mở link giới thiệu, xem đúng người rồi xác nhận. Lưu người xác nhận, thời gian máy chủ, nguồn, căn nếu có và bằng chứng. Giữ lịch sử khi đổi người phụ trách. Chốt phạm vi hiệu lực mã theo khách hay theo căn trước khi chuyển dữ liệu cũ.
- [ ] Thay dữ liệu máy trong broker-state-service và broker-curated-service bằng bản ghi Supabase. Nối khách hàng, căn, người giới thiệu, người phụ trách, ghi chú, lịch chăm sóc và danh sách căn đề xuất. CRM lọc theo quyền, xử lý khách trùng mà không mất nguồn giới thiệu.
- [ ] Hợp nhất /api/bookings và /api/appointments về cùng nghiệp vụ. Lưu lịch thật và sự kiện gửi thông báo trong một giao dịch. Bỏ chủ nhà mặc định u1. Kiểm tra căn còn khả dụng, người tham gia, giờ Việt Nam, thời lượng, trùng khung giờ và gửi lại yêu cầu.
- [ ] Cho phép đề nghị, xác nhận, đổi giờ, hủy, hoàn thành, vắng mặt và ghi kết quả xem. Chốt quy tắc độc quyền khung giờ theo căn/người dẫn trước khi áp đặt ràng buộc. Lưu bằng chứng xem và người xác nhận.
- [ ] Tạo hộp thông báo theo người nhận với liên kết trực tiếp, đã đọc, số chưa đọc, thử gửi lại và chống gửi trùng. Khi thông báo lỗi, lịch đã lưu vẫn tra được. Khi mất kết nối realtime, truy vấn lại khi trở về trang.

**Nghiệm thu:** khách xác nhận A, B dẫn xem, cả hai vai trò vẫn đúng sau khi đổi máy. Hai yêu cầu đồng thời cùng khung giờ độc quyền chỉ có một xác nhận. Hủy và đặt lại được. Lỗi lưu lịch không trả 201. Người ngoài không thấy số điện thoại và bằng chứng.

## 07. Đội nhóm, hợp đồng và giao dịch

- [ ] Nối màn hình thành viên, mời/rời nhóm, phân công, công việc, báo cáo và thu nhập với Supabase. Xác minh quyền TPKD và thành viên theo thời điểm. Khi đổi nhóm giữ lịch sử giao dịch và thu hồi quyền xem khách cũ theo quy định.
- [ ] Từ lịch xem hoặc CRM tạo giao dịch liên kết BDS, CN, người mua, MG giới thiệu, MG phụ trách, TPKD và nguồn khách. Theo dõi thương lượng, đặt cọc, hợp đồng, hoàn tất, hủy và tranh chấp. Chặn hai giao dịch cùng xác nhận bán một căn. Khi bán, cập nhật kho và xử lý các lịch tương lai.
- [ ] Lưu mã HD duy nhất, phiên bản tài liệu, bên tham gia, ngày, trạng thái và bằng chứng xác nhận. Phân quyền đọc/tải từng tài liệu. Đối chiếu màn hình agreements, contracts, transactions và deals với cùng giao dịch.
- [ ] Ghi riêng đóng góp TPKD và thỏa thuận hai CTV. Các bên xác nhận đúng phiên bản trước khi chốt. Khi có tranh chấp, tạm dừng phần tiền liên quan, Admin lưu căn cứ giải quyết và thông báo kết quả.

**Nghiệm thu:** TPKD giao việc cho B trong nhóm, khách do A giới thiệu vẫn giữ A. Hai bên xem cùng mã HD và phiên bản chia phí. TPKD ngoài nhóm không truy cập được. Giao dịch hủy không tự tạo hoa hồng khả dụng.

## 08. Gói dịch vụ, MoMo và VNPay

- [ ] Dùng một danh mục gói cho /pricing, trang môi giới, dashboard, Admin và API tạo đơn. Đối chiếu 189.000 đồng/tháng cho CTV và 499.000 đồng/tháng cho TPKD. Xác nhận phạm vi miễn tháng đầu, điều kiện gia hạn và cách chuyển gói trước khi mở thu phí.
- [ ] Lưu đơn, chủ tài khoản, phiên bản giá, số tiền VND, thời hạn và trạng thái. Máy chủ tính giá. Kiểm tra quyền được duyệt độc lập với thanh toán. Hết hạn vẫn xem được lịch sử và các khoản đã phát sinh.
- [ ] Rà cả đường dẫn VNPay cũ/mới, MoMo tạo đơn, IPN, tra cứu và trang quay lại. Xác minh phản hồi đối tác bằng SDK/quy trình chính thức, khớp đơn, số tiền, đơn vị tiền và trạng thái. Dùng sự kiện duy nhất và giao dịch cơ sở dữ liệu để kích hoạt gói đúng một lần.
- [ ] Trình duyệt chỉ hiển thị trạng thái đã ghi nhận. Xử lý đóng tab, thông báo đến chậm, lặp, sai thứ tự, hủy, hoàn và đối soát. Nếu giữ chuyển khoản QR thủ công, tách trạng thái đã gửi chứng từ và đã xác nhận tiền vào. Giới hạn trang test ở môi trường thử.

**Nghiệm thu:** thử riêng từng cổng trên sandbox. Gửi lại thông báo ba lần chỉ gia hạn một lần. Đổi số tiền, truy cập trực tiếp trang thành công hoặc chỉ nhấn “Đã chuyển khoản” không kích hoạt gói. Quyền kho thay đổi đúng theo duyệt và thời hạn.

## 09. Hoa hồng, đối soát và rút tiền

- [ ] Đối chiếu mọi hàm tính và màn hình với bảng dưới. Dùng phí môi giới thực thu đã đối soát, lưu phiên bản quy tắc theo giao dịch, tính VND nguyên và quy tắc làm tròn bảo toàn tổng tiền. Loại công thức cố định cũ khỏi luồng mới sau khi kiểm tra nơi dùng. Giữ bằng chứng số tiền của giao dịch đã chốt.

| Nguồn khách | TPKD có đóng góp xác nhận | Nền tảng | Quỹ CTV | TPKD |
| --- | --- | ---: | ---: | ---: |
| CTV | Không | 25% | 75% | 0% |
| CTV | Có | 25% | 65% | 10% |
| Nền tảng | Không | 40% | 60% | 0% |
| Nền tảng | Có | 35% | 55% | 10% |

- [ ] Nếu hai CTV khác nhau, phân bổ trong quỹ CTV theo thỏa thuận được xác nhận. Thiếu thỏa thuận thì chờ đối soát. Không tự chia đôi. Ví dụ phí 100 triệu, khách CTV có TPKD, thỏa thuận minh họa 40/60 trong quỹ 65 triệu cho ra 26 và 39 triệu.
- [ ] Nối finances, income, admin/payments và tài khoản ngân hàng với sổ giao dịch. Theo dõi đã nhận, đang giữ, đã phân bổ, có thể rút và đã trả. Mỗi bút toán có nguồn, người hưởng và mã đối chiếu. Sửa sai bằng bút toán điều chỉnh có lịch sử.
- [ ] Lệnh rút kiểm tra tài khoản ngân hàng, khóa số dư trong cùng giao dịch, duyệt/từ chối, gửi đối tác, chờ xác nhận, thành công/thất bại. Nếu chưa rõ kết quả phải tra cứu trước khi gửi lại. Hoàn số dư đúng một lần khi đã xác nhận thất bại. Tách người tạo và người duyệt lệnh.
- [ ] Chỉ mở chi trả thật sau khi chốt khoản được giữ, đơn vị giữ tiền, đối tác, phương thức đối soát và quy trình hoàn/hủy. Tách tiền đặt cọc, giá mua nhà, phí thành viên và phí môi giới. Kiểm thử bằng dữ liệu sandbox trong thời gian chờ.

**Nghiệm thu:** chạy cả bốn dòng, trường hợp một/hai CTV, TPKD chưa xác nhận, phí lẻ, thu từng phần, tranh chấp và hoàn tiền. Hai lệnh rút đồng thời không làm âm số dư. Tổng các khoản đã chia khớp phí, số tiền đã trả khớp xác nhận đối tác.

## 10. Hoàn thiện các trang còn lại và vận hành

- [ ] Nối bài viết Admin với /news và chi tiết tin, nháp, xem trước, xuất bản, gỡ, ảnh, tác giả, đường dẫn cũ. Kiểm tra Về chúng tôi, liên hệ, menu, chân trang, điều hướng sau đăng nhập, nút chia sẻ, trang 404 và offline.
- [ ] Đối chiếu từng thẻ số liệu ở dashboard, Admin, báo cáo đội nhóm với bản ghi nguồn. Kiểm tra lọc thời gian Việt Nam, phân trang, tìm kiếm, xuất dữ liệu nếu có nút. Mọi thay đổi ở Admin về người dùng, gói, cài đặt và tin phải được phản ánh sau tải lại.
- [ ] Kiểm kê các tiện ích bản đồ, báo cáo, xuất PDF, quy hoạch và công cụ khác có trên giao diện. Kiểm tra dữ liệu đầu vào, quyền, nguồn, hạn mức, lỗi dịch vụ và kết quả tải về. Ghi cụ thể tính năng còn thiếu nhà cung cấp hoặc cần quyết định phạm vi. Không dùng kết quả mẫu thay cho dữ liệu thật.
- [ ] Kiểm tra desktop và điện thoại ở 360, 390, 768 và 1440 px. Thử bàn phím, cuộn, bộ lọc, bản đồ, tải ảnh, nút cố định, nút quay lại và mất mạng. Kiểm tra cache offline sau đăng xuất. Rà tiêu đề, liên kết chuẩn, sitemap và chặn lập chỉ mục trang riêng.

## Mô hình dữ liệu và hợp đồng kỹ thuật đề xuất

Ưu tiên tái sử dụng bảng thật. Các nhóm sau mô tả dữ liệu cần có, tránh tạo bộ bảng thứ hai cho cùng nghiệp vụ.

| Nhóm | Khóa và quy tắc chính |
| --- | --- |
| Tài khoản | user_id UUID, firebase_uid text duy nhất, quyền được duyệt, trạng thái khóa, mã CN/MG duy nhất, thành viên nhóm có thời hạn |
| Kho | hồ sơ gửi bán, căn chuẩn, phiên bản, tài liệu, lịch sử duyệt, quan hệ nhiều CTV với một căn, tọa độ geography(Point,4326) |
| Khách | giỏ duy nhất theo user_id và listing_id, nhu cầu mua, giới thiệu có xác nhận, người phụ trách, ghi chú và quyền chia sẻ |
| Lịch | thời gian timestamptz, khoảng giờ, trạng thái, người tham gia, bằng chứng, thông báo chờ gửi và khóa chống gửi lặp |
| Giao dịch | deal_id, mã HD, nguồn khách, người tham gia, thỏa thuận và tỷ lệ theo phiên bản, tranh chấp |
| Tiền | đơn gói, sự kiện đối tác duy nhất, phí thực thu, chi tiết phân bổ, bút toán VND bigint, tài khoản nhận, lệnh rút và lịch sử |

Hợp đồng dưới đây là phương án chuyển đổi. Giữ tương thích các đường dẫn cũ đến khi chuyển hết nơi gọi. Kiểu dữ liệu trong types/, kiểu Supabase sinh từ schema, kiểm tra đầu vào bằng Zod ở máy chủ.

| Điểm gọi | Dữ liệu vào | Kết quả cần trả |
| --- | --- | --- |
| POST /api/sync-user, GET /api/me | Token Firebase đã xác minh, trường hồ sơ cho phép | UUID, mã, quyền thực tế và trạng thái hồ sơ |
| GET/POST /api/listings | Bộ lọc theo quyền hoặc hồ sơ, mã yêu cầu | Danh sách phân trang hoặc ID và trạng thái đã lưu |
| PATCH /api/listings/[id] | Phiên bản, thay đổi, lý do | Bản mới hoặc lỗi xung đột |
| POST /api/referral | Mã MG, xác nhận, ngữ cảnh căn | Mã ghi nhận và thời điểm |
| POST /api/appointments | Căn, khoảng giờ, tham chiếu giới thiệu, mã yêu cầu | ID lịch và trạng thái |
| POST /api/deals | Căn, khách, người phụ trách, xác nhận liên quan | ID giao dịch và bước tiếp theo |
| POST /api/payment/{provider}/create | Mã gói, chu kỳ, mã yêu cầu | Mã đơn, đường dẫn thanh toán |
| GET /api/finances, POST /api/withdrawals | Phạm vi được cấp hoặc số tiền, tài khoản nhận, mã yêu cầu | Số dư theo trạng thái hoặc ID lệnh rút |

## 11. Kiểm thử cuối và phát hành

- [ ] Từng đợt chạy kiểm tra kiểu, lint, build, localhost và kiểm thử liên quan. Ghi cách tái hiện, kết quả mong đợi/thực tế, ảnh đã che dữ liệu riêng, mã bản ghi thử và lỗi còn mở. Kiểm tra cả mạng lỗi, dữ liệu trống, thao tác lặp, hai thiết bị và tài khoản bị thu hồi quyền.
- [ ] Chạy xuyên suốt bằng các phiên đăng nhập độc lập: chủ nhà gửi → Admin trả bổ sung → duyệt → hai CTV vào kho → khách lưu và xác nhận A → B dẫn xem → TPKD xác nhận đóng góp → ký HD → chia phí → rút thử → Admin đối soát. Chạy lại với khách nền tảng và giao dịch hủy.
- [ ] So sánh số hồ sơ, quyền, mã cũ, số lịch, hợp đồng, tổng tiền và file trước/sau chuyển đổi. Thử khôi phục và quay lại phiên bản tương thích schema. Nếu lệch tiền hoặc lộ dữ liệu, dừng thao tác liên quan, giữ bằng chứng, đối soát trước khi mở lại.
- [ ] Bàn giao danh sách từng trang/nút với kết quả đạt, lỗi hoặc bị chặn, lý do và bằng chứng. Chỉ đánh dấu hoàn tất toàn website khi mọi luồng trong phạm vi đã được thử, không còn dữ liệu giả trong luồng thật và các tích hợp cần thiết đã xác minh. Báo cáo riêng phần mới thử sandbox.

**Thứ tự phụ thuộc:** 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09 → 10 → 11. Sau 03 có thể làm nội dung công khai và cấu hình thanh toán thử. Sau 04 có thể thử kho với quyền thử nghiệm. Chỉ nghiệm thu quyền gói thật sau 08 và quyết toán sau 09.
