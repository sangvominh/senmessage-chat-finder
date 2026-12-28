import { formatDay } from "../utils/dates";
import { formatNumber } from "../utils/text";
import { useBook } from "./context";
import Envelope from "./Envelope";
import { gist, howLongAgo, reopen, type Moment, type OpenedLetter } from "./moments";

const PAPER = ["#fff1ec", "#ffdf3d", "#ffb3c9", "#c9a7ff", "#5fe0b7"];

interface AlbumSectionProps {
  opened: OpenedLetter[];
  moments: Moment[];
  onRead: (letter: Moment) => void;
}

/** Những lá thư đã mở, mới nhất ở trên. */
export default function AlbumSection({ opened, moments, onRead }: AlbumSectionProps) {
  const { index, today } = useBook();
  const letters = opened.flatMap((o) => {
    const letter = reopen(index, moments, o);
    return letter ? [{ ...o, letter }] : [];
  });
  const seen = new Set(opened.map((o) => o.id));
  const waiting = moments.filter((m) => !seen.has(m.id)).length;

  return (
    <section>
      <h2>Album</h2>
      {letters.length ? (
        <div className="album">
          {letters.map(({ on, letter }, i) => (
            <button
              key={on}
              style={{ background: PAPER[(letters.length - 1 - i) % PAPER.length] }}
              onClick={() => {
                onRead(letter);
              }}
            >
              <small>{letter.milestone ?? howLongAgo(letter.k, today)}</small>
              <b className="display">{gist(letter)}</b>
              <small>{formatDay(letter.k)}</small>
            </button>
          ))}
        </div>
      ) : (
        <a className="album-empty" href="#hom-nay">
          <Envelope look="sealed" />
          Mở lá thư đầu tiên
        </a>
      )}
      {waiting > 0 && <p className="meta">Còn {formatNumber(waiting)} lá đang chờ</p>}
    </section>
  );
}
