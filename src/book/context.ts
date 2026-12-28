import { createContext, useContext } from "react";
import type { Message } from "../model";
import type { BookIndex } from "./analysis";

export interface JarNote {
  id: string;
  note: string;
}

export interface BookContextValue {
  bookId: string;
  names: [string, string];
  index: BookIndex;
  /** Đang xem tin nhắn mẫu, chưa phải tin của người dùng. */
  demo: boolean;
  today: Date;
  jar: JarNote[];
  setJar: (jar: JarNote[]) => void;
  toggleJar: (message: Message) => void;
  openDay: (k: string, messageId?: string) => void;
}

export const BookContext = createContext<BookContextValue | null>(null);

export function useBook(): BookContextValue {
  const value = useContext(BookContext);
  if (!value) throw new Error("useBook chỉ dùng được bên trong BookView");
  return value;
}
