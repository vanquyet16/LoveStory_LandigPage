// Báo cho CSS là có JS (để ẩn trước các phần hiện dần). Không có JS thì mọi thứ hiện sẵn.
document.documentElement.classList.add('js');

// Cấu hình chung của site — sửa ở đây là đổi trên mọi trang.
// Khi app đã lên store: dán link vào appStoreUrl / playStoreUrl → nút "Sắp có" tự đổi thành nút tải.
window.SITE = {
  appName: 'Love Story',
  contactEmail: 'quyetfbi189@gmail.com',
  appStoreUrl: 'https://apps.apple.com/app/id6850049783',
  playStoreUrl: '',
  // Ngày cập nhật chính sách (hiện ở đầu các trang pháp lý)
  policyUpdated: '21/12/2026',
};
