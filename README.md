# Pháp Sư Thành Trì

Đứng trên tường thành, dùng phép để giữ cổng và kiếm vàng từ quái vật. Yêu tinh chạy nhanh, quỷ mặt heo mặc quần chấm bi chịu đòn tốt, còn cung thủ trùm mũ đứng từ xa bắn tên. Cứ 5 đợt, Gà Trùm đội vương miện xuất hiện cùng bầy quái. Khi thấy mỏ gà phát sáng, hãy canh lúc quả cầu lửa đến gần cổng để bật Hộ thuẫn.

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

**Chơi bằng bàn phím** — Di chuột để ngắm. Bấm phím hoặc nhấp biểu tượng phép ở cạnh dưới. Giữ phím để tự động thi triển lại khi đủ ma lực và hết hồi chiêu. Hai tay trong game đổi tư thế theo phép vừa dùng.

**Bật camera** — Cho phép truy cập và đưa một hoặc hai bàn tay vào khung hình. Giữ cổ tay và đầu ngón tay trong khung. Hình xem trước phản chiếu như gương. Tay trong game chuyển động theo tay thật, từng ngón gập riêng. Tay không được nhận diện sẽ hạ xuống.

Ngắm bằng đầu ngón trỏ, điểm giữa hai đầu ngón chữ V hoặc giữa lòng bàn tay. Khi kết ấn, tâm ngắm nằm giữa hai tay. Giữ yên cử chỉ khoảng **0,3 giây** cho vòng sáng đầy. Giữ nguyên để tiếp tục dùng phép khi hồi chiêu. Bàn phím vẫn hoạt động khi bật camera. Nếu camera không khả dụng, trò chơi tự chuyển sang bàn phím.

| Phím | Cử chỉ | Phép | Ma lực | Hồi chiêu gốc |
| --- | --- | --- | --- | --- |
| 1 | Chỉ ngón trỏ | Hỏa cầu đuổi quái gần tâm ngắm | 8 | 0,46 giây |
| 2 | Giơ ngón trỏ và ngón giữa thành chữ V | Băng tiễn bắn 5 mũi theo hình quạt và làm chậm | 19 | 1,6 giây |
| 3 | Giơ 3 ngón (trỏ, giữa, áp út) | Sét liên hoàn đánh tối đa 6 quái | 28 | 3,3 giây |
| 4 | Nắm tay | Hộ thuẫn chặn sát thương trong 2 giây | Hồi 36 | 5 giây |
| Phím cách | Xòe cả hai bàn tay rồi đưa lại gần nhau | Thiên thạch nổ diện rộng tại tâm ngắm | 65 | 18 giây |

Nhấn **P** hoặc **Esc** để tạm dừng hoặc tiếp tục. Chọn **Sổ phép** để xem cách chơi. Chọn **Về trình đơn** để tắt camera hoặc đổi chế độ điều khiển.

## Cửa hàng và lưu tiến trình

Ban đầu bạn có Hỏa cầu và Hộ thuẫn. Sau mỗi đợt, dùng vàng để học ba phép còn lại, tăng sát thương, hồi ma lực, tăng sức chứa, giảm hồi chiêu, gia cố hoặc sửa cổng. Cổng giữ lượng máu còn lại khi chuyển đợt. Ma lực được nạp đầy.

Vàng, phép đã học và cấp nâng cấp được lưu tự động vào `localStorage` với khóa `thanh-tri-v1`. Hãy dùng cùng trình duyệt và địa chỉ để giữ tiến trình. Mỗi ván mới bắt đầu từ đợt 1 với cổng đầy máu. Xóa dữ liệu trang sẽ đặt lại tiến trình.

## Hiệu năng và kiểm thử

Cảnh dùng `InstancedMesh`, tái sử dụng quái, đạn và hạt hiệu ứng, giới hạn số nhóm đổ bóng. Tỉ lệ điểm ảnh tối đa là 1,5 và tự giảm khi tốc độ khung hình thấp. Mục tiêu là 60 khung hình/giây. Bộ nhận diện tay chạy trong Web Worker, tối đa 30 lần/giây và chỉ xử lý một khung hình mỗi lần.

