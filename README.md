# Pháp Sư Thành Trì

Giữ cổng trên ba đường tiến quân qua sông. Lính khiên đỡ hai đòn trực diện, dơi bay nhanh, pháp sư hồi máu cho đồng đội và yêu tinh ôm bom tăng tốc sát cổng. Quái tinh nhuệ ánh cam khỏe hơn. Cứ 5 đợt có trùm theo vòng Gà Trùm → Vua Heo Đá → Gà Trùm → Nữ Hoàng Dơi. Khi còn nửa máu, trùm nổi giận. Canh lúc đạn tới để bật Hộ thuẫn.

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

**Chơi bằng bàn phím** — Di chuột để ngắm. Bấm phím hoặc nhấp biểu tượng phép ở cạnh dưới. Giữ 1–4 hoặc phím cách để tự động thi triển lại khi đủ ma lực và hết hồi chiêu. Phép nâng cao cần bấm lại. Hai tay trong game đổi tư thế theo phép vừa dùng.

**Bật camera** — Cho phép truy cập và đưa một hoặc hai bàn tay vào khung hình. Giữ cổ tay và đầu ngón tay trong khung. Hình xem trước phản chiếu như gương. Tay trong game chuyển động theo tay thật, từng ngón gập riêng. Tay không được nhận diện sẽ hạ xuống.

Ngắm bằng đầu ngón trỏ, điểm giữa hai đầu ngón chữ V hoặc giữa lòng bàn tay. Khi kết ấn, tâm ngắm nằm giữa hai tay. Giữ yên cử chỉ khoảng **0,3 giây** cho vòng sáng đầy. Chỉ các thế cơ bản trong bảng dưới tự lặp khi giữ nguyên. Bàn phím vẫn hoạt động khi bật camera. Nếu camera không khả dụng, trò chơi tự chuyển sang bàn phím.

| Phím | Cử chỉ | Phép | Ma lực | Hồi chiêu gốc |
| --- | --- | --- | --- | --- |
| 1 | Chỉ ngón trỏ | Hỏa cầu đuổi quái gần tâm ngắm | 8 | 0,46 giây |
| 2 | Giơ ngón trỏ và ngón giữa thành chữ V | Băng tiễn bắn 5 mũi theo hình quạt và làm chậm | 19 | 1,6 giây |
| 3 | Giơ tách 3 ngón (trỏ, giữa, áp út) | Sét liên hoàn đánh tối đa 6 quái | 28 | 3,3 giây |
| 4 | Nắm trực tiếp một tay hoặc nắm cả hai tay | Hộ thuẫn chặn sát thương trong 2 giây | Hồi 36 | 5 giây |
| Phím cách | Xòe cả hai bàn tay rồi đưa lại gần nhau | Thiên thạch nổ diện rộng tại tâm ngắm | 65 | 18 giây |

Nhấn **P** hoặc **Esc** để tạm dừng hoặc tiếp tục. Chọn **Sổ phép** để xem cách chơi. Chọn **Về trình đơn** để tắt camera hoặc đổi chế độ điều khiển.

## Cửa hàng và lưu tiến trình

Ban đầu bạn có Hỏa cầu, Đạn Búng và Hộ thuẫn. Sau mỗi đợt, dùng vàng để học các phép còn lại, tăng sát thương, hồi ma lực, tăng sức chứa, giảm hồi chiêu, gia cố hoặc sửa cổng. Cổng giữ lượng máu còn lại khi chuyển đợt. Ma lực được nạp đầy.

Vàng, phép đã học và cấp nâng cấp được lưu tự động vào `localStorage` với khóa `thanh-tri-v1`. Hãy dùng cùng trình duyệt và địa chỉ để giữ tiến trình. Mỗi ván mới bắt đầu từ đợt 1 với cổng đầy máu. Xóa dữ liệu trang sẽ đặt lại tiến trình.

## Hiệu năng và kiểm thử

Cảnh dùng `InstancedMesh`, tái sử dụng quái, đạn và hạt hiệu ứng, giới hạn số nhóm đổ bóng. Tỉ lệ điểm ảnh tối đa là 1,5 và tự giảm khi tốc độ khung hình thấp. Mục tiêu là 60 khung hình/giây. Bộ nhận diện tay chạy trong Web Worker, tối đa 30 lần/giây và chỉ xử lý một khung hình mỗi lần.

Chạy `npm test` để kiểm tra đường dẫn mô-đun, máy chủ, cử chỉ mô phỏng, hồi chiêu, sát thương, lưu tiến trình và một ván bằng bàn phím qua đợt 5 với cửa hàng. Các bài kiểm thử tự động không cần camera, mạng hay GPU.

