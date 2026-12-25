import { useState } from "react";
import { formatDay } from "../utils/dates";
import Icon from "../ui/Icon";
import { highlight, type PastDay } from "./analysis";
import Bubble from "./Bubble";
import { useBook } from "./context";

interface TodaySectionProps {
  date: Date;
  past: PastDay[];
  onStep: (days: number) => void;
}

export default function TodaySection({ date, past, onStep }: TodaySectionProps) {
  const { index, openDay } = useBook();
  const [picked, setPicked] = useState(0);
  const day = past[Math.min(picked, past.length - 1)];
  const lines = day ? highlight(index.byDay.get(day.k) ?? []) : [];
  const step = (n: number) => {
    setPicked(0);
    onStep(n);
  };

  return (
    <section className="today">
      <div className="day-row">
        <button
          className="round"
          aria-label="Hôm trước"
          onClick={() => {
            step(-1);
          }}
        >
          <Icon name="back" />
        </button>
        <h2>
          {date.getDate()} tháng {date.getMonth() + 1}
        </h2>
        <button
          className="round"
          aria-label="Hôm sau"
          onClick={() => {
            step(1);
          }}
        >
          <Icon name="next" />
        </button>
      </div>
      {day ? (
        <>
          <div className="row">
            {past.map((p) => (
              <button
                key={p.wanted}
                className={p === day ? "main" : ""}
                aria-pressed={p === day}
                onClick={() => {
                  setPicked(past.indexOf(p));
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          {day.k !== day.wanted && <p className="meta">Gần nhất: {formatDay(day.k)}</p>}
          <div className="chat">
            {lines.map((m, i) => (
              <Bubble key={m.id} message={m} showName={lines[i - 1]?.f !== m.f} />
            ))}
          </div>
          <button
            onClick={() => {
              openDay(day.k);
            }}
          >
            Đọc tiếp
          </button>
        </>
      ) : (
        <p>Chưa có tin nhắn quanh ngày này.</p>
      )}
      <nav className="tiles" aria-label="Thêm">
        <a href="#loi-hua" style={{ background: "#fff1ec", color: "#2b0f1d" }}>
          <Icon name="check" />
          Lời hứa
        </a>
        <a href="#thu" style={{ background: "#2f3cff", color: "#fff" }}>
          <Icon name="letter" />
          Thư
        </a>
        <a href="#tim-lai" style={{ background: "#ffdf3d", color: "#2b0f1d" }}>
          <Icon name="search" />
          Tìm
        </a>
      </nav>
    </section>
  );
}
