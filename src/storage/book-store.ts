import Dexie, { type Table } from "dexie";
import { mergeMessages } from "../import/read-export";
import type { Book } from "../model";

class SenMessageDB extends Dexie {
  books!: Table<Book, string>;

  constructor() {
    super("SenMessageDB");
    // Phiên bản 1 lưu từng tin nhắn kèm điểm sến, nay không còn dùng.
    this.version(2).stores({ conversations: null, messages: null, batches: null, books: "id" });
  }
}

const db = new SenMessageDB();

export async function loadBook(): Promise<Book | null> {
  return (await db.books.toCollection().first()) ?? null;
}

/** Lưu cuộc trò chuyện. Nhập lại đúng người cũ thì ghép thêm tin mới vào. */
export async function saveBook(book: Book): Promise<Book> {
  return db.transaction("rw", db.books, async () => {
    const old = await db.books.get(book.id);
    const next =
      old?.format === book.format
        ? { ...book, messages: mergeMessages(old.messages, book.messages) }
        : book;
    await db.books.clear();
    await db.books.put(next);
    return next;
  });
}

export async function clearEverything(): Promise<void> {
  await db.books.clear();
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith("sen-") || key.startsWith("senmessage_")) localStorage.removeItem(key);
  }
}
