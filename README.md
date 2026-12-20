# Pháp Sư Thành Trì

Giữ cổng trên ba đường tiến quân qua sông. Lính khiên đỡ hai đòn trực diện, dơi bay nhanh, pháp sư hồi máu cho đồng đội và yêu tinh ôm bom tăng tốc sát cổng. Quái tinh nhuệ ánh cam khỏe hơn. Cứ 5 đợt có trùm theo vòng Gà Trùm → Vua Heo Đá → Gà Trùm → Nữ Hoàng Dơi. Khi còn nửa máu, trùm nổi giận. Canh lúc đạn tới để bật Hộ thuẫn.

## Đấu bạn bè

1. Chọn **Đấu bạn bè (PvP)**, nhập biệt danh rồi chọn **Tạo phòng**. Dùng **Sao chép link** để gửi lời mời hoặc đọc mã phòng 6 ký tự cho bạn. Giữ trang trò chơi mở.
2. Người bạn mở link hoặc nhập mã ở **Vào phòng**. Biệt danh được lưu trên trình duyệt. Nếu muốn chơi bằng cử chỉ, chọn **Bật camera**. Khi đã thấy tên nhau, cả hai chọn **Sẵn sàng**.
3. Mỗi thành có 1.000 HP. Mỗi vòng, hai người nhận ba lá phép gồng ngẫu nhiên (có thể gồm Hố Đen) và lần lượt tấn công. Trong 12 giây, làm cử chỉ trên một lá hoặc giữ phím **1**, **2**, **3** tương ứng rồi thả. Gồng càng lâu, sát thương càng cao. Hết giờ sẽ mất lượt.
4. Khi phòng thủ, **xòe cả hai lòng bàn tay**, rồi **nắm cả hai tay** khi vòng xanh thu về trùng vòng vàng. Với bàn phím, giữ rồi thả **phím cách** lúc đó. Lệch tối đa 0,25 giây sẽ chặn hoàn hảo, tối đa 0,5 giây sẽ giảm một nửa sát thương. Mỗi đòn chỉ được chặn một lần.

Thành về 0 HP trước sẽ thua. Cả hai có thể chọn **Đấu lại**. Để tập riêng, chọn **Luyện chặn** ngay trong màn hình tạo phòng. Máy sẽ liên tục tấn công, không cần kết nối với người khác.

Máy chủ công cộng của PeerJS chỉ giúp hai trình duyệt thiết lập kết nối. Biệt danh và các sự kiện nhỏ của trận đấu đi trực tiếp qua WebRTC. Video và tọa độ bàn tay chỉ được xử lý trên máy của bạn. Trình duyệt chủ phòng chia bài và tính sát thương. Một số mạng hạn chế WebRTC có thể ngăn kết nối trực tiếp.

## Chạy trên máy

Cần Node.js 20 trở lên và npm. Mở cửa sổ lệnh trong thư mục trò chơi rồi chạy

```sh
npm run dev
```

