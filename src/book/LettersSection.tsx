import { useState } from "react";
import { usePersisted } from "../storage/persisted";
import { addDays, dayKey, daysBetween, fromKey } from "../utils/dates";
import { useBook } from "./context";

interface Letter {
  text: string;
  opensOn: string;
}

export default function LettersSection() {
  const { bookId, today } = useBook();
  const [letters, setLetters] = usePersisted<Letter[]>(`${bookId}-thu`, []);
  const [draft, setDraft] = usePersisted(`${bookId}-thu-nhap`, "");
  const [date, setDate] = useState("");
  const [writing, setWriting] = useState(false);

  return (
    <section>
      <h2>Thư gửi tương lai</h2>
      {!letters.length && (
        <p className="meta">Viết cho hai bạn của sau này. Chưa đến ngày thì không mở được.</p>
      )}
      <div className="envelopes">
        {letters.map((letter, i) => {
          const left = daysBetween(today, fromKey(letter.opensOn));
          const remove = (
            <button
              className="link"
              onClick={() => {
                setLetters(letters.filter((x) => x !== letter));
              }}
            >
              Xoá
            </button>
          );
          return left > 0 ? (
            <div key={i}>
              <Envelope />
              <h3>{left} ngày nữa</h3>
              {remove}
            </div>
          ) : (
            <div key={i} className="opened">
              <p>{letter.text}</p>
              {remove}
            </div>
          );
        })}
      </div>
      <details
        open={writing}
        onToggle={(e) => {
          setWriting(e.currentTarget.open);
        }}
      >
        <summary>Viết thư</summary>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            setLetters([{ text: draft, opensOn: date }, ...letters]);
            setDraft("");
            setDate("");
            setWriting(false);
          }}
        >
          <label>
            Lời nhắn
            <textarea
              value={draft}
              required
              maxLength={3000}
              onChange={(e) => {
                setDraft(e.target.value);
              }}
            />
          </label>
          <label>
            Ngày mở
            <input
              type="date"
              value={date}
              required
              min={dayKey(addDays(today, 1))}
              onChange={(e) => {
                setDate(e.target.value);
              }}
            />
          </label>
          <button className="main">Niêm phong</button>
        </form>
      </details>
    </section>
  );
}

function Envelope() {
  return (
    <svg viewBox="0 0 170 116" aria-hidden="true">
      <rect width="170" height="116" rx="10" fill="#ff9dae" />
      <path d="M0 12 85 72 170 12V10Q170 0 160 0H10Q0 0 0 10z" fill="#ffc2cc" />
      <circle cx="85" cy="68" r="17" fill="#b3273f" />
      <path d="M85 77q-14-10-7-15 5-2 7 3 2-5 7-3 7 5-7 15z" fill="#ffc2cc" />
    </svg>
  );
}
