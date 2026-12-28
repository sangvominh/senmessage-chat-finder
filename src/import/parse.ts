import type { Media, SourceFormat } from "../model";
import { decodeMetaString } from "../utils/decode";
import { parseEncrypted } from "./parse-messenger";

/** Một tin nhắn vừa đọc từ file, chưa biết ai là chủ máy. */
export interface ParsedMessage {
  t: number;
  sender: string;
  s?: string;
  call?: number;
  media?: Media;
}

export interface ParsedFile {
  thread: string;
  title: string;
  people: string[];
  format: SourceFormat;
  /** File tin nhắn mã hoá đầu cuối của Messenger. */
  encrypted?: boolean;
  /** Cũ trước, mới sau. */
  messages: ParsedMessage[];
}

interface MetaMessage {
  sender_name?: string;
  timestamp_ms?: number;
  content?: string;
  is_unsent?: boolean;
  photos?: unknown[];
  videos?: unknown[];
  audio_files?: unknown[];
  sticker?: unknown;
  gifs?: unknown[];
  files?: unknown[];
  share?: unknown;
  call_duration?: number;
  missed?: boolean;
  type?: string;
}

interface MetaFile {
  title?: string;
  thread_path?: string;
  participants?: { name?: string }[];
  messages?: MetaMessage[];
}

/** Câu Instagram tự thêm khi ai đó thả tim. Đây không phải lời của hai người. */
const REACTION =
  /^(liked a message|reacted .{1,12} to (your|a) message|đã thích (một )?tin nhắn|đã bày tỏ cảm xúc .{1,12} (về|với) .*tin nhắn.*)\.?\s*$/iu;
const ATTACHMENT = /(sent an attachment|đã gửi (một )?(file|tệp|tập tin) đính kèm)\.?\s*$/iu;
const CALL =
  /(started an? (audio|video|voice) (call|chat)|missed an? (audio|video|voice) (call|chat)|(audio|video) (call|chat) ended|đã (bắt đầu|bỏ lỡ) (một )?(cuộc )?(gọi|đoạn chat) (thoại|video|âm thanh))\.?\s*$/iu;

const has = (list: unknown[] | undefined) => Array.isArray(list) && list.length > 0;

function mediaOf(m: MetaMessage): Media | undefined {
  if (has(m.photos) || has(m.gifs)) return "photo";
  if (has(m.videos)) return "video";
  if (has(m.audio_files)) return "audio";
  if (m.sticker) return "sticker";
  if (has(m.files)) return "file";
  if (m.share) return "share";
  return undefined;
}

/** Trả về null với những dòng không phải lời hai người nói. */
function describe(text: string, media?: Media, call?: number): Partial<ParsedMessage> | null {
  if (call !== undefined) return { call };
  if (REACTION.test(text)) return null;
  if (ATTACHMENT.test(text)) return { media: media ?? "share" };
  if (!media && CALL.test(text)) return { call: 0 };
  if (media) return { media };
  return text ? { s: text } : null;
}

/**
 * Tin nhắn trong bản xuất thông thường của Facebook. Khác Instagram ở chỗ có loại "Call" kèm
 * cờ `missed`, và "Unsubscribe" là dòng báo rời nhóm. Nguồn: kenn-io/msgvault, json_parser.go.
 */
function describeFacebook(m: MetaMessage): Partial<ParsedMessage> | null {
  const type = m.type?.toLowerCase();
  if (type === "unsubscribe") return null;
  if (type === "call" || m.call_duration !== undefined) {
    if (m.missed ?? m.call_duration === 0) return { call: 0 };
    // Có nghe máy nhưng file không ghi bao lâu: bỏ qua, vì 0 giây nghĩa là gọi nhỡ.
    return m.call_duration ? { call: m.call_duration } : null;
  }
  const text = decodeMetaString(m.content ?? "").trim();
  const media = mediaOf(m);
  if (REACTION.test(text)) return null;
  if (ATTACHMENT.test(text)) return { media: media ?? "share" };
  if (text) return { s: text };
  return media ? { media } : null;
}

