import { useState } from "react";
import { formatDay } from "../utils/dates";
import Icon from "../ui/Icon";
import { describeMessage, messageById } from "./analysis";
import { useBook, type JarNote } from "./context";
import Hit from "./Hit";

const PAPER = ["#ffdf3d", "#2f3cff", "#fff1ec", "#ff7a4f"];

export default function JarSection() {
  const { index, names, jar, setJar, toggleJar } = useBook();
  const [drawn, setDrawn] = useState<JarNote | null>(null);
  // Tin không còn trong lần nhập mới thì ẩn đi, không xoá khỏi hũ.
  const notes = jar.flatMap((j) => {
    const message = messageById(index, j.id);
    return message ? [{ ...j, message }] : [];
  });
  const shown = drawn && notes.find((n) => n.id === drawn.id);

  return (
    <section>
      <Jar count={notes.length} />
      <button
        className="main center"
        disabled={!notes.length}
        onClick={() => {
          const rest = notes.length > 1 ? notes.filter((n) => n.id !== drawn?.id) : notes;
          setDrawn(rest[Math.floor(Math.random() * rest.length)] ?? null);
        }}
      >
        Rút một mẩu
      </button>
      <div className="drawn" aria-live="polite">
        {shown && (
          <>
            <p className="quote">“{describeMessage(shown.message)}”</p>
            <p>
              {names[shown.message.f]}, {formatDay(shown.message.k)}
            </p>
            {shown.note && <p>{shown.note}</p>}
          </>
        )}
      </div>
      {notes.length ? (
        <details>
          <summary>Xem cả {notes.length} mẩu</summary>
          {notes.map(({ id, note, message }) => (
            <div className="item" key={id}>
              <div className="line">
                <Hit message={message} aside={formatDay(message.k)}>
                  <q>{describeMessage(message)}</q>
                </Hit>
                <button
                  className="round"
                  aria-label="Lấy ra khỏi hũ"
                  onClick={() => {
                    toggleJar(message);
                  }}
                >
                  <Icon name="close" />
                </button>
              </div>
              <input
                aria-label="Ghi chú"
                placeholder="Ghi chú"
                maxLength={200}
                value={note}
                onChange={(e) => {
                  const text = e.target.value;
                  setJar(jar.map((j) => (j.id === id ? { ...j, note: text } : j)));
                }}
              />
            </div>
          ))}
        </details>
      ) : (
        <p className="meta">Mở một ngày rồi chạm vào tin bạn thích</p>
      )}
    </section>
  );
}

function Jar({ count }: { count: number }) {
  return (
    <svg className="jar" viewBox="0 0 280 330" role="img" aria-label="Hũ đựng các mẩu giấy">
      <rect x="62" y="12" width="156" height="42" rx="10" fill="#f4816f" />
      <path d="M62 38h156v6q0 10-10 10H72q-10 0-10-10z" fill="#c95a55" />
      <path
        d="M78 54h124q0 22 26 40 22 16 22 46v138q0 38-38 38H68q-38 0-38-38V140q0-30 22-46 26-18 26-40z"
        fill="#ffd9dc"
        opacity=".28"
      />
      {Array.from({ length: Math.min(40, count) }, (_, i) => {
        const row = Math.floor(i / 5);
        const x = 56 + (i % 5) * 36 + (row % 2) * 10;
        const y = 286 - row * 25;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width="30"
            height="20"
            rx="3"
            fill={PAPER[i % PAPER.length]}
            transform={`rotate(${((i * 37) % 40) - 20} ${x + 15} ${y + 10})`}
          />
        );
      })}
      <path
        d="M54 134q2-20 18-30M50 160v84"
        stroke="#fff"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
        opacity=".6"
      />
    </svg>
  );
}
