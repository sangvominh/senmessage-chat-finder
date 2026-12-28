import type { Media } from "../model";
import { decodeMetaString } from "../utils/decode";
import type { ParsedFile, ParsedMessage } from "./parse";

/**
 * File từ "Download secure storage data" của Messenger: mỗi cuộc trò chuyện một file
 * `<Tên>_<số>.json`, ảnh để trong `media/`. Meta không công bố định dạng này, nên các trường
 * dưới đây lấy từ ba bộ đọc mã nguồn mở:
 * - https://github.com/kenn-io/msgvault (internal/fbmessenger/e2ee_parser.go)
 * - https://github.com/Lauri-Nomme/fbarchive (import_fb.py)
 * - https://github.com/pKai3/messenger-analysis (README.md)
 *
 * Không nguồn nào nhắc tới cuộc gọi trong file này, nên ở đây không đoán.
 */
interface EncryptedMessage {
  senderName?: string;
  /** Mili giây. */
  timestamp?: number;
  text?: string;
  isUnsent?: boolean;
  media?: { uri?: string }[];
}

interface EncryptedFile {
  participants: string[];
  threadName?: string;
  messages: EncryptedMessage[];
}

const isEncrypted = (data: object): data is EncryptedFile =>
  "participants" in data &&
  Array.isArray(data.participants) &&
  data.participants.length > 0 &&
  data.participants.every((p) => typeof p === "string");

function mediaOf(uri: string): Media {
  if (/\.(jpe?g|png|webp|gif|bmp)$/i.test(uri)) return "photo";
  if (/\.(mp4|mov|m4v|webm)$/i.test(uri)) return "video";
  if (/\.(mp3|wav|ogg|m4a|aac)$/i.test(uri)) return "audio";
  return "file";
}

/** Trả về null nếu đây không phải file tin nhắn mã hoá của Messenger. */
export function parseEncrypted(data: object): ParsedFile | null {
  if (!isEncrypted(data)) return null;
  const messages: ParsedMessage[] = [];
  for (const m of data.messages) {
    const t = Number(m.timestamp) || 0;
    if (!t || m.isUnsent) continue;
    const sender = decodeMetaString(m.senderName ?? "");
    const s = decodeMetaString(m.text ?? "").trim();
    const uri = m.media?.[0]?.uri;
    if (s) messages.push({ t, sender, s });
    else if (uri) messages.push({ t, sender, media: mediaOf(uri) });
  }
  return {
    thread: "",
    title: decodeMetaString(data.threadName ?? "").replace(/_\d+$/, ""),
    people: data.participants.map(decodeMetaString).filter(Boolean),
    format: "json",
    encrypted: true,
    messages: messages.sort((a, b) => a.t - b.t),
  };
}
