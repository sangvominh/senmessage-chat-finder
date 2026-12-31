# Kế hoạch SenMessage đến 3/1/2027

**Trải nghiệm chính:** gặp lại kỷ niệm mỗi ngày. Mỗi ngày có một lá thư niêm phong, mở ra là một đoạn chat cũ hiện lại từng tin một.

**Hạn bàn giao:** 20:00 Chủ nhật 3/1/2027, giờ Việt Nam (tạm tính, Minh chưa chốt).

**Không làm:** bịa dữ liệu, tốn tiền, đổi công nghệ (React, TypeScript, Vite, chạy hoàn toàn trên máy người dùng).

## Lộ trình

| Ngày      | Người dùng thấy gì                                                                | Xong khi                                                                        |
| --------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Hai 28/12 | Mở app là thấy lá thư hôm nay. Mở rồi thì thư nằm trong album                     | Một năm liền không lặp lá nào; mở lại trong ngày vẫn đúng lá đó                 |
| Ba 29/12  | Gửi được kỷ niệm cho người ấy thành ảnh. Ẩn được đoạn không muốn thấy lại         | Ảnh mở đúng trên cỡ iPhone và Android; lá đã ẩn không bao giờ quay lại          |
| Tư 30/12  | Lời nhắc mỗi ngày qua lịch của điện thoại                                         | Lịch nhận được lời nhắc lặp lại hằng ngày, bấm vào thì mở app                   |
| Năm 31/12 | Nhập được tin nhắn Messenger, lỗi nào cũng có câu giải thích và việc cần làm tiếp | File theo cấu trúc có nguồn công bố nhập được; file hỏng hiện đúng câu báo lỗi  |
| Sáu 1/1   | Cuộc trò chuyện rất dài vẫn mở nhanh, có trạng thái chờ                           | 200.000 tin mở được trên máy giả lập điện thoại mà không đứng hình              |
| Bảy 2/1   | Sao lưu và chép album, hũ, thư sang máy khác. Soát lại câu chữ và giao diện       | Xuất rồi nhập lại trên trình duyệt trống ra đúng như cũ                         |
| CN 3/1    | Bản hoàn chỉnh. Chỉ thử tổng thể và sửa lỗi                                       | Đi hết các bước trên link thật bằng cỡ iPhone và Android, không còn lỗi đã biết |

## Tình trạng

- [x] Lá thư mỗi ngày và album
- [x] Gửi kỷ niệm, ẩn đoạn không muốn thấy
- [x] Lời nhắc mỗi ngày (chưa thử trên lịch của điện thoại thật)
- [x] Nhập từ Messenger (chưa thử với file thật)
- [x] Kiểm tra tự động trên cỡ điện thoại, tốc độ với cuộc trò chuyện dài
- [x] Sao lưu
- [x] Soát giao diện lần một: màn hình nhỏ, chỗ trống có lời dẫn
- [x] Soát lần hai: chạm thẳng vào tin nhắn cũng đọc nhanh hơn được
- [x] Đổi chỗ hai người khi app nhận nhầm ai là chủ máy
- [x] Hé lộ lá thư ngày mai, soát README
- [ ] Thử tổng thể

## Chưa kiểm chứng được

- File Instagram và Messenger thật, vì chỉ Minh có.
- iPhone thật. Kiểm tra tự động chỉ giả lập.
