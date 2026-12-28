import { isIos } from "./install";

const APP = "https://sangvominh.github.io/senmessage-chat-finder/";
const two = (n: number) => String(n).padStart(2, "0");

/**
 * Lời nhắc lặp lại lúc 8 giờ tối hằng ngày. App không có máy chủ nên không tự gửi
 * thông báo được, đành nhờ lịch: file lịch trên iPhone, Google Calendar trên máy khác.
 */
export function dailyReminder(now = new Date(), ios = isIos): string {
  if (ios) return "./nhac-moi-ngay.ics";
  const day = `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}`;
  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: "Mở lá thư hôm nay",
    details: APP,
    dates: `${day}T200000/${day}T201000`,
    recur: "RRULE:FREQ=DAILY",
  });
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}
