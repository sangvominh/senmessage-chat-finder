import type { Message } from "../model";
import { describeMessage } from "./analysis";
import { useBook } from "./context";

/** Bong bóng chat. Tên chỉ hiện ở tin đầu mỗi lượt nói. */
export default function Bubble({ message, showName }: { message: Message; showName: boolean }) {
  const { names } = useBook();
  return (
    <p className={`bubble p${message.f}`}>
      {describeMessage(message)}
      {showName && <small>{names[message.f]}</small>}
    </p>
  );
}
