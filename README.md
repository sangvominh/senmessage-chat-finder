# SenMessage 💌

Biến tin nhắn Instagram của hai người thành recap và cuốn kỷ niệm. Dùng ngay trên điện thoại.

## **[Mở SenMessage](https://sangvominh.github.io/senmessage-chat-finder/)**

Bấm **Xem thử** để xem trước với tin nhắn mẫu.

## Cách dùng

**1. Thêm vào màn hình chính**

- **iPhone:** mở link bằng Safari, bấm **Chia sẻ → Thêm vào MH chính**. Sau đó mở app từ màn hình chính rồi mới nhập tin nhắn.
- **Android:** mở link bằng Chrome, bấm **Thêm vào màn hình chính** trong app hoặc trong menu ⋮.

**2. Xin file từ Instagram**

Bấm **Bắt đầu → Mở Instagram** rồi xác nhận. Nếu trang chưa chọn sẵn, hãy chọn: xuất ra thiết bị, chỉ **Tin nhắn**, từ trước đến nay, định dạng **JSON**.

Instagram gửi email khi file xong, có thể mất vài giờ đến vài ngày. Nhớ tải trong 4 ngày.

**3. Chọn file**

Mở lại SenMessage, bấm **Đã tải file về → Chọn file**. Không cần giải nén. Chọn một người, đặt tên gọi, rồi xem recap.

## Có gì trong app

| Mục         | Để làm gì                                           |
| ----------- | --------------------------------------------------- |
| **Hôm nay** | Ngày này năm xưa hai bạn nhắn gì                    |
| **Recap**   | Xem lại từng năm, chia sẻ thành ảnh story           |
| **Đoán**    | Ai đã nói câu này, năm nào                          |
| **Hũ**      | Giữ những tin nhắn bạn thích                        |
| **Mốc**     | Lần đầu nói nhớ, cuộc gọi dài nhất, mốc bạn tự thêm |

Trong **Hôm nay** còn có lời hứa chưa làm, thư gửi tương lai và tìm kiếm.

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
├── book/      # Các màn hình, recap, và analysis.ts (mọi phép tính)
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
