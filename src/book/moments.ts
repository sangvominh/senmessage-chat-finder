import type { Message } from "../model";
import { addDays, dayKey, daysBetween, formatDuration, fromKey } from "../utils/dates";
import { seededRandom } from "../utils/random";
import { findMilestones, sweetness, type BookIndex } from "./analysis";

/** Một đoạn chat trọn vẹn, đủ ngắn để đọc hết trong một lần mở thư. */
export interface Moment {
  /** Mã của tin đầu tiên, không đổi khi nhập thêm tin. */
  id: string;
  k: string;
  messages: Message[];
  score: number;
  /** Tên mốc nếu đoạn này chứa một mốc, ví dụ "Lần đầu nói nhớ". */
  milestone?: string;
}

/** Lá thư đã mở, như được lưu trên máy. */
export interface OpenedLetter {
  /** Ngày mở, dạng YYYY-MM-DD. */
  on: string;
  id: string;
  size: number;
}

const PAUSE = 90 * 60_000;
const LONGEST = 9;
const SHORTEST = 3;
/** Chuyện mới xảy ra chưa thành kỷ niệm. */
const TOO_RECENT = 30;
/** Mỗi ngày bốc trong số những đoạn đáng nhớ nhất chưa mở. Lá đầu tiên thì chọn kỹ hơn. */
const SHORTLIST = 30;
const FIRST_SHORTLIST = 5;
/** Ngày này năm xưa chỉ được ưu tiên khi nằm trong nhóm đáng nhớ. */
const MEMORABLE = 60;

const LINK = /https?:\/\/|www\./i;
/** Những chuyện không nên bất ngờ hiện lại: chia tay, tang lễ, mật khẩu, mã xác nhận. */
const LEAVE_ALONE =
  /(?:^|[^\p{L}])(?:chia tay|hết yêu|hết thương|đám tang|qua đời|tự tử|ung thư|mật khẩu|password|pass wifi|otp|mã xác (?:nhận|minh|thực)|số tài khoản|stk)(?![\p{L}])/iu;

function scoreOf(m: Message, index: BookIndex): number {
  if (m.call) return Math.min(30, 8 + m.call / 240);
  if (!m.s) return m.media ? 2 : 0;
  if (LINK.test(m.s)) return -6;
  const repeated = index.repeats.get(m.s) ?? 1;
  return (sweetness(m) * 12 + Math.min(m.s.length, 70) / 4) / repeated;
}

/** Chọn khúc hay nhất của một cuộc trò chuyện dài. */
function bestWindow(talk: Message[], scores: number[]): [number, number] {
  if (talk.length <= LONGEST) return [0, talk.length];
  let sum = 0;
  let top = -Infinity;
  let from = 0;
  for (let i = 0; i < talk.length; i++) {
    sum += scores[i] ?? 0;
    if (i >= LONGEST) sum -= scores[i - LONGEST] ?? 0;
    if (i >= LONGEST - 1 && sum > top) {
      top = sum;
      from = i - LONGEST + 1;
    }
  }
  return [from, from + LONGEST];
}

/** Mọi đoạn chat có thể thành một lá thư, hay nhất đứng trước. */
export function findMoments(index: BookIndex): Moment[] {
  const milestones = new Map<string, string>();
  for (const m of findMilestones(index)) {
    // Hai mốc này kể về một quãng dài, không phải về đoạn chat lúc đó.
    if (/^(Chuỗi|Quãng)/.test(m.title)) continue;
    if (m.message && !milestones.has(m.message.id)) milestones.set(m.message.id, m.title);
  }
  const found: Moment[] = [];
  const { messages } = index;
  for (let from = 0, i = 1; i <= messages.length; i++) {
    const now = messages[i];
    const last = messages[i - 1];
    if (now && last && now.t - last.t < PAUSE) continue;
    const talk = messages.slice(from, i);
    from = i;
    if (talk.some((m) => m.s && LEAVE_ALONE.test(m.s))) continue;
    const scores = talk.map((m) => scoreOf(m, index) + (milestones.has(m.id) ? 60 : 0));
    const [a, b] = bestWindow(talk, scores);
    const chosen = talk.slice(a, b);
    const first = chosen[0];
    if (!first || chosen.filter((m) => m.s).length < SHORTEST) continue;
    if (new Set(chosen.map((m) => m.f)).size < 2) continue;
    const marked = chosen.find((m) => milestones.has(m.id));
    found.push({
      id: first.id,
      k: first.k,
      messages: chosen,
      score: scores.slice(a, b).reduce((x, y) => x + y, 0) / Math.sqrt(chosen.length),
      milestone: marked && milestones.get(marked.id),
    });
  }
  return found.sort((x, y) => y.score - x.score);
}

