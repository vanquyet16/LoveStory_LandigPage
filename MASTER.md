# Love Story landing: hệ thiết kế (MASTER)

Nguồn duy nhất cho màu, chữ, khoảng cách và chuyển động của landing. File này không được copy vào image (xem `Dockerfile`).

## Luận đề (đã duyệt 22/12/2026)

**Hình ảnh:** cả trang là một tờ chia đôi theo **đường nối dọc ở giữa**.
- Nửa trái là **ngày**, theme sáng của app (máy Minh).
- Nửa phải là **đêm**, theme tối của app (máy Linh).
- Lý do: app hiện cùng một dữ liệu trên hai máy, mỗi máy một theme.
- Chữ nằm bên ngày, hình sản phẩm nằm bên đêm.
- Tiêu đề section đặt giữa, vắt qua đường nối, nên tự đổi màu.

**Màn đầu:** đường nối cắt đôi màn "Chúng mình".
- Số ngày đang chạy hiện ngay khi tải, không cần cuộn.
- Kéo trái tim trên đường nối thì màn đêm quét qua cả màn đầu: chữ, nút và điện thoại cùng đổi theme.
- Màn hẹp: màn đầu vẫn chia dọc. Các section sau xếp nửa ngày (chữ) ở trên, nửa đêm (hình) ở dưới, giữa là đường nối ngang kèm trái tim.

**Chuyển động:**
- 240–420ms, ease-out `cubic-bezier(.22,1,.36,1)`; spring chỉ dùng cho trái tim.
- Rê chuột: nút nhô lên 2px.
- Cuộn: hiện dần một lần, dịch 12px. Chỉ ghim một section (lá thư).
- **Cấm:** mảng màu trôi, tim trôi trang trí, parallax chữ, nảy tràn lan, kính mờ, glow.
- **Chuyển động chính:** khi tải, màn đêm trượt từ mép phải vào giữa điện thoại (700ms), sau đó kéo được hoặc dùng phím mũi tên. Ở phần "Nhớ", trái tim bay theo cung qua đường nối từ nút "Nhớ Linh" trên máy Minh vào vòng số ngày trên máy Linh (760ms), rồi nảy tim + 7 tim nhỏ toả ra + thông báo trượt xuống. Trên điện thoại, nếu máy Linh chưa nằm trong màn hình thì cuộn tới trước, tim bay vào từ mép trên.
- Giảm chuyển động: đường nối đứng yên, thông báo hiện thẳng.

**Cho phép:**
- lớp nội dung nhân đôi cắt theo đường nối ở màn đầu;
- tiêu đề hai tông (`background-clip: text`, hai màu chữ đặc, không gradient chuyển);
- đường nối hồng 1px chạy dọc trang;
- vòng lặp nhịp tim chỉ ở tay nắm đường nối;
- chữ Love Serif nghiêng;
- nền sáng ấm (theme sáng của app).

**Đã loại:**
- pastel hồng + mockup + thẻ tính năng;
- đen–vàng sang chảnh;
- thư tay, polaroid.

**Giữ:** hai nửa ngày/đêm.

## Màn app = ảnh chụp thật

Mọi màn hình app trên trang là **ảnh chụp thật** từ app Flutter (widget test, 390 × 844 pt, @3x rồi thu về 720 × 1558, WebP), không dựng bằng HTML.

| File | Nội dung |
|---|---|
| `assets/img/app/home-anh.webp` / `home-em.webp` | màn Chúng mình, theme sáng (máy Minh) / tối (máy Linh) |
| `question-khoa.webp` / `question-mo.webp` | Câu hỏi mỗi ngày: chưa trả lời (bị khoá) / đã trả lời |
| `quiz.webp`, `bucket.webp` | kết quả quiz 90%, danh sách việc muốn làm |
| `wrapped-1…5.webp` | 5 slide Cuối năm nhìn lại |
| `loc-anh.webp` / `loc-em.webp` | thẻ vị trí cắt ra từ màn Chúng mình |

- Khung máy (`.phone`) và thanh trạng thái 9:41 là CSS; phần trong màn là ảnh (`.screen.shot > img`).
- Vùng bấm "Nhớ Linh" (`.tap-spot`) đặt theo toạ độ nút trong ảnh: trái 5,2%, trên 77,4%, rộng 43,6%, cao 7,4%.
- Số liệu trong ảnh là **dữ liệu mẫu** (Minh & Linh, bắt đầu 14/6/2023), có chú thích "Số liệu mẫu"/"Kết quả mẫu" ở chỗ cần.
- Chụp lại khi giao diện app đổi.

## Màu

| Token | Giá trị | Việc |
|---|---|---|
| `--day` | `#fbf7f5` | nền nửa ngày (theme sáng app) |
| `--day-2` | `#f3ebe8` | khối phụ bên ngày |
| `--ink` | `#1e1418` | chữ bên ngày, 16,9:1 |
| `--muted` | `#6b5b61` | chữ phụ bên ngày, 6,0:1 |
| `--night` | `#160e12` | nền nửa đêm (theme tối app) |
| `--night-2` | `#21161b` | khối phụ bên đêm |
| `--cream` | `#f6ecee` | chữ bên đêm, 16,4:1 |
| `--muted-night` | `#b3a1a8` | chữ phụ bên đêm, 7,8:1 |
| `--crimson` | `#ad2d47` | **hành động** bên ngày (nút, link), 6,1:1; chữ trắng trên nó 6,5:1 |
| `--rose` | `#ff8aa2` | **hành động** bên đêm, 8,5:1; chữ `--night` trên nó 8,5:1 |
| `--blush` | `#ffecef` | nền khối nhẹ bên ngày (`--soft`), ô số trang hỗ trợ |
| `--ava-a` / `--ava-e` | gradient xanh / hồng | avatar M / L trên bản đồ |
| `--seam` | `#ff5c7f` | **tín hiệu "gặp nhau"**: đường nối, điểm hai chấm chạm, tim bay. Không dùng cho nút |

## Chữ

- Tiêu đề và con số: **Bricolage Grotesque** 800 (font bộ đếm ngày trong app).
- Lời một người nói với người kia: **Love Serif** nghiêng.
- Chữ thường: **Plus Jakarta Sans** 400/600/700.
- Thang:
  - hero `clamp(48px, 8vw, 112px)`;
  - h2 `clamp(36px, 5.6vw, 76px)`;
  - lead 19px;
  - body 17px (16px trên điện thoại);
  - nhãn 13px.
- line-height: tiêu đề .95–1.05, chữ 1.6.

## Khoảng cách, bo góc, bóng

- Đơn vị 8px. Thang: 8, 16, 24, 32, 48, 64, 96, 144.
- Section: `clamp(96px, 12vw, 160px)` trên dưới.
- Mỗi nửa cách đường nối `clamp(24px, 5vw, 72px)`.
- Bo góc: 12 (nhỏ), 20 (thẻ), 32 (khối lớn), 999 (nút).
- Bóng:
  - bên ngày `0 24px 48px -28px rgb(60 10 20 / .35)`;
  - bên đêm không bóng, tách khối bằng `--night-2`.

## Chuyển động

| Token | Giá trị |
|---|---|
| `--t-fast` | 240ms |
| `--t-med` | 420ms |
| `--t-seam` | 700ms |
| `--ease-out` | `cubic-bezier(.22,1,.36,1)` |
| `--ease-heart` | `cubic-bezier(.34,1.4,.64,1)` (chỉ tim) |
| stagger | 60ms, tối đa 6 phần tử |
