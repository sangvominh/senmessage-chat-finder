import { useMemo, useState } from "react";
import { usePersisted } from "../storage/persisted";
import { formatDay } from "../utils/dates";
import Icon from "../ui/Icon";
import { findMilestones } from "./analysis";
import { useBook } from "./context";

interface OwnMilestone {
  title: string;
  k: string;
}

export default function TimelineSection() {
  const { bookId, index, openDay } = useBook();
  const [own, setOwn] = usePersisted<OwnMilestone[]>(`${bookId}-moc`, []);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const found = useMemo(() => findMilestones(index), [index]);
  const all = [
    ...found.map((m) => ({ ...m, own: null })),
    ...own.map((m) => ({ ...m, own: m, detail: undefined, message: undefined })),
  ].sort((a, b) => a.k.localeCompare(b.k));

  return (
    <section>
      <h2>Dòng thời gian</h2>
      <ol className="timeline">
        {all.map((m, i) => (
          <li key={`${m.k}-${m.title}-${i}`}>
            <button
              className="hit"
              disabled={!index.byDay.has(m.k)}
              onClick={() => {
                openDay(m.k, m.message?.id);
              }}
            >
              <b>
                {m.title}
                {m.detail && <small>{m.detail}</small>}
              </b>
              <span>{formatDay(m.k)}</span>
            </button>
            {m.own && (
              <button
                className="round"
                aria-label={`Xoá mốc ${m.title}`}
                onClick={() => {
                  setOwn(own.filter((x) => x !== m.own));
                }}
              >
                <Icon name="close" />
              </button>
            )}
          </li>
        ))}
      </ol>
      <details>
        <summary>Thêm mốc</summary>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            setOwn([...own, { title: title.trim(), k: date }]);
            setTitle("");
            setDate("");
          }}
        >
          <label>
            Tên
            <input
              value={title}
              maxLength={80}
              required
              onChange={(e) => {
                setTitle(e.target.value);
              }}
            />
          </label>
          <label>
            Ngày
            <input
              type="date"
              value={date}
              required
              onChange={(e) => {
                setDate(e.target.value);
              }}
            />
          </label>
          <button className="main">Lưu</button>
        </form>
      </details>
    </section>
  );
}
