import { useMemo, useState } from "react";
import { usePersisted } from "../storage/persisted";
import { formatNumber } from "../utils/text";
import { findPromises } from "./analysis";
import { useBook } from "./context";
import Hit from "./Hit";

const PAGE = 20;

export default function PromisesSection() {
  const { bookId, index, names } = useBook();
  const [done, setDone] = usePersisted<string[]>(`${bookId}-da-giu`, []);
  const [limit, setLimit] = useState(PAGE);
  // Lời hứa mới nhất còn dễ thực hiện nhất nên đứng trước.
  const promises = useMemo(() => findPromises(index.messages).reverse(), [index]);
  const kept = new Set(done);
  const sorted = [
    ...promises.filter((m) => !kept.has(m.id)),
    ...promises.filter((m) => kept.has(m.id)),
  ];
  const owed = promises.filter((m) => !kept.has(m.id)).length;

  return (
    <section>
      <h2>
        {owed
          ? `Còn nợ ${formatNumber(owed)} lời hứa`
          : promises.length
            ? "Đã trả hết nợ!"
            : "Chưa ai hứa gì cả"}
      </h2>
      {sorted.slice(0, limit).map((m) => (
        <div className={kept.has(m.id) ? "item promise done" : "item promise"} key={m.id}>
          <input
            type="checkbox"
            checked={kept.has(m.id)}
            aria-label={`Đã làm: ${m.s ?? ""}`}
            onChange={(e) => {
              setDone(e.target.checked ? [...done, m.id] : done.filter((id) => id !== m.id));
            }}
          />
          <Hit message={m} aside={names[m.f]}>
            <q>{m.s}</q>
          </Hit>
        </div>
      ))}
      {sorted.length > limit && (
        <button
          className="center"
          onClick={() => {
            setLimit(limit + PAGE);
          }}
        >
          Xem thêm
        </button>
      )}
    </section>
  );
}
