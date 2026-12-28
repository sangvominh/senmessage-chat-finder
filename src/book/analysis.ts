import type { Media, Message, RawMessage, Who } from "../model";
import { addDays, dayKey, daysBetween, formatDuration, formatTime, fromKey } from "../utils/dates";
import { formatNumber, removeAccentsLower } from "../utils/text";

export interface BookIndex {
  messages: Message[];
  days: string[];
  byDay: Map<string, Message[]>;
  /** Số lần mỗi câu được nhắn y hệt, để nhận ra câu đặc biệt. */
  repeats: Map<string, number>;
  years: string[];
}

const inOrder = (raw: RawMessage[]) => raw.every((r, i) => i === 0 || raw[i - 1]!.t <= r.t);

export function indexBook(raw: RawMessage[]): BookIndex {
  // Các hàm bên dưới đều dựa vào thứ tự thời gian. Tin lưu trên máy vốn đã xếp sẵn.
  const sorted = inOrder(raw) ? raw : raw.slice().sort((a, b) => a.t - b.t);
  const messages: Message[] = [];
  const byDay = new Map<string, Message[]>();
  const repeats = new Map<string, number>();
  // Chỉ cần tính lại ngày khi đã qua nửa đêm.
  let k = "";
  let dayEnd = -Infinity;
  let day: Message[] = [];
  let lastTime = NaN;
  /** Mỗi người đã có mấy tin ở đúng thời điểm này. */
  let same: [number, number] = [0, 0];
  for (const r of sorted) {
    if (r.t >= dayEnd) {
      const date = new Date(r.t);
      k = dayKey(date);
      dayEnd = addDays(date, 1).getTime();
      day = [];
      byDay.set(k, day);
    }
    if (r.t !== lastTime) {
      lastTime = r.t;
      same = [0, 0];
    }
    const n = same[r.f]++;
    const m: Message = { ...r, id: n ? `${r.t}-${r.f}-${n}` : `${r.t}-${r.f}`, k };
    messages.push(m);
    day.push(m);
    if (m.s) repeats.set(m.s, (repeats.get(m.s) ?? 0) + 1);
  }
  const days = [...byDay.keys()];
  const years = [...new Set(days.map((d) => d.slice(0, 4)))];
  return { messages, days, byDay, repeats, years };
}

/** Vị trí của một tin theo mã, -1 nếu không có. Mã bắt đầu bằng thời điểm gửi nên tìm nhị phân được. */
export function positionOf({ messages }: BookIndex, id: string): number {
  const t = Number.parseInt(id, 10);
  let from = 0;
  let to = messages.length;
  while (from < to) {
    const middle = (from + to) >> 1;
    if (messages[middle]!.t < t) from = middle + 1;
    else to = middle;
  }
  for (let i = from; messages[i]?.t === t; i++) if (messages[i]?.id === id) return i;
  return -1;
}

export const messageById = (index: BookIndex, id: string): Message | undefined =>
  index.messages[positionOf(index, id)];

// ---------- đọc cảm xúc trong câu chữ ----------

const START = "(?:^|[^\\p{L}])";
const STOP = "(?![\\p{L}])";
/** Tìm thô trước cho nhanh, thấy rồi mới xét ranh giới từ. */
export const word = (inside: string) => {
  const rough = new RegExp(inside, "i");
  const exact = new RegExp(`${START}(?:${inside})${STOP}`, "iu");
  return { test: (s: string) => rough.test(s) && exact.test(s) };
};

const YOU = "cậu|em|anh|bạn|nhau|bé|vợ|chồng|mày|tớ|ck|vk|a|e";
const MISS = word(`nhớ (?:${YOU}|quá|ghê|lắm)|miss (?:you|u)`);
const LOVE = word(`(?:thương|yêu|iu) (?:${YOU}|nhiều|nhìu|lắm)|love (?:you|u)`);
const CUDDLE = word("ôm|hôn|ngủ ngon");
const PROMISE = word("hôm nào|lần sau|khi nào rảnh|hứa|nhất định");
const NOT_PROMISE = word("(?:đâu có|không|chưa|đừng) hứa");
const LINK = /https?:\/\/\S+|www\.\S+/gi;

