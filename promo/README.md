# Video quảng cáo Love Story (dọc 9:16, 60 giây)

Video dựng từ trang HTML trong thư mục này. Nhạc nền và hiệu ứng âm thanh được tổng hợp bằng code, nên không dùng tài sản có bản quyền. Font, icon và ảnh lấy từ `../assets` của landing.

Thư mục này không nằm trong ảnh Docker của landing, vì `Dockerfile` chỉ copy các trang HTML và `assets`.

## Dựng lại

```bash
./promo/build.sh
```

Cần python3 + numpy, Node 22 + Playwright (Chromium) và ffmpeg có libx264 + aac. Quá trình chụp 1800 khung mất khoảng 12 phút.

Kết quả nằm trong `promo/out/`, thư mục này không được commit:

- `love-story-promo-9x16.mp4`: 1080×1920, 30 fps, H.264 + AAC 48 kHz stereo
- `cover.png`: ảnh bìa lấy ở giây 57,5
- `music.wav`: nhạc nền đã trộn hiệu ứng
- `frames/`: các khung PNG

## Các file

| File | Vai trò |
|---|---|
| `timeline.json` | Mốc thời gian dùng chung cho hình và tiếng: các cảnh `{id, start, end}` và `cues {tên: [giây trong cảnh, hiệu ứng âm thanh]}`. |
| `video.html` | 12 cảnh và toàn bộ câu chữ trên màn. |
| `video.css` | Bố cục sân khấu 1080×1920. |
| `video.js` | `window.seek(t)` dựng đúng trạng thái tại giây `t`. Mọi chuyển động tính từ `t`, không có animation tự chạy, nên khung nào chụp ra cũng giống nhau. |
| `render.mjs` | Mở `video.html` bằng Chromium và chụp từng khung. |
| `audio.py` | Nhạc 100 BPM (F–C–Dm–B♭) cùng các hiệu ứng (nhịp tim, whoosh, pop, ting, màn trập, ghim…), đặt theo `timeline.json`. |
| `build.sh` | Chạy `audio.py`, rồi `render.mjs`, rồi ffmpeg. |

## Sửa nhanh

- **Câu chữ:** sửa trong `video.html`. Tiêu đề dùng `<br>` để ngắt dòng, `<em>` cho phần chữ nghiêng màu hồng.
- **Thời điểm một hiệu ứng:** sửa số giây trong `cues` của `timeline.json`. Hình và tiếng cùng đọc từ đây.
- **Thời lượng cảnh:** đổi `start`/`end`. Nên giữ bội số của 0,6 s (một phách nhạc) để đổi cảnh rơi đúng nhịp.
- **Xem nhanh trong trình duyệt:**
  - chạy `npx serve .` (hoặc bất kỳ server tĩnh nào) ở gốc repo, rồi mở `promo/video.html?play`;
  - thêm `&t=20` để nhảy tới giây 20.
- **Chụp thử một đoạn:** `node promo/render.mjs --from 19 --to 24 --step 3 --out /tmp/thu`.
