import { useEffect, useRef } from "react";
import { formatDay, formatTime } from "../utils/dates";
import Dialog from "../ui/Dialog";
import Icon from "../ui/Icon";
import { describeMessage } from "./analysis";
import { useBook } from "./context";

export interface OpenDay {
  k: string;
  messageId?: string;
}

interface DayDialogProps {
  day: OpenDay;
  onClose: () => void;
}

export default function DayDialog({ day, onClose }: DayDialogProps) {
  const { index, names, jar, toggleJar, openDay } = useBook();
  const marked = useRef<HTMLButtonElement>(null);
  const top = useRef<HTMLElement>(null);
  const messages = index.byDay.get(day.k) ?? [];
  const at = index.days.indexOf(day.k);
  const before = index.days[at - 1];
  const after = index.days[at + 1];

  useEffect(() => {
    (marked.current ?? top.current)?.scrollIntoView({ block: "center" });
  }, [day]);

  return (
    <Dialog label={`Ngày ${formatDay(day.k)}`} className="day" onClose={onClose}>
      <header ref={top}>
        <h3>{formatDay(day.k)}</h3>
        <form method="dialog">
          <button className="round" aria-label="Đóng">
            <Icon name="close" />
          </button>
        </form>
      </header>
      <div className="day-body">
        <p className="meta">Chạm một tin để bỏ vào hũ</p>
        <div className="chat">
          {messages.map((m, i) => {
            const kept = jar.some((j) => j.id === m.id);
            const first = messages[i - 1]?.f !== m.f;
            const isMarked = m.id === day.messageId;
            return (
              <button
                key={m.id}
                ref={isMarked ? marked : undefined}
                className={`bubble p${m.f}${isMarked ? " marked" : ""}`}
                aria-pressed={kept}
                onClick={() => {
                  toggleJar(m);
                }}
              >
                {describeMessage(m)}
                {(first || kept) && (
                  <small>
                    {[first && `${names[m.f]} ${formatTime(m.t)}`, kept && "trong hũ"]
                      .filter(Boolean)
                      .join(", ")}
                  </small>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <footer>
        <button
          className="round"
          aria-label="Ngày trước đó"
          disabled={!before}
          onClick={() => {
            if (before) openDay(before);
          }}
        >
          <Icon name="back" />
        </button>
        <button
          className="round"
          aria-label="Ngày kế tiếp"
          disabled={!after}
          onClick={() => {
            if (after) openDay(after);
          }}
        >
          <Icon name="next" />
        </button>
      </footer>
    </Dialog>
  );
}