Chạy `npm test` để kiểm tra đường dẫn mô-đun, máy chủ, cử chỉ mô phỏng, hồi chiêu, sát thương, lưu tiến trình và một ván bằng bàn phím qua đợt 5 với cửa hàng. Các bài kiểm thử tự động không cần camera, mạng hay GPU.

Để kiểm tra trực tiếp, mở game khi có mạng, xem hai tay trên tường thành rồi thử **Chơi bằng bàn phím**. Giữ **1**, dùng **4** để hồi ma lực, mua phép sau mỗi đợt và kiểm tra thanh máu Gà Trùm ở đợt 5. Sau đó thử **Bật camera**, giơ riêng từng tay, gập từng ngón và so sánh với hình xem trước. Hai bàn tay chữ V không kích hoạt Thiên thạch.

## Chiêu chuyển động và combo (học trong cửa hàng)

| Chiêu | Camera | Bàn phím / chuột |
|---|---|---|
| Đạn Búng | Búng ngón trỏ/giữa khỏi ngón cái | Chuột trái |
| Phát Bắn Tỉa | Súng tay, giật cổ tay lên | 5 |
| Lưỡi Gió | Xòe tay quét ngang nhanh | 6 |
| Sóng Âm | Vỗ hai tay | 7 |
| Tóm Ném | Chụm ngón cái + trỏ lên quái, kéo rồi thả | Giữ chuột phải, kéo, thả |
| Thiên Lôi | Nắm tay giữ (vòng phép hiện), rồi xòe tay để giáng sét | Giữ 8, thả |
| Kiếm Ảnh | Xòe → 1 ngón → vẽ bằng đầu ngón trỏ → gập ngón để chém | 9, rồi kéo chuột trái |
| Trọng Lực | Xòe → nắm tay chừa ngón út → dập xuống | 0, rồi bấm chuột |
| Sói Hồn | Xòe → dấu đầu sói → xoay ngang bàn tay: đầu sói khổng lồ đớp và lôi quái đi | - |
| Hỗn Nguyên Cầu | Xòe → bắt chéo ngón trỏ và giữa, giữ để tích → đẩy tay về trước | Giữ =, thả |

> Xòe cả 5 ngón không ra chiêu: đó là bước mở đầu cho các combo (Kiếm Ảnh, Trọng Lực, Sói Hồn, Hỗn Nguyên Cầu, Lưỡi Gió), và hai bàn tay xòe chụm lại là Thiên thạch.

> Khi đã học Thiên Lôi, một nắm tay là nắm sét; Hộ thuẫn khi đó dùng hai nắm tay.

## Luyện tay & hiệu chỉnh

Trình đơn có nút **Luyện tay & hiệu chỉnh** (trong lúc chơi: Tạm dừng → Luyện tay):
- Khung camera lớn có khung xương bàn tay, thanh co/duỗi cho từng ngón, tên cử chỉ đang nhận và danh sách động tác vừa nhận.
- Bấm một bài tập (Cầu lửa, Kiếm Ảnh, Sói Hồn…) rồi làm theo: khung viền xanh và dấu ✓ khi làm đúng.
- **Hiệu chỉnh theo tay mình**: xòe thẳng 5 ngón 2 giây, rồi nắm chặt 2 giây. Game ghi lại tay bạn và dùng ngưỡng co/duỗi riêng (lưu trong trình duyệt).

## Tự ngắm

Mặc định bật: chiêu tự khóa vào quái gần chỗ tay/chuột chỉ nhất; nếu gần đó không có quái thì khóa quái gần cổng nhất. Khung đỏ xoay cho biết mục tiêu. Bấm **T** hoặc vào Tạm dừng để bật/tắt. Kiếm Ảnh và Tóm Ném vẫn theo đúng chỗ bạn vẽ/kéo.

## Thua cuộc

Cổng thành vỡ là mất hết: vàng, nâng cấp và chiêu đã học trở về 0, chơi lại từ đợt 1. Game chỉ giữ lại kỷ lục số đợt cao nhất.