export const sweetness = (m: Message): number =>
  m.s ? (MISS.test(m.s) ? 2 : 0) + (LOVE.test(m.s) ? 3 : 0) + (CUDDLE.test(m.s) ? 1 : 0) : 0;

/** Câu ngọt được ưu tiên trước, rồi đến câu dài hơn một chút. */
const charm = (m: Message) => sweetness(m) * 30 + Math.min(m.s?.length ?? 0, 60);

export const findPromises = (messages: Message[]): Message[] =>
  messages.filter((m) => m.s && m.s.length <= 160 && PROMISE.test(m.s) && !NOT_PROMISE.test(m.s));

const MEDIA: Record<Media, string> = {
  photo: "Ảnh",
  video: "Video",
  audio: "Tin nhắn thoại",
  sticker: "Nhãn dán",
  file: "Tệp",
  share: "Bài chia sẻ",
};

export function describeMessage(m: RawMessage): string {
  if (m.s) return m.s;
  if (m.call !== undefined) return m.call ? `Cuộc gọi ${formatDuration(m.call)}` : "Cuộc gọi nhỡ";
  return m.media ? MEDIA[m.media] : "";
}

function best<T>(list: Iterable<T>, score: (x: T) => number): T | undefined {
  let top: T | undefined;
  let max = -Infinity;
  for (const x of list) {
    const v = score(x);
    if (v > max) {
      max = v;
      top = x;
    }
  }
  return top;
}

// ---------- ngày này năm xưa ----------

export interface PastDay {
  /** Ngày thật sự có tin nhắn. */
  k: string;
  /** Ngày cần tìm. Khác `k` khi hôm đó hai người không nhắn. */
  wanted: string;
  label: string;
}

function nearestDay(index: BookIndex, k: string): string | undefined {
  if (index.byDay.has(k)) return k;
  for (const n of [-1, 1, -2, 2, -3, 3]) {
    const near = dayKey(addDays(fromKey(k), n));
    if (index.byDay.has(near)) return near;
  }
  return undefined;
}

export function pastDays(index: BookIndex, base: Date): PastDay[] {
  const found: PastDay[] = [];
  const look = (date: Date, label: string) => {
    const wanted = dayKey(date);
    const k = nearestDay(index, wanted);
    if (k) found.push({ k, wanted, label });
  };
  const firstYear = Number(index.years[0] ?? base.getFullYear());
  for (let y = base.getFullYear() - 1; y >= firstYear; y--) {
    look(new Date(y, base.getMonth(), base.getDate()), String(y));
  }
  if (found.length) return found;
  // Quen nhau chưa tròn năm thì nhìn lại theo tháng.
  for (let n = 1; n <= 11 && found.length < 4; n++) {
    look(new Date(base.getFullYear(), base.getMonth() - n, base.getDate()), `${n} tháng trước`);
  }
  return found;
}

/** Vài tin quanh câu đáng nhớ nhất của một ngày. */
export function highlight(day: Message[], size = 4): Message[] {
  const top = best(day, charm);
  const at = top ? day.indexOf(top) - 2 : 0;
  const start = Math.max(0, Math.min(day.length - size, at));
  return day.slice(start, start + size);
}

// ---------- các mốc ----------

export interface Milestone {
  title: string;
  k: string;
  detail?: string;
  message?: Message;
}

const minuteOfDay = (m: Message) => {
  const d = new Date(m.t);
  return d.getHours() * 60 + d.getMinutes();
};