export function parseJson(text: string, facebook = false): ParsedFile | null {
  let data: MetaFile | null;
  try {
    data = JSON.parse(text) as MetaFile | null;
  } catch {
    return null;
  }
  if (!Array.isArray(data?.messages)) return null;
  const encrypted = parseEncrypted(data);
  if (encrypted) return encrypted;

  const messages: ParsedMessage[] = [];
  for (const m of data.messages) {
    const t = Number(m.timestamp_ms) || 0;
    if (!t || m.is_unsent) continue;
    const body = facebook
      ? describeFacebook(m)
      : describe(decodeMetaString(m.content ?? "").trim(), mediaOf(m), m.call_duration);
    if (body) messages.push({ t, sender: decodeMetaString(m.sender_name ?? ""), ...body });
  }
  messages.reverse();
  return {
    thread: data.thread_path ?? "",
    title: decodeMetaString(data.title ?? ""),
    people: (data.participants ?? []).map((p) => decodeMetaString(p.name ?? "")).filter(Boolean),
    format: "json",
    messages,
  };
}

export function parseHtml(text: string): ParsedFile | null {
  const doc = new DOMParser().parseFromString(text, "text/html");
  const messages: ParsedMessage[] = [];
  for (const block of doc.querySelectorAll("._a6-g")) {
    const sender = block.querySelector("._a6-h")?.textContent?.trim() ?? "";
    const t = parseTimestamp(block.querySelector("._a6-o")?.textContent?.trim() ?? "");
    const content = block.querySelector("._a6-p");
    // Lượt thả tim nằm trong danh sách ở cuối tin, không thuộc câu đã nhắn.
    content?.querySelectorAll("ul").forEach((ul) => {
      ul.remove();
    });
    const media: Media | undefined = content?.querySelector("video")
      ? "video"
      : content?.querySelector("audio")
        ? "audio"
        : content?.querySelector("img")
          ? "photo"
          : undefined;
    const body = describe((content?.textContent ?? "").trim().normalize("NFC"), media);
    if (sender && body) messages.push({ t, sender, ...body });
  }
  if (!messages.length) return null;
  messages.reverse();
  const title = (doc.querySelector("h1") ?? doc.querySelector("title"))?.textContent?.trim() ?? "";
  return {
    thread: "",
    title,
    people: [...new Set(messages.map((m) => m.sender))],
    format: "html",
    messages,
  };
}

/** Đọc ngày giờ trong file HTML. Trả về 0 nếu không hiểu. */
export function parseTimestamp(text: string): number {
  const vietnamese =
    /(\d{1,2})\s+(?:thg|tháng)\s+(\d{1,2}),?\s+(\d{4}),?\s+(\d{1,2}):(\d{1,2})(?::\d{2})?\s*(\S*)/i.exec(
      text,
    );
  const vietnameseMonthFirst =
    /(?:thg|tháng)\s+(\d{1,2})\s+(\d{1,2}),?\s+(\d{4}),?\s+(\d{1,2}):(\d{1,2})(?::\d{2})?\s*(\S*)/i.exec(
      text,
    );
  const slashes = /(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{1,2})(?::\d{2})?\s*(\S*)/.exec(
    text,
  );
  const match = vietnamese ?? slashes ?? vietnameseMonthFirst;
  if (match) {
    const [, a, b, year, h, minute, half = ""] = match;
    const [day, month] = match === vietnameseMonthFirst ? [b, a] : [a, b];
    let hour = Number(h);
    if (/^(ch|pm|chiều|tối)/i.test(half) && hour < 12) hour += 12;
    if (/^(sa|am|sáng)/i.test(half) && hour === 12) hour = 0;
    return new Date(Number(year), Number(month) - 1, Number(day), hour, Number(minute)).getTime();
  }
  const native = Date.parse(text);
  return Number.isNaN(native) ? 0 : native;
}
