/** Trang "Xuất thông tin của bạn" trong Trung tâm tài khoản của Meta. */
export const EXPORT_PAGE = "https://accountscenter.instagram.com/info_and_permissions/dyi";

/**
 * Cùng trang đó, chọn sẵn tin nhắn, mọi thời gian, JSON, ảnh nhẹ, theo tài liệu
 * Data Portability của Meta. Nếu Meta bỏ qua phần chọn sẵn thì trang vẫn mở bình thường.
 */
export const EXPORT_PAGE_PREFILLED = `${EXPORT_PAGE}?source=external&account_type=1&sections[0]=IG_MESSAGES&format=JSON&date_range=ALL_TIME&quality=LOW`;

/**
 * Trang tải tin nhắn mã hoá đầu cuối của Messenger ("Download secure storage data").
 * Nguồn: https://github.com/pKai3/messenger-analysis
 */
export const MESSENGER_PAGE = "https://www.facebook.com/secure_storage/dyi";

/** Bản xuất thông thường của Facebook, có tin nhắn từ trước khi Messenger mã hoá. */
export const FACEBOOK_EXPORT_PAGE = "https://www.facebook.com/dyi";

const two = (n: number) => String(n).padStart(2, "0");

/** Lời nhắc Google Calendar vào 8 giờ tối gần nhất, cách bây giờ ít nhất ba tiếng. */
export function reminderLink(now = new Date()): string {
  const d = new Date(now.getTime() + 3 * 36e5);
  if (d.getHours() >= 20) d.setDate(d.getDate() + 1);
  const day = `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}`;
  const text = encodeURIComponent("Mở SenMessage, tải file Instagram");
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${day}T200000/${day}T201000`;
}