export function findMilestones(index: BookIndex): Milestone[] {
  const { messages, days, byDay } = index;
  const found: Milestone[] = [];
  const mark = (title: string, message: Message | undefined, detail?: string) => {
    if (message) found.push({ title, message, k: message.k, detail });
  };
  const calls = messages.filter((m) => m.call);
  const longest = best(calls, (m) => m.call ?? 0);
  const latest = best(
    messages.filter((m) => minuteOfDay(m) < 300),
    minuteOfDay,
  );

  mark("Tin nhắn đầu tiên", messages[0]);
  mark("Lần đầu gọi cho nhau", calls[0], formatDuration(calls[0]?.call ?? 0));
  mark(
    "Lần đầu nói nhớ",
    messages.find((m) => m.s && MISS.test(m.s)),
  );
  mark(
    "Lần đầu nói thương",
    messages.find((m) => m.s && LOVE.test(m.s)),
  );
  mark("Đêm thức khuya nhất", latest, latest && formatTime(latest.t));
  for (const n of [1000, 10_000, 100_000]) mark(`Tin nhắn thứ ${formatNumber(n)}`, messages[n - 1]);
  if (calls.length > 1) mark("Cuộc gọi dài nhất", longest, formatDuration(longest?.call ?? 0));

  let streakFrom = 0;
  let top = { length: 0, from: 0 };
  let silence = { length: 0, until: 0 };
  days.forEach((k, i) => {
    const next = days[i + 1];
    const gap = next ? daysBetween(fromKey(k), fromKey(next)) : Infinity;
    if (gap === 1) return;
    if (i + 1 - streakFrom > top.length) top = { length: i + 1 - streakFrom, from: streakFrom };
    streakFrom = i + 1;
    if (next && gap > silence.length) silence = { length: gap, until: i + 1 };
  });
  const firstOf = (i: number) => byDay.get(days[i] ?? "")?.[0];
  if (top.length > 2) mark("Chuỗi ngày dài nhất", firstOf(top.from), `${top.length} ngày`);
  if (silence.length > 2) {
    mark("Quãng im lặng dài nhất", firstOf(silence.until), `${silence.length - 1} ngày`);
  }
  return found;
}

// ---------- recap một năm ----------

export type Style = "night" | "voice" | "daily" | "sweet";

export interface YearStats {
  year: string;
  messages: number;
  days: number;
  /** Phần trăm số ngày mà mỗi người là người nhắn trước. */
  startShare: [number, number];
  starter: Who;
  hours: number[];
  topHour: number;
  months: number[];
  topMonth: number;
  /** Cụm từ riêng của từng người, null nếu chưa đủ chữ. */
  phrases: [string | null, string | null];
  callMinutes: number;
  quote: Message | undefined;
  style: Style;
}

const peak = (list: number[]) => list.indexOf(Math.max(...list));

export function yearStats(index: BookIndex, year: string, today: Date): YearStats {
  const messages = index.messages.filter((m) => m.k.startsWith(year));
  const days = index.days.filter((k) => k.startsWith(year));
  const hours = Array<number>(24).fill(0);
  const months = Array<number>(12).fill(0);
  let sweet = 0;
  let callSeconds = 0;
  for (const m of messages) {
    const h = new Date(m.t).getHours();
    const month = Number(m.k.slice(5, 7)) - 1;
    const s = sweetness(m);
    hours[h] = (hours[h] ?? 0) + 1;
    months[month] = (months[month] ?? 0) + s;
    sweet += s;
    callSeconds += m.call ?? 0;
  }
  const started = days.filter((k) => index.byDay.get(k)?.[0]?.f === 0).length;
  const first = Math.round((started / Math.max(1, days.length)) * 100);
  const late = [22, 23, 0, 1, 2, 3].reduce((sum, h) => sum + (hours[h] ?? 0), 0);
  const callMinutes = Math.round(callSeconds / 60);

  const n = Math.max(1, messages.length);
  // Mỗi số được chia cho mức thường gặp, số nào vượt xa nhất thì đặt tên cho năm đó.
  const traits: [Style, number][] = [
    ["night", late / n / 0.25],
    ["voice", callMinutes / Math.max(1, days.length) / 8],
    ["daily", days.length / daysAvailable(index, year, today) / 0.75],
    ["sweet", sweet / n / 0.12],
  ];

  return {
    year,
    messages: messages.length,
    days: days.length,
    startShare: [first, 100 - first],
    starter: first >= 50 ? 0 : 1,
    hours,
    topHour: peak(hours),
    months,
    topMonth: peak(months),
    phrases: signaturePhrases(messages),
    callMinutes,
    quote: best(
      messages.filter((m) => m.s && m.s.length >= 8 && m.s.length <= 90 && !m.s.match(LINK)),
      (m) => charm(m) / (index.repeats.get(m.s ?? "") ?? 1),
    ),
    style: best(traits, ([, v]) => v)?.[0] ?? "daily",
  };
}

