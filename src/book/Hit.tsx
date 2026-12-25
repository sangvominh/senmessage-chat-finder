import type { ReactNode } from "react";
import type { Message } from "../model";
import { useBook } from "./context";

interface HitProps {
  message: Message;
  aside: string;
  children: ReactNode;
}

/** Một dòng chạm vào thì mở đúng ngày của tin nhắn đó. */
export default function Hit({ message, aside, children }: HitProps) {
  const { openDay } = useBook();
  return (
    <button
      className="hit"
      onClick={() => {
        openDay(message.k, message.id);
      }}
    >
      {children}
      <span>{aside}</span>
    </button>
  );
}
