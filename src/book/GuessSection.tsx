import { useMemo, useState } from "react";
import type { Message, Who } from "../model";
import { usePersisted } from "../storage/persisted";
import { guessPool } from "./analysis";
import { useBook } from "./context";

function pickOther(pool: Message[], last?: Message): Message | undefined {
  const rest = pool.length > 1 ? pool.filter((m) => m !== last) : pool;
  return rest[Math.floor(Math.random() * rest.length)];
}

export default function GuessSection() {
  const { bookId, index, names, openDay } = useBook();
  const pool = useMemo(() => guessPool(index, names), [index, names]);
  const [score, setScore] = usePersisted(`${bookId}-diem`, { right: 0, total: 0 });
  const [message, setMessage] = useState(() => pickOther(pool));
  const [who, setWho] = useState<Who | null>(null);
  const [year, setYear] = useState<string | null>(null);

  if (!message) {
    return (
      <section>
        <div className="game">
          <p>Cần thêm vài câu dài hơn để chơi.</p>
        </div>
      </section>
    );
  }

  const answerYear = message.k.slice(0, 4);
  // Lấy tối đa bốn năm quanh đáp án để các nút không tràn màn hình.
  const at = index.years.indexOf(answerYear);
  const from = Math.max(0, Math.min(index.years.length - 4, at - 1));
  const years = index.years.slice(from, from + 4);
  const finished = who !== null && (years.length < 2 || year !== null);
  const mark = (right: boolean) => {
    setScore({ right: score.right + (right ? 1 : 0), total: score.total + 1 });
  };
  const look = (value: unknown, picked: unknown, right: unknown) =>
    picked === null ? "" : value === right ? "right" : value === picked ? "wrong" : "";

  return (
    <section>
      <div className="game" aria-live="polite">
        <p className="quote">“{message.s}”</p>
        <p>Ai nói?</p>
        <div className="row">
          {([0, 1] as const).map((w) => (
            <button
              key={w}
              disabled={who !== null}
              className={look(w, who, message.f)}
              onClick={() => {
                setWho(w);
                mark(w === message.f);
              }}
            >
              {names[w]}
            </button>
          ))}
        </div>
        {who !== null && years.length > 1 && (
          <>
            <p>Năm nào?</p>
            <div className="row">
              {years.map((y) => (
                <button
                  key={y}
                  disabled={year !== null}
                  className={look(y, year, answerYear)}
                  onClick={() => {
                    setYear(y);
                    mark(y === answerYear);
                  }}
                >
                  {y}
                </button>
              ))}
            </div>
          </>
        )}
        {finished && (
          <div className="row">
            <button
              className="main"
              onClick={() => {
                setMessage(pickOther(pool, message));
                setWho(null);
                setYear(null);
              }}
            >
              Câu khác
            </button>
            <button
              onClick={() => {
                openDay(message.k, message.id);
              }}
            >
              Xem lại
            </button>
          </div>
        )}
      </div>
      {score.total > 0 && (
        <p className="meta">
          Đúng {score.right}/{score.total}
        </p>
      )}
    </section>
  );
}