/** Số ngày trong năm mà hai người đã quen nhau. */
function daysAvailable(index: BookIndex, year: string, today: Date): number {
  const start = new Date(Number(year), 0, 1);
  const met = fromKey(index.days[0] ?? dayKey(today));
  const end = new Date(Number(year) + 1, 0, 1);
  const tomorrow = addDays(today, 1);
  return Math.max(1, daysBetween(met > start ? met : start, tomorrow < end ? tomorrow : end));
}

/** Cụm hai chữ mà một người hay dùng còn người kia thì ít. */
function signaturePhrases(messages: Message[]): [string | null, string | null] {
  const counts: [Map<string, number>, Map<string, number>] = [
    new Map<string, number>(),
    new Map<string, number>(),
  ];
  for (const m of messages) {
    if (!m.s) continue;
    const words =
      m.s
        .toLowerCase()
        .replace(LINK, " ")
        .match(/\p{L}+/gu) ?? [];
    const mine = counts[m.f];
    for (let i = 1; i < words.length; i++) {
      const pair = `${words[i - 1]} ${words[i]}`;
      if (pair.length <= 16) mine.set(pair, (mine.get(pair) ?? 0) + 1);
    }
  }
  const pick = (who: Who) => {
    const other = counts[who ? 0 : 1];
    const top = best(counts[who], ([p, n]) => n * Math.log((n + 1) / ((other.get(p) ?? 0) + 1)));
    return top && top[1] > 1 ? top[0] : null;
  };
  return [pick(0), pick(1)];
}

/** Những năm đủ tin để kể thành recap, mới nhất đứng trước. */
export function recapYears(index: BookIndex): string[] {
  const count = (y: string) =>
    index.days.reduce((n, k) => (k.startsWith(y) ? n + (index.byDay.get(k)?.length ?? 0) : n), 0);
  const enough = index.years.filter((y) => count(y) >= 20);
  return (enough.length ? enough : index.years).slice().reverse();
}

// ---------- trò đoán ----------

export function guessPool(index: BookIndex, names: [string, string]): Message[] {
  return index.messages.filter(
    ({ s }) =>
      s &&
      s.length > 18 &&
      s.length <= 140 &&
      index.repeats.get(s) === 1 &&
      !s.match(LINK) &&
      !names.some((n) => s.includes(n)),
  );
}

// ---------- tìm kiếm ----------

const plainText = new WeakMap<Message, string>();

function withoutAccents(m: Message): string {
  let plain = plainText.get(m);
  if (plain === undefined) {
    plain = removeAccentsLower(m.s ?? "");
    plainText.set(m, plain);
  }
  return plain;
}

/** Gõ không dấu thì tìm cả câu có dấu, gõ có dấu thì tìm đúng dấu đó. */
export function searchMessages(index: BookIndex, query: string): Message[] {
  const exact = query.trim().toLowerCase().normalize("NFC");
  if (!exact) return [];
  const plain = removeAccentsLower(exact);
  const accented = plain !== exact;
  return index.messages
    .filter(
      (m) =>
        m.s && (accented ? m.s.toLowerCase().includes(exact) : withoutAccents(m).includes(plain)),
    )
    .reverse();
}
