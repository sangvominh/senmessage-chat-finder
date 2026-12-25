# SenMessage 💌

> _Tìm lại những khoảnh khắc ngọt ngào trong tin nhắn Instagram._

Đưa tin nhắn vào, app chấm "độ sến" từng tin từ 0 đến 5 và hiện lại cuộc trò chuyện để bạn đọc và tìm kiếm. App chạy ngay trên trình duyệt của bạn.

## Cách dùng

### 1. Mở app

Cần cài [Node.js](https://nodejs.org) (bản LTS) trước. Tải mã nguồn về (nút **Code → Download ZIP** rồi giải nén, hoặc `git clone`), mở terminal trong thư mục vừa tải và gõ:

```bash
npm install
npm run dev
```

Mở <http://localhost:5173> và nhấn **Bắt đầu**. Giữ terminal mở trong lúc dùng, nhấn `Ctrl+C` để tắt. Những lần sau chỉ cần `npm run dev`.

### 2. Đưa tin nhắn vào

**Cách nhanh, để thử:** chọn **📋 Dán tin nhắn**, dán mỗi tin một dòng rồi nhấn **Phân tích**.

```
Anh: Em ơi nhớ em quá
Em: Em cũng nhớ anh
```

**Cách đầy đủ:** dùng file tải từ Instagram.

1. Trong Instagram, mở **menu ☰ → Trung tâm tài khoản → Thông tin và quyền của bạn → Xuất thông tin của bạn**. Tên mục có thể hơi khác tùy phiên bản.
2. Tạo bản xuất về thiết bị, chỉ chọn **Tin nhắn**, định dạng **JSON**, và chọn khoảng thời gian bạn muốn.
3. Chờ Instagram báo file đã sẵn sàng, tải về và giải nén.
4. Trong app, chọn **📁 File / Thư mục → Chọn thư mục export**, rồi chọn thư mục `messages/inbox` hoặc thư mục của một cuộc trò chuyện.

### 3. Xem lại

- **Đọc:** nếu có nhiều cuộc trò chuyện, chọn một cuộc để mở.
- **Tìm:** gõ từ khóa vào ô tìm kiếm, bấm ↑ ↓ để nhảy giữa các kết quả.
- **Đổi tin nhắn khác:** nhấn **Tải file mới**. Dữ liệu cũ trong app sẽ bị xóa.

### Đang bị lỗi

- **Thanh lọc mức sến:** kéo lên mức 1–5 thì không hiện tin nào. Hãy để ở mức **Tất cả**.
- **Tải lại trang:** app quay về màn hình chào, bạn phải đưa tin nhắn vào lại.
- **Phân tích bằng AI:** model Gemini mà app gọi đã bị Google ngừng từ 01/06/2026. Phần chấm điểm có sẵn không cần AI.

### Tin nhắn của tôi có bị gửi đi đâu không?

Không, trừ khi bạn tự nhập Gemini API key và nhấn **Phân tích sâu hơn bằng AI**. Khi đó nội dung tin nhắn được gửi tới Google.

---

## Chi tiết kỹ thuật

_Phần này dành cho ai muốn tìm hiểu hoặc sửa code. Chỉ dùng app thì không cần đọc._

### Thang điểm sến

| Mức | Ý nghĩa      | Ví dụ                                  |
| --- | ------------ | -------------------------------------- |
| 0   | Bình thường  | "ok", "ừ", "mai đi ăn"                 |
| 1   | Hơi sến nhẹ  | "về chưa?", "nhớ ăn cơm nha"           |
| 2   | Sến vừa      | "ngủ ngon nha", "nhớ em/anh"           |
| 3   | Sến rõ       | "yêu em", "bé yêu ơi"                  |
| 4   | Rất sến      | "nhớ em quá đi", "muốn ôm em"          |
| 5   | Sến đỉnh cao | "yêu em nhiều lắm, không thể thiếu em" |

### Công nghệ

- **Giao diện:** React 18, TypeScript, Vite, Tailwind CSS v4, react-virtuoso
- **Lưu trữ:** IndexedDB (Dexie.js) trong trình duyệt, không có server
- **Chấm điểm:** từ điển regex tiếng Việt, và Gemini API (tùy chọn)
- **Đọc dữ liệu:** file export JSON hoặc HTML, hoặc văn bản dán

### Lệnh cho người phát triển

| Lệnh             | Việc                                                          |
| ---------------- | ------------------------------------------------------------- |
| `npm run dev`    | Chạy app trên máy                                             |
| `npm run lint`   | Kiểm tra code                                                 |
| `npm run format` | Định dạng code                                                |
| `npm run build`  | Tạo bản production (đang lỗi: thiếu `vitest` và một lỗi kiểu) |
| `npm test`       | Chạy test (đang lỗi: thiếu `vitest`)                          |

### Cấu trúc thư mục

```
src/
├── components/         # React components
│   ├── chat/           # ChatBubble, ChatList, ChatViewer, ...
│   ├── common/         # Layout, ErrorBoundary, ApiKeyInput, ...
│   ├── conversation/   # ConversationPicker, ConversationSummary
│   ├── filter/         # SweetnessSlider, SearchBar, FilterStatus
│   └── upload/         # OnboardingScreen, UploadArea
├── hooks/              # React hooks (useFileUpload, useLocalScoring, ...)
├── i18n/               # Tiếng Việt string constants
├── models/             # TypeScript types & interfaces
├── services/
│   ├── ai/             # Gemini service, rate limiter, batch manager
│   ├── parser/         # JSON parser, HTML parser, paste parser
│   ├── scoring/        # Local Vietnamese sweetness scorer
│   └── storage/        # Dexie.js IndexedDB wrapper
└── utils/              # Decode utilities, message filter
```

### Vì sao là Instagram mà không phải Messenger?

Messenger bật mã hóa đầu cuối mặc định, nên file export thông thường không còn nội dung các đoạn chat đã mã hóa.

## Tác giả và giấy phép

[@sangvominh](https://github.com/sangvominh) · [MIT](LICENSE)
