# Love Story — landing page

Trang giới thiệu app Love Story và các trang cần cho App Store / Google Play. HTML, CSS, JS thuần, không cần build.

## Các trang

| Trang | File | Dùng cho |
|---|---|---|
| Trang chủ | `index.html` | Marketing URL (App Store), Website (Google Play) |
| Chính sách quyền riêng tư | `chinh-sach-quyen-rieng-tu.html` | Privacy Policy URL (cả hai store) |
| Điều khoản sử dụng | `dieu-khoan.html` | EULA / Terms (tuỳ chọn) |
| Hỗ trợ | `ho-tro.html` | Support URL (App Store) |
| Xoá tài khoản | `xoa-tai-khoan.html` | Delete account URL (Google Play, mục Data safety) |

Mỗi trang chỉ có một địa chỉ, không đuôi: `/ho-tro`. Địa chỉ cũ `/ho-tro.html` tự chuyển về (301). Địa chỉ sai hiện `404.html`.

## Sửa cấu hình

Mở `assets/js/config.js`:

- `contactEmail`: email liên hệ hiện ở mọi trang.
- `appStoreUrl`, `playStoreUrl`: dán link store khi app đã lên. Khi có link, nút “sắp ra mắt” tự thành nút tải.
- `policyUpdated`: ngày cập nhật hiện ở đầu các trang chính sách.

Email cũng được viết sẵn trong HTML (để trang vẫn đúng khi tắt JavaScript). Đổi email thì tìm và thay ở cả các file `.html`.

## SEO

- `<head>` mỗi trang: tiêu đề, mô tả, `canonical`, ảnh chia sẻ và dữ liệu có cấu trúc (JSON-LD). Sửa chữ thì sửa cả `og:` và `twitter:`.
- `sitemap.xml`: sửa nội dung trang nào thì đổi `lastmod` của trang đó. Thêm trang mới thì thêm vào đây và vào dòng `COPY` của `Dockerfile`.
- **Đổi tên miền**: thay `https://lovestory-landing-page.genztech.ap.vn` trong mọi file `.html`, `robots.txt` và `sitemap.xml`.
- **Khi app lên store**: thêm `"installUrl"` vào khối `MobileApplication` trong `index.html`, và `<meta name="apple-itunes-app" content="app-id=...">` để iPhone hiện thanh tải app.
- Không thêm đánh giá sao vào JSON-LD khi chưa có đánh giá thật: Google phạt.

## Chạy thử trên máy

Link giữa các trang không có đuôi `.html` nên cần chạy bằng nginx như bản thật:

```sh
docker build -t lovestory-landing . && docker run --rm -p 8080:80 lovestory-landing
# mở http://localhost:8080
```

## Triển khai (Dokploy hoặc Docker bất kỳ)

```sh
docker build -t lovestory-landing .
docker run -p 8080:80 lovestory-landing
```

Trên Dokploy: tạo Application, nguồn là repo này, Build Type = Dockerfile, cổng 80, gắn domain.

## Font

Bricolage Grotesque, Plus Jakarta Sans và Playfair Display Italic theo giấy phép SIL Open Font License 1.1 (`assets/fonts/OFL-*.txt`). Các font đã được cắt gọn chỉ giữ chữ Latin và tiếng Việt; bản Playfair Display cắt gọn được đổi tên thành “Love Serif” vì tên gốc là tên bảo lưu theo giấy phép.