Mở [http://127.0.0.1:5173](http://127.0.0.1:5173) trong Chrome hoặc Edge. Dừng máy chủ bằng **Ctrl+C**. Nếu PowerShell chặn tệp `npm.ps1`, dùng `npm.cmd run dev` và `npm.cmd test`. Không cần biên dịch hoặc cài gói. Mở trực tiếp `index.html` có thể khiến trình duyệt chặn mô-đun hay camera.

- Đồ họa đầy đủ cần WebGL 2 và Three.js 0.170.0 từ jsDelivr hoặc unpkg. Cảnh 3D dùng vật liệu PBR, vân đá và gỗ tạo bằng mã, bóng đổ, hiệu ứng ánh sáng và một máy quay riêng cho hai tay. Nếu không tải được thư viện hoặc không có WebGL, trò chơi chuyển sang Canvas 2D giản lược, không có mô hình bàn tay 3D.
- Tiêu đề dùng Noto Serif, giao diện dùng Be Vietnam Pro. Trình duyệt có thể dùng Cambria và Segoe UI khi không tải được Google Fonts.
- Camera cần quyền truy cập, mạng để tải MediaPipe Tasks Vision 0.10.14, WebAssembly và mô hình Hand Landmarker từ Google. Khung hình được xử lý trong trình duyệt. Trò chơi không gửi hình ảnh camera lên máy chủ.

## Điều khiển

**Chơi bằng bàn phím** — Di chuột để ngắm. Bấm phím hoặc nhấp biểu tượng phép ở cạnh dưới. Giữ 1, 2 hoặc 4 để tự động thi triển lại khi đủ ma lực và hết hồi chiêu. Phép nâng cao cần bấm lại. Hai tay trong game đổi tư thế theo phép vừa dùng.

**Bật camera** — Cho phép truy cập và đưa một hoặc hai bàn tay vào khung hình. Giữ cổ tay và đầu ngón tay trong khung. Hình xem trước phản chiếu như gương. Tay trong game chuyển động theo tay thật, từng ngón gập riêng. Tay không được nhận diện sẽ hạ xuống.

Ngắm bằng đầu ngón trỏ, đầu ngón giữa (dấu OK) hoặc giữa lòng bàn tay. Khi kết ấn, tâm ngắm nằm giữa hai tay. Giữ yên cử chỉ khoảng **0,3 giây** cho vòng sáng đầy. Hỏa cầu, Băng tiễn và Hộ thuẫn tự lặp khi giữ nguyên. Ba ngón tách riêng không tung phép cơ bản. Bàn phím vẫn hoạt động khi bật camera. Nếu camera không khả dụng, trò chơi tự chuyển sang bàn phím.

| Phím | Cử chỉ | Phép | Ma lực | Hồi chiêu gốc |
| --- | --- | --- | --- | --- |
| 1 | Chỉ ngón trỏ | Hỏa cầu đuổi quái gần tâm ngắm | 8 | 0,46 giây |
| 2 | Dấu OK: đầu ngón cái chạm đầu ngón trỏ, 3 ngón còn lại duỗi | Băng tiễn bắn 5 mũi theo hình quạt và làm chậm | 19 | 1,6 giây |
| Giữ 3, thả | Chỉ duỗi ngón út ở **cả hai tay**, giữ để dựng trụ điện → **xòe đủ cả hai bàn tay** để phóng sét. Mất dấu tay sẽ hủy | Lôi Trụ gồng tối đa 2,5 giây. Càng lâu càng nhiều trụ và tia sét, đánh rộng và mạnh hơn, sét lan giữa quái | 28 | 3,3 giây |
| 4 | Nắm **cả hai tay** (một nắm tay dành cho combo: Thiên Lôi, phóng Thương, chém Kiếm Ảnh, Trọng Lực) | Hộ thuẫn chặn sát thương trong 2 giây | Hồi 36 | 5 giây |
| Giữ phím cách, thả | Xòe hai bàn tay đưa lại gần nhau và **giữ để gồng** (vòng phép mở trên trời) → **gập một bàn tay** để thả | Thiên thạch: gồng càng lâu càng to và đau, tối đa 3 giây phủ cả bản đồ | 65 | 18 giây |
| Giữ H, thả | Xòe 5 ngón → cuộn 4 ngón và giơ riêng ngón cái lên → giữ rồi xòe đủ 5 ngón. Nắm kín hoặc mất tay quá 0,6 giây để hủy | Hố Đen hút quái, đạn và mảnh vỡ. Gồng tối đa 3 giây để tăng lực hút, phạm vi và sát thương nổ. Trùm chỉ bị kéo nhẹ khi gồng | 85 | 24 giây |

Nhấn **P** hoặc **Esc** để tạm dừng hoặc tiếp tục. Chọn **Sổ phép** để xem cách chơi. Chọn **Về trình đơn** để tắt camera hoặc đổi chế độ điều khiển.

## Thử chiêu

Chọn **Thử chiêu** ở trình đơn để thử mọi phép cấp 1, kể cả sáu phép hợp nhất và các phép thành phần. Ma lực vô hạn, cổng bất hoại, không có đợt quái. Bỏ chọn **Không hồi chiêu** để thử thời gian hồi thật. Bia rơm gần, giữa và xa tự hồi sinh. Dùng bảng bên để gọi quái, xóa sân hoặc đặt lại bia.

Chọn phép rồi dùng chuột trái hoặc Enter, giữ và thả để gồng. Kéo chuột để vẽ Kiếm Ảnh. Phím tắt và cử chỉ camera vẫn hoạt động. Bảng hiển thị tổng sát thương, số mục tiêu và mức gồng của lần thi triển vừa trúng. **Esc** hoặc **Thoát** trở về trình đơn. Phòng thử không ghi vàng, thành tựu hay tiến trình và giữ nguyên **Chơi tiếp**.

## Lĩnh ngộ và kết hợp phép

Khởi đầu với Hỏa cầu và Hộ thuẫn. Hạ 15 quái để Lĩnh ngộ lần đầu, sau đó cần thêm 20, 25, 30… mạng mỗi cấp. Trận đấu dừng để chọn một thẻ. Có năm loại **Học chiêu mới**, **Hiệu ứng chiêu**, **Tăng cấp sát thương** (tối đa 4), **Kết hợp 2 chiêu** và **Bùa**. Ví dụ, Băng tiễn có thể xuyên quái, Thiên Lôi gọi ba tia, Kiếm Ảnh để lại lửa. Lần đổi thẻ đầu mỗi lượt chọn miễn phí, sau đó tốn 30, 60, 90… vàng. Vé đổi miễn phí dùng trước vàng.

Khi cả hai phép đạt cấp 2 trở lên, có thể chọn thẻ hợp nhất. Phép mới thay cả hai trên thanh phép và vô hiệu hai phím cũ. **Xòe cả hai tay cách nhau hơn một phần ba khung hình**, chờ nhận diện, rồi trong 2 giây đổi sang thế dưới đây và giữ 0,2 giây. Xòe lại sau mỗi lần dùng. Phòng luyện tay có đủ sáu bài.

| Phím | Phép | Thành phần | Tay trái | Tay phải |
| --- | --- | --- | --- | --- |
| Z | Lôi Hỏa Long | Hỏa cầu + Lôi Trụ | Nắm | Trỏ |
| X | Băng Sơn Giáng | Băng tiễn + Trọng Lực | Nắm | Dấu OK |
| C | Thần Thương Ánh Sáng | Thương Lửa Thần + Thánh Quang | Nắm | Ba ngón tách |
| V | Sói Băng | Sói Hồn + Băng tiễn | Trỏ | Nắm |
| B | Vẫn Tinh Trọng Áp | Thiên thạch + Trọng Lực | Dấu OK | Nắm |
| N | Trống Trời | Sóng Âm + Thiên Lôi | Ba ngón tách | Nắm |

## Công thành và dân làng

- Khi thấy thang, đợi yêu tinh ló lên rồi **xòe một bàn tay, đẩy nhanh thẳng về camera**. Có thể dùng **F** hoặc **chuột phải**. Sau khoảng 4 giây, nó tặng bạn một chiếc dép và lấy 35 ma lực. Thử bài Đẩy yêu tinh trong phòng luyện tay.
- Máy bắn đá có thanh máu riêng, đứng xa ném đá mỗi 5 giây. Phá xe phá cổng trước khi nó kịp húc. Mỗi cú húc thường gây 105 sát thương.
- Dân làng có dấu xanh. Tự ngắm bỏ qua họ nhưng đạn và vùng nổ vẫn có thể trúng. Mỗi người an toàn thưởng 40 vàng, bắn nhầm mất 25 vàng.
- Theo dõi mục tiêu phụ dưới thanh Lĩnh ngộ. Đạt mục tiêu nhận 50 vàng ở đợt lẻ hoặc một vé đổi ở đợt chẵn. Giới hạn 30 giây tính từ khi trùm xuất hiện.
- Mỗi đợt chuyển từ sáng sang trưa, hoàng hôn, đêm rồi lặp lại. Ban đêm đốt đuốc, lửa mạnh thêm 15%. Khi mưa, sét mạnh thêm 20% và lửa giảm 10%. Mưa thời tiết khác với biến cố Mưa Vàng.

## Cửa hàng, chế độ và lưu tiến trình

Vàng dùng để tăng chỉ số, sửa cổng, đổi thẻ và mua công trình. Chọn loại rồi nhấp vào ô hoặc chỉ ngón trỏ ở đó 0,65 giây. Hai ô tường dành cho Nỏ Thần tự bắn và Tháp Băng làm chậm. Hai ô đường dành cho Bẫy Lửa nổ một lần và Bù Nhìn hút đòn đến khi hết máu. Nâng công trình trong cửa hàng đến cấp 3.

- **Chiến dịch** giữ lịch trùm mỗi 5 đợt. **Vô tận** ghi 5 điểm cao nhất trên máy khi thua, mỗi đợt vượt được 1.000 điểm và mỗi mạng 10 điểm.
- **Đấu Boss** gặp trùm mỗi đợt, có lượt chọn thẻ kèm lựa chọn Bùa giữa hai trận.
- **Thử thách hằng ngày** dùng ngày UTC khi bắt đầu làm hạt giống. Quái chạy nhanh gấp đôi. Lịch đợt, biến cố, thời tiết và lượt rút thẻ giống nhau khi có cùng lựa chọn. Thưởng Tháp không áp dụng.
- Mỗi đợt vượt qua và mỗi thành tựu mới cho 1 **Sao Pháp Sư**. Vào **Tháp Pháp Sư** để mua vốn 100 vàng (3 sao), thêm 5% ma lực (4), một phép khởi đầu có thể đổi miễn phí sau khi mua (6), hoặc lựa chọn thứ tư (9).
- **Chơi tiếp** ở trình đơn bắt đầu lại đợt đã lưu, giữ tài nguyên, phép, bùa, công trình, nộ, mục tiêu và biến cố. Khi tạm dừng, Chơi tiếp trở lại đúng khoảnh khắc đó. Qua cửa hàng, cổng giữ máu còn lại và ma lực đầy. Đóng trang khi mua sắm sẽ tiếp tục từ đợt kế. Ván mới cần xác nhận nếu còn lượt lưu.
- Dữ liệu nằm trong localStorage của cùng trình duyệt và địa chỉ. Khóa thanh-tri-run-2 chứa lượt chơi, thanh-tri-tower chứa sao, điểm và đặc quyền. Vỡ cổng xóa lượt chơi, vẫn giữ Tháp, thành tựu, kỷ lục và thiết lập.

## Hiệu năng và kiểm thử

Cảnh dùng `InstancedMesh`, tái sử dụng quái, đạn và hạt hiệu ứng, giới hạn số nhóm đổ bóng. Tỉ lệ điểm ảnh tối đa là 1,5 và tự giảm khi tốc độ khung hình thấp. Mục tiêu là 60 khung hình/giây. Bộ nhận diện tay chạy trong Web Worker, tối đa 30 lần/giây và chỉ xử lý một khung hình mỗi lần.

Chạy `npm test` để kiểm tra đường dẫn mô-đun, máy chủ, cử chỉ mô phỏng, hồi chiêu, sát thương, lưu tiến trình bùa, chuỗi hạ quái, kết hợp nguyên tố, biến cố, thành tựu và một ván bằng bàn phím qua đợt 5, mất cổng rồi chơi lại. Các bài kiểm thử tự động không cần camera, mạng hay GPU.

Để kiểm tra trực tiếp, mở game khi có mạng, xem hai tay trên tường thành rồi thử **Chơi bằng bàn phím**. Giữ **1**, dùng **4** để hồi ma lực, chọn thẻ khi đầy Lĩnh ngộ và kiểm tra thanh máu Gà Trùm ở đợt 5. Sau đó thử **Bật camera**, giơ riêng từng tay, gập từng ngón và so sánh với hình xem trước. Hai bàn tay chữ V không kích hoạt Thiên thạch.

## Cử chỉ và phép nâng cao

**Búng tay bắn Hỏa cầu**: chạm ngón cái vào đầu ngón trỏ hoặc giữa rồi bật ra nhanh, hoặc nhấp chuột trái. (Đạn Búng đã bỏ.)

**Mỗi phép nâng cao đều bắt đầu bằng xòe 5 ngón.** Chờ ✋ Sẵn sàng, đổi thế trên cùng tay trong 2 giây. Sau mỗi lần dùng, chờ 0,42 giây rồi xòe lại. Nếu đã xòe để tung phép, hạ các ngón xuống trước khi xòe lần tiếp theo. Giữ nguyên thế không tự lặp. Nếu đã học Thiên Lôi và đang sẵn sàng, dùng **hai nắm tay** để tạo khiên.

| Phép | Sau khi xòe tay | Bàn phím và chuột |
|---|---|---|
| Thương Lửa Thần | Xòe 5 ngón → giơ ngón trỏ và ngón giữa, giữ để gồng → nắm tay để phóng | Giữ 5, thả |
| Bão Băng | Giơ sát nhau ba ngón trỏ, giữa và áp út, giữ rồi xòe | Giữ 6, thả |
| Sóng Âm | Xòe cả hai tay rồi vỗ nhanh | 7 |
| Thánh Quang | Duỗi riêng ngón cái và út như gọi điện, giữ rồi xòe, di tay quét tia | Giữ Q, thả và di chuột |
| Thiên Lôi | Nắm một tay ít nhất 0,3 giây rồi xòe | Giữ 8, thả |
| Kiếm Ảnh | Xòe 5 ngón → giơ ngón trỏ (thời gian ngừng) → di đầu ngón trỏ vẽ đường kiếm → gập ngón trỏ để phóng kiếm khí giữ nguyên hình nét vẽ, bay thẳng xuyên qua quái. Nét càng dài, kiếm khí càng rộng và mạnh. Xòe để hủy | 9, kéo chuột trái rồi thả |
| Trọng Lực | Xòe một bàn tay → chỉ duỗi ngón út, giữ tối đa 2,5 giây để nâng và làm chậm quái → nắm kín để đập xuống. Gồng lâu tăng sát thương, phạm vi và kích thước vết nứt | Giữ 0, thả |
| Sói Hồn | Dựng trỏ và út, chạm giữa và áp út vào cái, giữ rồi xoay ngang tay | - |
| Hỗn Nguyên Cầu | **Hai tay** giơ trỏ + giữa, chạm đầu ngón vào nhau, giữ để gồng → gập một tay để bắn; gồng đầy quét gần hết bản đồ | Giữ =, thả |

Phép bắn ra từ vòng phép đứng trước tay. Thiên thạch và Thiên Lôi có các tầng vòng phép trên trời. Phép diện rộng hiện vòng trên mặt đất.

Thương Lửa Thần, Bão Băng và Thánh Quang tích tối đa 2,5 giây. Theo dõi vòng sáng trên tay và cao độ âm thanh. Thương xuyên địch rồi nổ, bão làm chậm và đóng băng khi tích đầy, tia sáng đi theo tâm ngắm. Mỗi phép nâng cao có 4 cấp. Nhấn **M** để tắt hoặc bật âm thanh.

Để thử nhanh, mở [liên kết mở khóa](http://127.0.0.1:5173/?mokhoa). Liên kết mở mọi phép gốc cho ván mới ở cấp 1 trở lên và nâng vàng lên ít nhất 5.000. Dữ liệu cũ chỉ giữ các phép còn trong Sổ phép.

## Luyện tay & hiệu chỉnh

Trình đơn có nút **Luyện tay & hiệu chỉnh** (trong lúc chơi: Tạm dừng → Luyện tay):
- Khung camera lớn có khung xương bàn tay, thanh co/duỗi cho từng ngón, tên cử chỉ đang nhận và danh sách động tác vừa nhận.
- Bấm một bài tập (Cầu lửa, Kiếm Ảnh, Sói Hồn…) rồi làm theo: khung viền xanh và dấu ✓ khi làm đúng.
- **Hiệu chỉnh theo tay mình**: xòe thẳng 5 ngón 2 giây, rồi nắm chặt 2 giây. Game ghi lại tay bạn và dùng ngưỡng co/duỗi riêng (lưu trong trình duyệt).

## Tự ngắm

Mặc định bật: chiêu tự khóa vào quái gần chỗ tay/chuột chỉ nhất; nếu gần đó không có quái thì khóa quái gần cổng nhất. Khung đỏ xoay cho biết mục tiêu. Bấm **T** hoặc vào Tạm dừng để bật/tắt. Kiếm Ảnh vẫn theo đúng nét vẽ.

## Thua cuộc

Cổng thành vỡ là mất hết: vàng, nâng cấp và chiêu đã học trở về 0, chơi lại từ đợt 1. Kỷ lục số đợt đã vượt, thành tựu, hiệu chỉnh tay và tùy chọn cá nhân vẫn còn. Bảng cuối ván ghi số đợt qua, quái đã hạ, chuỗi cao nhất, phép dùng nhiều nhất, sát thương thực, vàng kiếm được và số bùa.

## Bùa, chiến lợi phẩm và Cuồng Nộ

Bùa xuất hiện cùng những thẻ Lĩnh ngộ khác. Có 25 bùa thuộc ba độ hiếm **Thường**, **Hiếm**, **Huyền thoại**. Tay to, Thu phí và Suối nguồn cộng dồn. Rê chuột lên biểu tượng dưới thanh Cuồng Nộ để đọc tác dụng. Bùa, nộ và thống kê chỉ thuộc ván hiện tại, mất khi thua hoặc bắt đầu ván mới.

- Quái có thể rơi tiền, ngọc hồi 25 ma lực hoặc rương chứa bùa miễn phí hay 150 vàng. Chỉ tay hoặc rê chuột trên đồ trong 0,22 giây. Sau 4 giây hoặc khi qua đợt, đồ tự về túi.
- Hạ quái cách nhau tối đa 2 giây để nối chuỗi. Cứ 3 mạng tăng hệ số vàng thêm 0,5, tối đa ×3 ở mạng thứ 12. Nghe âm báo và xem lời bình khi chạm mốc.
- Mỗi mạng nạp 10% nộ ngoài lúc đang Cuồng Nộ. Khi đầy, nhấn **R** hoặc **giơ hai bàn tay xòe ở phần trên khung hình, cách xa nhau hơn một phần ba chiều ngang, giữ nửa giây**. Đưa hai tay gần nhau vẫn là Thiên thạch. Cuồng Nộ kéo dài 8 giây, miễn ma lực, giảm một nửa hồi chiêu còn lại và hồi chiêu mới. Vẫn cần xòe tay để mở phép nâng cao.
- Trình đơn **Thành tựu** theo dõi 19 thử thách. Tiến độ lưu ở `thanh-tri-medals`, tách khỏi kỷ lục `thanh-tri-best` và dữ liệu ván.

## Kết hợp nguyên tố

| Kết hợp | Tác dụng |
| --- | --- |
| Hơi Nước Nổ | Dùng Hỏa cầu, Thương Lửa Thần hoặc Thiên thạch lên quái đóng băng bằng Bão Băng tích đầy hoặc bùa Tủ đông để nổ lan. Làm chậm đơn thuần chưa đủ. |
| Điện Giật Tập Thể | Lôi Trụ chạm quái trên sông hoặc đang đóng băng sẽ lan gấp đôi số mục tiêu và gây choáng 2 giây. Thiên Lôi cũng gây choáng khi đánh trúng những mục tiêu này. |
| Ép Thành Bánh | Trong 4 giây sau Trọng Lực, Thiên thạch gây sát thương gấp đôi lên quái bị ép. |
| Gió Thổi Lửa Bùng | Dùng lửa trong 4 giây sau luồng gió từ Sóng Âm để tăng 75% sát thương và nổ lan. |

## Biến cố và trùm

Từ đợt 3, mỗi đợt có 35% cơ hội gặp một trong năm biến cố.

- **Trăng Máu** làm quái chạy nhanh hơn 30% nhưng cho gấp đôi vàng hạ quái.
- **Mưa Vàng** thả tiền, thưởng thêm 15 vàng khi diệt quái trong 5 giây đầu kể từ lúc nó xuất hiện.
- **Sương Mù** che đường tiến quân, quái thường lộ diện gần sông hơn.
- **Quái Khổng Lồ** có một gã to gấp đôi, máu và vàng gấp bốn.
- **Bão Sét** đánh ngẫu nhiên vào quái, đôi khi trúng cả cổng. Hộ thuẫn chặn được sét.

Trùm xuất hiện kèm màn chào sân. Vạch sáng ở giữa thanh máu đánh dấu lúc trùm nổi giận. Cổng còn 25% máu trở xuống sẽ có viền đỏ và tiếng tim đập.