/** Đọc lại một lá đã mở. Tin không còn trong lần nhập mới thì trả về undefined. */
export function reopen(index: BookIndex, moments: Moment[], opened: OpenedLetter) {
  const same = moments.find((m) => m.id === opened.id && m.messages.length === opened.size);
  if (same) return same;
  const first = index.byId.get(opened.id);
  if (!first) return undefined;
  const at = index.messages.indexOf(first);
  const messages = index.messages.slice(at, at + opened.size);
  return { id: first.id, k: first.k, messages, score: 0 } satisfies Moment;
}

const seedOf = (k: string) => Number(k.replace(/-/g, ""));

/**
 * Lá thư của một ngày. Cùng ngày và cùng các lá đã mở thì luôn ra cùng một lá.
 * Đúng ngày này năm xưa được ưu tiên nếu hôm đó có chuyện đáng nhớ.
 */
export function letterFor(
  moments: Moment[],
  today: Date,
  opened: OpenedLetter[],
): Moment | undefined {
  const seen = new Set(opened.map((o) => o.id));
  const recent = dayKey(addDays(today, -TOO_RECENT));
  const old = moments.filter((m) => m.k <= recent);
  const all = old.length ? old : moments;
  const fresh = all.filter((m) => !seen.has(m.id));
  if (!fresh.length) {
    // Đã mở hết thì quay lại lá mở lâu nhất.
    return opened
      .slice()
      .sort((a, b) => a.on.localeCompare(b.on))
      .map((o) => all.find((m) => m.id === o.id))
      .find((m) => m !== undefined);
  }
  const k = dayKey(today);
  const bar = all[Math.min(MEMORABLE, Math.floor(all.length / 5))]?.score ?? 0;
  const anniversary = fresh.find((m) => m.k.slice(5) === k.slice(5) && m.score >= bar);
  if (anniversary) return anniversary;
  const random = seededRandom(seedOf(k));
  random();
  const choices = Math.min(opened.length ? SHORTLIST : FIRST_SHORTLIST, fresh.length);
  return fresh[Math.floor(random() * choices)];
}

/** Khoảng cách từ ngày xưa đến hôm nay, nói như người thường nói. */
export function howLongAgo(k: string, today: Date): string {
  const then = fromKey(k);
  let months = (today.getFullYear() - then.getFullYear()) * 12 + today.getMonth() - then.getMonth();
  const exact = today.getDate() === then.getDate();
  if (today.getDate() < then.getDate()) months--;
  const years = Math.floor(months / 12);
  if (years >= 1) {
    return exact && months % 12 === 0 ? `Đúng ngày này ${years} năm trước` : `${years} năm trước`;
  }
  if (months >= 1) return `${months} tháng trước`;
  const days = daysBetween(then, today);
  return days > 0 ? `${days} ngày trước` : "Hôm nay";
}

/** Một câu tiêu biểu để nhận ra lá thư trong album. */
export function gist(moment: Moment): string {
  let top: Message | undefined;
  let max = -1;
  for (const m of moment.messages) {
    const v = m.s ? sweetness(m) * 30 + Math.min(m.s.length, 60) : 0;
    if (v > max) {
      max = v;
      top = m;
    }
  }
  return top?.s ?? (top?.call ? `Cuộc gọi ${formatDuration(top.call)}` : "");
}
