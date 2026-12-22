# Love Story landing: hệ thiết kế (MASTER)

Nguồn duy nhất cho màu, chữ, khoảng cách và chuyển động của landing. File này không được copy vào image (xem `Dockerfile`).

## Luận đề (đã duyệt 22/12/2026)

**Hình ảnh (đổi 22/12/2026, người dùng: "để 1 màu thôi"):** cả trang **một nền hồng rất nhạt** (theme sáng của app).
- Bản trước chia đôi trắng–đen cả trang (17,8:1) quá gắt, khó nhìn: đã bỏ.
- Bố cục hai cột giữ nguyên: chữ bên trái, ảnh app bên phải. Ảnh máy Linh vẫn là ảnh theme tối của app, nhưng nằm trên cùng nền sáng.
- Tiêu đề section một màu `--ink`.
- Đường nối hồng chỉ còn ở màn đầu, dài bằng điện thoại.

**Nền (đổi 22/12/2026, người dùng: "thiết kế lại nền cho sinh động", để tôi tự chọn): bầu trời một ngày của hai người.**
- Mỗi section mang một sắc trời, đi theo thứ tự câu chuyện: rạng sáng hồng (màn đầu) → sáng đào (đếm ngày, bản đồ) → trưa kem (Nhớ, lá thư) → chiều vàng hồng (câu hỏi, album) → hoàng hôn (việc muốn làm, Wrapped) → hồng chiều tà (còn nữa) → chạng vạng tím nhạt (riêng tư, hỏi đáp, tải app, chân trang).
- Section sau bắt đầu đúng màu section trước kết thúc (`--g0`/`--g1`), nên không thấy mép.
- Mỗi section có một vầng sáng mềm (radial-gradient, không blur) đặt lệch về mép, xen trái/phải. Vầng sáng trôi lên chậm hơn trang khi cuộn (±14vh, `view-timeline`), chỉ transform.
- Màn đầu có mặt trời rạng sáng hồng–đào sau tiêu đề và điện thoại, lên một lần khi vào trang (1400ms), rồi đứng yên.
- Đã đo trên ảnh chụp thật: chữ phụ thấp nhất 4,63:1 (điện thoại, đoạn Wrapped), không đoạn nào dưới 4,5:1.
- Mọi sắc trời là bản sáng cùng họ hồng của app; không dùng sắc đậm hay nền tối.

**Màn đầu:** đường nối cắt đôi màn "Chúng mình" bên trong điện thoại.
- Số ngày đang chạy hiện ngay khi tải, không cần cuộn.
- Kéo trái tim (hoặc vuốt ngang trên màn điện thoại, hoặc kéo dải 72px quanh đường nối) thì màn tối của máy Linh quét qua điện thoại.
- Màn hẹp: các section xếp chữ ở trên, ảnh ở dưới, cùng nền.

**Chuyển động:**
- 240–420ms, ease-out `cubic-bezier(.22,1,.36,1)`; spring chỉ dùng cho trái tim.
- Rê chuột: nút nhô lên 2px.
- Cuộn: hiện dần một lần, dịch 12px. Chỉ ghim một section (lá thư).
- **Cấm:** mảng màu trôi tự chạy lặp (vầng sáng chỉ động theo cuộn), tim trôi trang trí, parallax chữ, nảy tràn lan, kính mờ, glow quanh nút hay chữ, filter blur.
- **Chuyển động chính:** khi tải, màn tối trượt từ mép phải vào giữa điện thoại (700ms), sau đó kéo được hoặc dùng phím mũi tên. Kéo bằng chuột bắt đầu ngay; bằng ngón tay trên màn điện thoại thì vuốt ngang mới kéo, vuốt dọc vẫn cuộn trang, chạm nhẹ thì đường nối nhảy tới chỗ chạm. Tay nắm 56px, vùng chạm 88px, hai mũi tên nhỏ hai bên báo kéo ngang được. Ở phần "Nhớ", trái tim bay theo cung qua đường nối từ nút "Nhớ Linh" trên máy Minh vào vòng số ngày trên máy Linh (760ms), rồi nảy tim + 7 tim nhỏ toả ra + thông báo trượt xuống. Trên điện thoại, nếu máy Linh chưa nằm trong màn hình thì cuộn tới trước, tim bay vào từ mép trên.
- **Bộ chuyển động thêm (22/12/2026, người dùng: "thêm animation đẹp và bắt mắt")**, chỉ transform/opacity:
  1. Màn đầu xuất hiện theo trình tự: chữ tiêu đề trồi lên từng từ (680ms, cách 55ms), điện thoại trồi lên 48px + scale .94→1 (900ms, trễ 120ms, **không mờ dần** vì ảnh là LCP), hai cột chữ hiện sau (520–600ms), đường nối mọc dọc (600ms, trễ 620ms), tay nắm nảy ra bằng spring tim (trễ 900ms), màn tối quét vào lúc 950ms từ mép phải điện thoại.
  2. Tiêu đề h2 trồi lên từng từ sau đường cắt `clip-path` (chừa chỗ cho dấu tiếng Việt và chân chữ g, y).
  3. Điện thoại trong khối hiện dần trồi lên 40px + scale .96 (820ms).
  4. Hai máy gặp nhau: màn rộng ≥900px, máy cột trái từ trái vào (−64px, −5°), máy cột phải từ phải vào, gắn với cuộn (`animation-timeline: view()`, `entry 0%` → `entry 55%`). Trình duyệt không hỗ trợ thì đứng yên.
  5. Nghiêng 3D theo chuột: tối đa 8° dọc, 12° ngang, chỉ chuột (`hover: hover` + `pointer: fine`), về thẳng trong 420ms.
  6. Thanh tiến độ cuộn: đường `--seam` 2px dưới thanh trên (`animation-timeline: scroll(root)`).
  7. Icon app cuối trang nảy lên một lần (scale .55, xoay −10°, spring tim, 760ms).
