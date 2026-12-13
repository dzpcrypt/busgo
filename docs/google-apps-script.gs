// TV5 - Mã Google Apps Script để BusGo gửi email khi chạy trên Render (Render chặn cổng SMTP).
// Dán toàn bộ file này vào https://script.google.com (Dự án mới), sửa SECRET,
// rồi Triển khai > Tùy chọn triển khai mới > Ứng dụng web
// (Thực thi với tư cách: Tôi, Người có quyền truy cập: Bất kỳ ai).
// Sau đó đặt trên Render: GOOGLE_SCRIPT_URL = link Web App, MAIL_SECRET = giống SECRET bên dưới.
const SECRET = 'doi-chuoi-nay-thanh-chuoi-bi-mat';

function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  if (data.secret !== SECRET) return ContentService.createTextOutput('sai secret');
  MailApp.sendEmail({ to: data.to, subject: data.subject, htmlBody: data.html, name: 'BusGo' });
  return ContentService.createTextOutput('ok');
}
