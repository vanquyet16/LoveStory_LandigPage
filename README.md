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

Khi chạy bằng nginx trong `Dockerfile`, cả hai dạng đều mở được: `/ho-tro` và `/ho-tro.html`.

## Sửa cấu hình

Mở `assets/js/config.js`:

- `contactEmail`: email liên hệ hiện ở mọi trang.
- `appStoreUrl`, `playStoreUrl`: dán link store khi app đã lên. Khi có link, nút “sắp ra mắt” tự thành nút tải.
- `policyUpdated`: ngày cập nhật hiện ở đầu các trang chính sách.

Email cũng được viết sẵn trong HTML (để trang vẫn đúng khi tắt JavaScript). Đổi email thì tìm và thay ở cả các file `.html`.

## Chạy thử trên máy

```sh
python3 -m http.server 8080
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
