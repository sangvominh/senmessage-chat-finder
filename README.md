# SenMessage 💌

Mỗi ngày mở một lá thư, gặp lại một đoạn chat cũ của hai người. Dùng ngay trên điện thoại.

## **[Mở SenMessage](https://sangvominh.github.io/senmessage-chat-finder/)**

Bấm **Xem thử với tin nhắn mẫu** để xem trước. Đó là tin nhắn bịa của An và Vy.

## Cách dùng

**1. Thêm vào màn hình chính**

- **iPhone:** mở link bằng Safari, bấm **Chia sẻ → Thêm vào MH chính**. Sau đó mở app từ màn hình chính rồi mới nhập tin nhắn.
- **Android:** mở link bằng Chrome, bấm **Thêm vào màn hình chính** trong app hoặc trong menu ⋮.

**2. Xin file từ Instagram**

Bấm **Bắt đầu → Mở Instagram** rồi xác nhận. Nếu trang chưa chọn sẵn, hãy chọn: xuất ra thiết bị, chỉ **Tin nhắn**, từ trước đến nay, định dạng **JSON**.

Instagram gửi email khi file xong, có thể mất vài giờ đến vài ngày. Nhớ tải trong 4 ngày.

**3. Chọn file**

Mở lại SenMessage, bấm **Đã tải file về → Chọn file**. Không cần giải nén. Chọn một người, đặt tên gọi, rồi mở lá thư đầu tiên.

## Có gì trong app

| Mục         | Để làm gì                                                     |
| ----------- | ------------------------------------------------------------- |
| **Hôm nay** | Lá thư của ngày hôm nay. Kéo xuống để xem ngày này năm xưa    |
| **Album**   | Những lá thư đã mở                                            |
| **Recap**   | Xem lại từng năm, chia sẻ thành ảnh story                     |
| **Thêm**    | Các mốc, trò đoán, hũ, lời hứa, thư gửi tương lai và tìm kiếm |

**App chọn thư thế nào?** Ưu tiên chuyện đáng nhớ của đúng ngày này năm xưa, rồi đến những đoạn ngọt ngào hoặc có cuộc gọi. Mỗi lá chỉ gửi một lần. Đoạn có nhắc chia tay, tang lễ hay mật khẩu thì không được chọn.

## Hỏi nhanh

**Tin nhắn có bị gửi đi đâu không?** Không. App không có máy chủ và chặn mọi kết nối ra ngoài.

**Có mất dữ liệu không?** Tải lại trang thì không mất. Xoá dữ liệu trình duyệt hoặc gỡ app thì mất, nên hãy giữ lại file Instagram.

**Có tin mới thì sao?** Xin file mới, rồi bấm **⋯ → Nhập tin nhắn mới**. Cùng một người thì tin mới được ghép thêm, chọn người khác thì thay cuốn cũ.

**Có dùng được với Messenger hay nhóm chat không?** Chưa. Hiện chỉ có Instagram, trò chuyện hai người.

---

## Chi tiết kỹ thuật

_Chỉ dùng app thì không cần đọc phần này._

### Chạy trên máy tính

Cần [Node.js](https://nodejs.org) 22 trở lên.

```bash
npm install
npm run dev
```

| Lệnh             | Việc                           |
| ---------------- | ------------------------------ |
| `npm run build`  | Dựng bản chính thức vào `dist` |
| `npm test`       | Chạy kiểm thử                  |
| `npm run lint`   | Kiểm tra code                  |
| `npm run format` | Định dạng code                 |

### Cấu trúc

```
src/
├── import/    # Các bước nhập, đọc zip, đọc JSON và HTML của Meta
├── book/      # Các màn hình, recap, analysis.ts (phép tính), moments.ts (chọn thư mỗi ngày)
├── storage/   # IndexedDB cho tin nhắn, localStorage cho hũ, thư, mốc
├── demo/      # Tin nhắn mẫu
├── ui/        # Thành phần dùng chung
└── styles/
```

- **Công nghệ:** React 18, TypeScript, Vite, Dexie.
- **File zip** được đọc từng phần, nên bản xuất nặng vẫn mở được trên điện thoại. Cần iOS 16.4 hoặc Chrome 103 trở lên.
- **Mất mạng** vẫn mở được app, nhờ service worker tạo trong `vite.config.ts`.
- **Đưa lên web:** mỗi lần `main` đổi, `.github/workflows/deploy.yml` chạy kiểm thử rồi đẩy bản dựng lên nhánh `gh-pages`.
- `specs/` và `plan.md` là tài liệu của bản đầu, khi app còn chấm "độ sến" từng tin.

## Tác giả và giấy phép

[@sangvominh](https://github.com/sangvominh) · [MIT](LICENSE)