- Giảm chuyển động: vầng sáng và mặt trời đứng yên, đường nối đứng yên, thông báo hiện thẳng, không chia từ, không nghiêng, không hai máy gặp nhau, không thanh tiến độ; mọi thứ hiện ngay.

**Cho phép:**
- lớp nội dung nhân đôi cắt theo đường nối ở màn đầu;
- đường nối hồng 1px trong điện thoại ở màn đầu;
- vòng lặp nhịp tim chỉ ở tay nắm đường nối;
- chữ tiêu đề trồi lên từng từ (một lần);
- nghiêng 3D điện thoại theo chuột;
- hai máy trượt vào gần nhau theo cuộn;
- thanh tiến độ cuộn hồng 2px;
- chữ Love Serif nghiêng;
- nền hồng nhạt (theme sáng của app, cùng màu nền màn "Chúng mình") ở màn đầu, đổi sắc trời theo từng section;
- vầng sáng radial mềm mỗi section, trôi theo cuộn (không tự chạy);
- mặt trời rạng sáng ở màn đầu (lên một lần).

**Đã loại:**
- pastel hồng + mockup + thẻ tính năng;
- đen–vàng sang chảnh;
- thư tay, polaroid.

**Đã bỏ:** nền chia đôi trắng–đen cả trang (quá gắt), tiêu đề hai tông, khối đêm tràn ngang trên điện thoại.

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
| `--day` | `#fdf3f2` | nền thanh trên, trang phụ; bằng `--sky-dawn` |
| `--sky-dawn` → `--sky-dusk-2` | `#fdf3f2` `#fdeee4` `#fbf3e2` `#fbe8da` `#fbe2d8` `#f7e2e6` `#f2e3ee` `#eee1ef` | sắc trời từng section (rạng sáng, sáng, trưa, chiều, hoàng hôn, chiều tà, chạng vạng, chạng vạng 2). Chữ `--ink` ≥14:1, `--muted` và `--crimson` ≥5:1 trên mọi sắc |
| `--light-rose` / `--light-peach` / `--light-gold` / `--light-lilac` | hồng .5, đào .62, vàng .66, tím .6 | tâm vầng sáng, tắt dần về trong suốt |
| `--day-2` | `#f6e6e6` | khối phụ (ô ảnh album) |
| `--ink` | `#1e1418` | chữ, 16,5:1 |
| `--muted` | `#6b5b61` | chữ phụ, 5,9:1 |
| `--night` | `#160e12` | khung điện thoại, viền vỏ máy |
| `--night-2` | `#21161b` | nền màn điện thoại trước khi ảnh tải |
| `--cream`, `--muted-night`, `--rose`, `--rose-2` | | giữ tên cho trang phụ, trang chủ không dùng |
| `--crimson` | `#ad2d47` | **hành động** (nút, link), 5,9:1 trên nền; chữ trắng trên nó 6,5:1 |
| `--blush` | `#ffecef` | nền khối nhẹ (`--soft`), ô số trang hỗ trợ |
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
- Mỗi cột cách giữa trang `clamp(24px, 5vw, 72px)`.
- Bo góc: 12 (nhỏ), 20 (thẻ), 32 (khối lớn), 999 (nút).
- Bóng: `0 24px 48px -28px rgb(60 10 20 / .35)` cho điện thoại, ảnh, thẻ.

## Chuyển động

| Token | Giá trị |
|---|---|
| `--t-fast` | 240ms |
| `--t-med` | 420ms |
| `--t-seam` | 700ms |
| `--ease-out` | `cubic-bezier(.22,1,.36,1)` |
| `--ease-heart` | `cubic-bezier(.34,1.4,.64,1)` (chỉ tim) |
| stagger | 60ms, tối đa 6 phần tử |
