import type { Book, RawMessage, Who } from "../model";
import { addDays, dayKey, startOfToday } from "../utils/dates";
import { seededRandom } from "../utils/random";

/** Cuộc trò chuyện bịa của An và Vy, để xem app trước khi có tin nhắn của mình. */

type Line = [Who, string | number];

/** Những ngày có chuyện riêng: giờ bắt đầu, rồi từng câu. Số là số phút gọi. */
const STORIES: Record<string, [string, ...Line[]]> = {
  "2023-09-14": [
    "21:04",
    [0, "Chào cậu, tớ là An ngồi bàn sau lúc chiều. Cậu để quên cây bút xanh nè"],
    [1, "Ủa trời, tớ tìm nãy giờ luôn á"],
    [1, "Sao cậu biết nick tớ hay vậy?"],
    [0, "Tớ hỏi ba người mới ra đó"],
    [1, "Vì một cây bút hả?"],
    [0, "Bút xịn mà"],
  ],
  "2023-10-02": [
    "20:15",
    [1, "Bài này tớ đọc năm lần rồi vẫn không hiểu"],
    [0, "Gọi đi tớ giảng cho nhanh"],
    [0, 42],
    [1, "Cậu giảng dễ hiểu hơn thầy luôn"],
    [0, "Hôm nào cậu đãi tớ ly cà phê muối là được"],
  ],
  "2023-11-18": [
    "22:31",
    [0, "Hôm nay không thấy cậu đi học"],
    [1, "Tớ sốt"],
    [0, "Mở cửa đi, tớ treo cháo ở cổng rồi"],
    [1, "Cậu chạy mười hai cây số để treo tô cháo hả?"],
    [0, "Tiện đường mà"],
    [1, "Nhà cậu ở hướng ngược lại..."],
  ],
  "2023-12-25": [
    "19:42",
    [1, "Giáng sinh mà nhà thờ đông kinh khủng"],
    [0, "Cậu đứng đâu, tớ tìm cậu nãy giờ"],
    [1, "Chỗ cây thông, áo len đỏ nè"],
    [0, "Có khoảng bốn mươi người mặc áo len đỏ"],
    [1, "Người đang vẫy tay như bị khùng là tớ"],
    [0, "Thấy rồi. Nhìn một cái là thấy"],
  ],
  "2023-12-31": [
    "23:58",
    [0, "Còn hai phút nữa"],
    [1, "Cậu ước gì?"],
    [0, "Ước năm sau vẫn nhắn với cậu vào giờ này"],
    [1, "Dễ ợt, tớ duyệt"],
  ],
  "2024-01-21": [
    "23:12",
    [1, "Về quê mới ba ngày mà lạ ghê"],
    [0, "Lạ sao?"],
    [1, "Chắc là tớ nhớ cậu"],
    [1, "Gửi nhầm"],
    [0, "Không cho thu hồi đâu, tớ chụp màn hình rồi"],
  ],
  "2024-02-14": [
    "20:20",
    [0, "Tớ tập nói câu này trước gương cả tuần rồi"],
    [1, "Câu gì?"],
    [0, "Tớ thương cậu. Không phải kiểu bạn bàn sau"],
    [1, "Tớ biết từ hôm cây bút rồi"],
    [1, "Tớ cũng vậy"],
    [0, 38],
  ],
  "2024-03-09": [
    "02:58",
    [1, "Sao hai đứa còn thức vậy trời"],
    [0, "Tại cậu hỏi nếu biến thành con vật thì làm con gì"],
    [1, "Tớ vẫn chọn con lười"],
    [0, "Vậy tớ làm cái cây cho cậu bám"],
    [1, "Câu đó ba giờ sáng nghe mới lọt tai đó nha"],
    [0, "Ngủ đi, bốn tiếng nữa có tiết"],
    [1, "Cậu ngủ trước đi rồi tớ ngủ"],
  ],
  "2024-04-20": [
    "12:10",
    [1, "Quán phở đầu hẻm đóng cửa rồi cậu ơi"],
    [0, "Quán có bà chủ gọi hai đứa là hai con mèo ốm hả?"],
    [1, "Ừa, buồn ghê"],
    [0, "Lần sau tớ nấu phở cho cậu ăn, nấu nguyên nồi luôn"],
  ],
  "2024-06-09": [
    "22:40",
    [1, "Cậu quên thật rồi đúng không?"],
    [0, "Quên gì?"],
    [1, "Thôi không có gì"],
  ],
  "2024-06-19": [
    "21:33",
    [0, "Tớ xếp hàng mua bánh cậu thích nè. Tớ sai rồi"],
    [0, "Mười ngày này tớ gõ rồi xoá chắc trăm lần"],
    [1, "Tớ cũng ngồi nhìn chữ đang nhập của cậu hoài"],
    [1, "Bánh vị gì?"],
    [0, "Trà xanh, hai cái"],
    [1, "Vậy thì lên đây"],
  ],
  "2024-09-14": [
    "20:00",
    [1, "Tròn một năm cây bút xanh"],
    [0, "Tớ vẫn giữ nó nè, hết mực rồi"],
    [1, "Hôm nào mình đóng khung nó treo lên tường đi"],
  ],
  "2024-12-25": [
    "21:15",
    [0, "Năm nay khỏi tìm, tớ nắm tay từ nhà tới đây luôn"],
    [1, "Mà cậu vẫn đi lạc lúc mua khoai nướng đó"],
    [0, "Tại khoai thơm"],
    [1, "Quà của tớ sao?"],
    [0, "Cái khăn hơi ngắn một bên, nhưng tớ sẽ quàng tới già"],
    [1, "Tớ đan ba tháng đó, chê là tháo ra liền"],
  ],
  "2024-12-31": [
    "23:57",
    [1, "Báo cáo: điều ước năm ngoái đã hoàn thành"],
    [0, "Xin gia hạn thêm một năm"],
    [1, "Duyệt tiếp"],
  ],
  "2025-03-30": [
    "18:22",
    [0, "Chuyến xe đêm đi Đà Lạt tớ đặt rồi nha"],
    [1, "Tớ xếp đồ xong từ hôm qua"],
    [0, "Mới đi có hai ngày mà cậu mang bốn cái áo khoác?"],
    [1, "Hai cái là cho cậu, cậu có bao giờ mang đâu"],
  ],
  "2025-05-11": [
    "20:44",
    [1, "Tớ đậu rồi! Tớ đậu rồi cậu ơi!"],
    [0, "Tớ biết mà, tớ khoe cả xóm trọ rồi"],
    [1, "Mới có kết quả một phút trước mà?"],
    [0, "Tớ khoe từ tuần trước"],
    [1, "Lãnh lương đầu tiên tớ hứa dắt cậu đi ăn lẩu"],
  ],
  "2025-08-16": [
    "21:05",
    [1, "Phòng mới trống trơn, nghe tiếng vang luôn"],
    [0, "Để điện thoại đó, tớ ngồi với cậu tới khi ngủ"],
    [0, 312],
    [0, "Cậu ngủ từ phút thứ bốn mươi, tớ quên cúp máy"],
  ],
  "2025-10-05": [
    "19:30",
    [0, "Mưa Sài Gòn ngập tới đầu gối rồi"],
    [1, "Khi nào rảnh cậu dạy tớ bơi nha, chắc cần gấp"],
    [0, "Nhận học viên, học phí là hai cái ôm"],
  ],
  "2025-12-25": [
    "22:06",
    [1, "Giáng sinh đầu tiên không ở cùng một thành phố"],
    [0, "Tớ đang đứng ở chỗ cây thông năm đầu nè"],
    [1, "Có thấy ai áo len đỏ vẫy tay không?"],
    [0, "Có bốn mươi người. Không ai vẫy như cậu"],
    [1, "Nhớ cậu ghê"],
    [0, "Năm sau nhất định đứng đây hai đứa"],
    [1, 55],
  ],
  "2025-12-31": ["23:59", [0, "Đơn xin gia hạn lần ba"], [1, "Lần này duyệt trọn đời"]],
  "2026-04-18": [
    "17:48",
    [0, "Tớ xin chuyển công tác được rồi"],
    [1, "Chuyển đi đâu?"],
    [0, "Đi về chỗ cậu"],
    [1, "Tớ đang khóc giữa siêu thị nè, bắt đền đó"],
    [0, 26],
  ],
  "2026-07-04": [
    "09:12",
    [1, "Con mèo ngoài ban công đẻ ba đứa rồi"],
    [0, "Đặt tên chưa?"],
    [1, "Phở, Khoai, với Bút Xanh"],
    [0, "Hứa là chỉ nuôi một đứa thôi đó"],
    [1, "Tớ đâu có hứa, cậu tự hứa mà"],
  ],
  "2026-09-14": [
    "20:20",
    [0, "Ba năm rồi, cho mượn cây bút không?"],
    [1, "Hết mực rồi mà"],
    [0, "Để ký giấy nhận nuôi ba con mèo"],
    [1, "Đưa đây tớ ký"],
  ],
};
/** Chuyện thường ngày. */
const DAILY: [Who, string][][] = [
  [
    [0, "Dậy chưa đó?"],
    [1, "Mới mở được một mắt"],
    [0, "Mở mắt kia đi, trễ giờ rồi"],
    [1, "Mắt kia xin nghỉ phép"],
  ],
  [
    [0, "Trưa ăn gì vậy?"],
    [1, "Cơm tấm"],
    [0, "Lại cơm tấm?"],
    [1, "Cơm tấm không bao giờ phản bội ai"],
  ],
  [
    [0, "Trời sắp mưa đó, mang áo mưa chưa?"],
    [1, "Chưa"],
    [0, "Biết ngay mà, trong cốp có một cái"],
  ],
  [
    [0, "Nghe bài này chưa?"],
    [1, "Đang nghe lần thứ sáu"],
    [0, "Gu cũng được đó"],
    [1, "Gu ai người đó khen"],
  ],
  [
    [0, "Tới nhà chưa?"],
    [1, "Tới rồi"],
    [0, "Rồi yên tâm"],
  ],
  [
    [0, "Có con mèo ngồi trên yên xe tớ"],
    [1, "Chụp hình liền"],
    [0, "Nó không cho đi"],
    [1, "Vậy xe đó của nó rồi"],
  ],
  [
    [0, "Bài tập xong chưa?"],
    [1, "Xong phần tên"],
    [0, "Tiến độ tốt"],
  ],
  [
    [0, "Cho hỏi xíu"],
    [1, "Hỏi đi"],
    [0, "Bún bò hay bún riêu?"],
    [1, "Câu hỏi gì mà ác vậy"],
    [1, "Bún bò"],
  ],
  [
    [0, "Nay mệt quá"],
    [1, "Kể nghe coi"],
    [0, "Kể xong chắc mệt hơn"],
    [1, "Vậy ăn chè trước rồi kể"],
  ],
  [
    [0, "Phim này ai chết vậy?"],
    [1, "Không nói"],
    [0, "Nói nhỏ thôi"],
    [1, "Ai cũng chết"],
  ],
  [
    [0, "Đang làm gì đó?"],
    [1, "Đang định nhắn cho cậu"],
    [0, "Nhanh hơn một bước nha"],
  ],
  [
    [0, "Kẹt xe cứng ngắc"],
    [1, "Đứng ở đâu rồi?"],
    [0, "Vẫn chỗ nửa tiếng trước"],
  ],
];
/** Chuyện sau khi đã thương nhau. Số -1 là một cuộc gọi. */
const SWEET: Line[][] = [
  [
    [0, "Cậu ngủ ngon nha"],
    [1, "Ngủ ngon, mơ thấy tớ thì nhớ chào"],
    [0, "Chào hoài luôn"],
  ],
  [
    [0, "Nhớ cậu quá"],
    [1, "Mới gặp hồi chiều mà"],
    [0, "Chiều xa lắm rồi"],
  ],
  [
    [0, "Về tới nhắn tớ liền nha"],
    [1, "Tới rồi nè"],
    [0, "Ôm một cái"],
    [1, "Ôm lại hai cái"],
  ],
  [
    [0, "Hôm nay cậu cười nhiều ghê"],
    [1, "Tại ai?"],
    [0, "Tại tớ chứ ai"],
  ],
  [
    [0, "Ăn tối chưa?"],
    [1, "Chưa"],
    [0, "Tớ đặt rồi, mười phút nữa ra lấy"],
    [1, "Thương cậu nhất"],
  ],
  [
    [0, "Gọi xíu không?"],
    [1, "Gọi đi"],
    [0, -1],
  ],
];

