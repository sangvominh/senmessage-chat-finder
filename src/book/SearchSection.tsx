import { useDeferredValue, useMemo, useState } from "react";
import { formatDay } from "../utils/dates";
import { formatNumber } from "../utils/text";
import { searchMessages } from "./analysis";
import { useBook } from "./context";
import Hit from "./Hit";

const PAGE = 30;

export default function SearchSection() {
  const { index } = useBook();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const settled = useDeferredValue(query);
  const found = useMemo(() => searchMessages(index, settled), [index, settled]);

  return (
    <section>
      <input
        type="search"
        aria-label="Từ cần tìm"
        placeholder="Tìm một câu còn nhớ"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setLimit(PAGE);
        }}
      />
      <div className="results" aria-live="polite">
        {found.slice(0, limit).map((m) => (
          <Hit key={m.id} message={m} aside={formatDay(m.k)}>
            <q>{m.s}</q>
          </Hit>
        ))}
        {settled.trim() === "" && <p className="meta">Gõ không dấu cũng tìm được</p>}
        {settled.trim() !== "" && !found.length && <p className="meta">Không tìm thấy.</p>}
        {found.length > limit && (
          <button
            className="center"
            onClick={() => {
              setLimit(limit + PAGE);
            }}
          >
            Còn {formatNumber(found.length - limit)} tin
          </button>
        )}
      </div>
    </section>
  );
}