Để kiểm tra trực tiếp, mở game khi có mạng, xem hai tay trên tường thành rồi thử **Chơi bằng bàn phím**. Giữ **1**, dùng **4** để hồi ma lực, mua phép sau mỗi đợt và kiểm tra thanh máu Gà Trùm ở đợt 5. Sau đó thử **Bật camera**, giơ riêng từng tay, gập từng ngón và so sánh với hình xem trước. Hai bàn tay chữ V không kích hoạt Thiên thạch.

## Cử chỉ và phép nâng cao

**Đạn Búng** là phép cơ bản. Chạm ngón cái vào đầu ngón trỏ hoặc giữa rồi bật ra nhanh, hoặc nhấp chuột trái.

**Mỗi phép nâng cao đều bắt đầu bằng xòe 5 ngón.** Chờ ✋ Sẵn sàng, đổi thế trên cùng tay trong 2 giây. Sau mỗi lần dùng, chờ 0,42 giây rồi xòe lại. Nếu đã xòe để tung phép, hạ các ngón xuống trước khi xòe lần tiếp theo. Giữ nguyên thế không tự lặp. Nếu đã học Thiên Lôi và đang sẵn sàng, dùng **hai nắm tay** để tạo khiên.

| Phép | Sau khi xòe tay | Bàn phím và chuột |
|---|---|---|
| Thương Lửa Thần | Xòe 5 ngón → giơ ngón trỏ và ngón giữa, giữ để gồng → nắm tay để phóng | Giữ 5, thả |
| Bão Băng | Giơ sát nhau ba ngón trỏ, giữa và áp út, giữ rồi xòe | Giữ 6, thả |
| Sóng Âm | Xòe cả hai tay rồi vỗ nhanh | 7 |
| Thánh Quang | Duỗi riêng ngón cái và út như gọi điện, giữ rồi xòe, di tay quét tia | Giữ Q, thả và di chuột |
| Thiên Lôi | Nắm một tay ít nhất 0,3 giây rồi xòe | Giữ 8, thả |
| Kiếm Ảnh | Chụm trỏ và cái để làm chậm thời gian, giữ chụm vẽ đường sáng rồi nắm kín để chém. Xòe để hủy | 9, kéo chuột trái rồi thả |
| Trọng Lực | Chỉ duỗi ngón út, sau đó nắm kín | 0 rồi nhấp trái |
| Sói Hồn | Dựng trỏ và út, chạm giữa và áp út vào cái, giữ rồi xoay ngang tay | - |
| Hỗn Nguyên Cầu | Bắt chéo trỏ và giữa, giữ rồi đẩy tới | Giữ =, thả |

Thương Lửa Thần, Bão Băng và Thánh Quang tích tối đa 2,5 giây. Theo dõi vòng sáng trên tay và cao độ âm thanh. Thương xuyên địch rồi nổ, bão làm chậm và đóng băng khi tích đầy, tia sáng đi theo tâm ngắm. Mỗi phép nâng cao có 4 cấp. Nhấn **M** để tắt hoặc bật âm thanh.

Để thử nhanh, mở [liên kết mở khóa](http://127.0.0.1:5173/?mokhoa). Liên kết lưu mọi phép ở cấp 1 trở lên và nâng vàng lên ít nhất 5.000. Dữ liệu cũ chỉ giữ các phép còn trong Sổ phép.

## Luyện tay & hiệu chỉnh

Trình đơn có nút **Luyện tay & hiệu chỉnh** (trong lúc chơi: Tạm dừng → Luyện tay):
- Khung camera lớn có khung xương bàn tay, thanh co/duỗi cho từng ngón, tên cử chỉ đang nhận và danh sách động tác vừa nhận.
- Bấm một bài tập (Cầu lửa, Kiếm Ảnh, Sói Hồn…) rồi làm theo: khung viền xanh và dấu ✓ khi làm đúng.
- **Hiệu chỉnh theo tay mình**: xòe thẳng 5 ngón 2 giây, rồi nắm chặt 2 giây. Game ghi lại tay bạn và dùng ngưỡng co/duỗi riêng (lưu trong trình duyệt).

## Tự ngắm

Mặc định bật: chiêu tự khóa vào quái gần chỗ tay/chuột chỉ nhất; nếu gần đó không có quái thì khóa quái gần cổng nhất. Khung đỏ xoay cho biết mục tiêu. Bấm **T** hoặc vào Tạm dừng để bật/tắt. Kiếm Ảnh vẫn theo đúng nét vẽ.

## Thua cuộc

Cổng thành vỡ là mất hết: vàng, nâng cấp và chiêu đã học trở về 0, chơi lại từ đợt 1. Game chỉ giữ lại kỷ lục số đợt cao nhất.