const FIRST_DAY = new Date(2023, 8, 14);

export function demoBook(): Book {
  const messages: RawMessage[] = [];
  const today = startOfToday();
  for (let d = FIRST_DAY, i = 0; d < today; d = addDays(d, 1), i++) {
    messages.push(...demoDay(d, i).sort((a, b) => a.t - b.t));
  }
  return { id: "mau", names: ["An", "Vy"], format: "json", messages };
}

function demoDay(d: Date, i: number): RawMessage[] {
  const k = dayKey(d);
  const random = seededRandom(i * 7919 + 13);
  random();
  const at = (h: number, m: number) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
  const say = ([f, x]: Line, t: number): RawMessage =>
    typeof x === "number" ? { t, f, call: x * 60 } : { t, f, s: x };
  const out: RawMessage[] = [];

  const story = STORIES[k];
  if (story) {
    const [clock, ...lines] = story;
    const [h = 0, m = 0] = clock.split(":").map(Number);
    let t = at(h, m);
    for (const line of lines) {
      out.push(say(line, t));
      // Đêm giao thừa phải nhắn nhanh để không sang ngày mới.
      if (h === 23 && m >= 57) t += 12_000;
      else t += (k === "2024-03-09" ? 8 : 1 + Math.floor(random() * 3)) * 60_000;
    }
    return out;
  }

  // Mười ngày giận nhau, rồi một chuỗi ngày không bỏ lỡ hôm nào.
  if (k > "2024-06-09" && k < "2024-06-19") return out;
  const streak = k >= "2025-02-01" && k <= "2025-05-20";
  if (!streak && random() < 0.18) return out;

  const pool: Line[][] = k > "2024-02-14" ? [...DAILY, ...SWEET, ...SWEET] : DAILY;
  const hours = (
    [
      [7, 0.35],
      [12, 0.4],
      [20, 1],
    ] as const
  ).filter(([, chance]) => random() < chance);
  for (const [h] of hours) {
    let t = at(h + Math.floor(random() * 2.4), Math.floor(random() * 50));
    const swap = random() >= 0.56;
    for (const [f, x] of pool[Math.floor(random() * pool.length)] ?? []) {
      const who: Who = swap ? (f ? 0 : 1) : f;
      let line = x;
      if (x === -1) line = 6 + Math.floor(random() * 70);
      else if (typeof x === "string" && random() < 0.13) {
        line = who ? `Trời ơi, ${x.charAt(0).toLowerCase()}${x.slice(1)}` : `${x} hì hì`;
      }
      out.push(say([who, line], t));
      t += (1 + Math.floor(random() * 4)) * 60_000;
    }
  }
  return out;
}
