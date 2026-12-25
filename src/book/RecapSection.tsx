import { STORY_COLORS } from "./colors";

interface RecapSectionProps {
  years: string[];
  onPlay: (year: string) => void;
}

export default function RecapSection({ years, onPlay }: RecapSectionProps) {
  return (
    <section>
      <h2>Recap</h2>
      <div className="covers">
        {years.map((y, i) => (
          <button
            key={y}
            aria-label={`Xem recap ${y}`}
            style={{ background: STORY_COLORS[i % STORY_COLORS.length] }}
            onClick={() => {
              onPlay(y);
            }}
          >
            <b>
              {y.slice(0, 2)}
              <br />
              {y.slice(2)}
            </b>
            <i />
          </button>
        ))}
      </div>
    </section>
  );
}
