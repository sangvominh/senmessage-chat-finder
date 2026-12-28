import { ImportError } from "../import/errors";
import type { Book, RawMessage } from "../model";
import { dayKey } from "../utils/dates";
import { shareFile } from "../ui/share-file";
import { loadBook, saveBook } from "./book-store";
import { readSetting, writeSetting } from "./persisted";

/** Bản dự phòng: tin nhắn, cùng album, hũ, thư, mốc và mọi thứ người dùng tự thêm. */
export interface Backup {
  app: "SenMessage";
  version: 1;
  book: Book;
  /** Tên mục (không kèm mã cuốn) và nội dung. */
  extras: Record<string, unknown>;
}

const PREFIX = "sen-";

export function makeBackup(book: Book): Backup {
  const mine = `${PREFIX}${book.id}-`;
  const extras: Record<string, unknown> = {};
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(mine)) {
      extras[key.slice(mine.length)] = readSetting<unknown>(key.slice(PREFIX.length), null);
    }
  }
  return { app: "SenMessage", version: 1, book, extras };
}

export async function shareBackup(): Promise<void> {
  const book = await loadBook();
  if (!book) return;
  const name = `senmessage-${dayKey(new Date())}.json`;
  await shareFile(new File([JSON.stringify(makeBackup(book))], name, { type: "application/json" }));
}

const isMessage = (m: Partial<RawMessage> | null) =>
  typeof m?.t === "number" && (m.f === 0 || m.f === 1);

/** Trả về null nếu đây không phải bản dự phòng. Đúng là bản dự phòng mà đọc không được thì báo lỗi. */
export async function readBackup(file: File): Promise<Backup | null> {
  if (!/\.json$/i.test(file.name)) return null;
  // Xem vài chữ đầu trước, vì file tin nhắn của Meta cũng là JSON và có thể rất nặng.
  if (!(await file.slice(0, 40).text()).startsWith('{"app":"SenMessage"')) return null;
  let data: Partial<Backup>;
  try {
    data = JSON.parse(await file.text()) as Partial<Backup>;
  } catch {
    throw new ImportError("backup");
  }
  const book = data.book;
  const sound =
    typeof book?.id === "string" &&
    Array.isArray(book.names) &&
    (book.names as string[]).length === 2 &&
    Array.isArray(book.messages) &&
    book.messages.every(isMessage);
  if (!book || !sound) throw new ImportError("backup");
  return { app: "SenMessage", version: 1, book, extras: data.extras ?? {} };
}

/** Mã để nhận ra hai mục là một: thư theo ngày mở, tin trong hũ theo mã tin. */
const identity = (x: unknown): string => {
  if (typeof x === "object" && x !== null) {
    if ("on" in x) return `on:${String(x.on)}`;
    if ("id" in x) return `id:${String(x.id)}`;
  }
  return JSON.stringify(x);
};

/** Ghép vào những gì đang có trên máy, không xoá mục nào của cùng cuốn. */
export async function restoreBackup({ book, extras }: Backup): Promise<Book> {
  const saved = await saveBook(book);
  for (const [name, value] of Object.entries(extras)) {
    const key = `${book.id}-${name}`;
    const here = readSetting<unknown>(key, null);
    if (Array.isArray(here) && Array.isArray(value)) {
      const known = new Set(here.map(identity));
      const all: unknown[] = [...(here as unknown[])];
      for (const x of value as unknown[]) if (!known.has(identity(x))) all.push(x);
      writeSetting(key, all);
    } else if (here === null) writeSetting(key, value);
  }
  return saved;
}
