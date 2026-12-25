import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import type { Who } from "../model";
import { formatDay } from "../utils/dates";
import { seededRandom } from "../utils/random";
import { formatNumber } from "../utils/text";
import Dialog from "../ui/Dialog";
import Icon from "../ui/Icon";
import { yearStats, type Style, type YearStats } from "./analysis";
import { DARK, STORY_COLORS } from "./colors";
import { useBook } from "./context";
import { shareRecap } from "./share-card";
import { callText, STYLES, summaryTiles } from "./story-text";

const SECONDS_PER_SLIDE = 6;

interface Slide {
  id: string;
  background: string;
  color: string;
  body: ReactNode;
  /** Trang có nút bấm: phần chữ nằm trên vùng chạm để qua trang. */
  interactive?: boolean;
  /** Chờ người xem trả lời rồi mới chạy tiếp. */
  waits?: boolean;
}

/** Thứ tự xuất hiện, dùng trong CSS để các phần nối nhau hiện ra. */
const order = (i: number, style: CSSProperties = {}) => ({ ...style, "--i": i }) as CSSProperties;

export default function Story({ year, onClose }: { year: string; onClose: () => void }) {
  const { index, names, today } = useBook();
  const stats = useMemo(() => yearStats(index, year, today), [index, year, today]);
  const [at, setAt] = useState(0);
  const [guess, setGuess] = useState<Who | null>(null);
  const bar = useRef<HTMLElement>(null);
  const held = useRef(false);
  const pressedAt = useRef(0);

  const restart = () => {
    setGuess(null);
    setAt(0);
  };
  const slides = buildSlides(stats, names, guess, setGuess, restart, onClose);
  const slide = slides[at] ?? slides[0]!;
  const last = at === slides.length - 1;
  const waits = slide.waits === true;

  const move = (n: number) => {
    setAt((i) => Math.max(0, Math.min(slides.length - 1, i + n)));
  };

  useEffect(() => {
    if (waits || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let progress = 0;
    let then = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const passed = Math.min(60, now - then);
      then = now;
      if (!held.current) progress += passed / (SECONDS_PER_SLIDE * 1000);
      if (bar.current) bar.current.style.width = `${Math.min(1, progress) * 100}%`;
      if (progress < 1) frame = requestAnimationFrame(tick);
      else if (!last) setAt((i) => i + 1);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [slide.id, waits, last]);

  useEffect(() => {
    const release = () => {
      held.current = false;
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, []);

  // Giữ tay để dừng lại đọc thì khi thả ra không được tính là một lần chạm.
  const tap = (n: number) => (e: MouseEvent) => {
    const fromKeyboard = e.detail === 0;
    if (fromKeyboard || performance.now() - pressedAt.current < 350) move(n);
  };

  return (
    <Dialog label={`Recap ${year}`} className="story-dialog" onClose={onClose}>
      <div
        className="story"
        style={{ color: slide.color }}
        onPointerDown={() => {
          held.current = true;
          pressedAt.current = performance.now();
        }}
        onContextMenu={(e) => {
          e.preventDefault();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move(1);
          if (e.key === "ArrowLeft") move(-1);
        }}
      >
        <div
          key={slide.id}
          className={slide.interactive ? "slide interactive" : "slide"}
          style={{ background: slide.background }}
          aria-live="polite"
        >
          {slide.body}
        </div>
        <button className="tap left" aria-label="Trang trước" onClick={tap(-1)} />
        <button className="tap right" aria-label="Trang sau" onClick={tap(1)} autoFocus />
        <div className="segments">
          {slides.map((s, i) => (
            <span key={s.id}>
              <i
                key={i === at ? "now" : "idle"}
                ref={i === at ? bar : undefined}
                style={{ width: i < at ? "100%" : 0 }}
              />
            </span>
          ))}
        </div>
        <button className="round story-close" aria-label="Đóng recap" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
    </Dialog>
  );
}

function buildSlides(
  stats: YearStats,
  names: [string, string],
  guess: Who | null,
  onGuess: (who: Who) => void,
  onRestart: () => void,
  onClose: () => void,
): Slide[] {
  const { year, phrases, quote } = stats;
  const slides: (Slide | null)[] = [
    {
      id: "cover",
      background: "#ff4b6e",
      color: "#fff",
      body: <Cover year={year} names={names} />,
    },
    { id: "count", background: "#ffdf3d", color: DARK, body: <Count stats={stats} /> },
    guess === null
      ? {
          id: "ask",
          background: "#ff7a4f",
          color: DARK,
          interactive: true,
          waits: true,
          body: (
            <>
              <p className="display up ask-title">Ai hay nhắn trước?</p>
              <div className="ask">
                {names.map((n, i) => (
                  <button
                    key={i}
                    className="pop"
                    style={order(3 + i * 2)}
                    onClick={() => {
                      onGuess(i ? 1 : 0);
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </>
          ),
        }
      : {
          id: "answer",
          background: "#ff7a4f",
          color: DARK,
          body: <Answer stats={stats} names={names} right={guess === stats.starter} />,
        },
    phrases[0] && phrases[1]
      ? {
          id: "phrases",
          background: "#ff8fb0",
          color: DARK,
          body: <Phrases names={names} phrases={[phrases[0], phrases[1]]} />,
        }
      : null,
    { id: "hours", background: "#2f3cff", color: "#fff", body: <Hours stats={stats} /> },
    Math.max(...stats.months) > 0
      ? { id: "months", background: "#ff4b6e", color: "#fff", body: <Months stats={stats} /> }
      : null,
    stats.callMinutes > 0
      ? { id: "calls", background: "#5fe0b7", color: DARK, body: <Calls stats={stats} /> }
      : null,
    { id: "style", background: "#c9a7ff", color: DARK, body: <StyleSlide style={stats.style} /> },
    quote?.s
      ? {
          id: "quote",
          background: DARK,
          color: "#fff",
          body: (
            <>
              <p className={quote.s.length > 45 ? "display big-quote long" : "display big-quote"}>
                {quote.s.split(/\s+/).map((w, i) => (
                  <span
                    key={i}
                    className="up"
                    style={order(i * 1.1, { color: STORY_COLORS[i % STORY_COLORS.length] })}
                  >
                    {w}{" "}
                  </span>
                ))}
              </p>
              <p className="up" style={order(10)}>
                {names[quote.f]}, {formatDay(quote.k)}
              </p>
            </>
          ),
        }
      : null,
    {
      id: "summary",
      background: "#ff4b6e",
      color: "#fff",
      interactive: true,
      body: <Summary stats={stats} names={names} onRestart={onRestart} onClose={onClose} />,
    },
  ];
  return slides.filter((s) => s !== null);
}

function Marquee({
  text,
  rows,
  size,
  color,
}: {
  text: string;
  rows: number;
  size: number;
  color: string;
}) {
  return Array.from({ length: rows }, (_, i) => (
    <div
      key={i}
      className={i % 2 ? "marquee display reverse" : "marquee display"}
      style={{ fontSize: `${size}cqw`, color, animationDuration: `${14 + ((i * 3) % 9)}s` }}
    >
      {`${text}\u00a0 `.repeat(12)}
    </div>
  ));
}

function Cover({ year, names }: { year: string; names: [string, string] }) {
  return (
    <>
      <div className="backdrop tilted" aria-hidden="true">
        <Marquee text={year} rows={7} size={34} color="#ff7d95" />
      </div>
      <div className="middle">
        <p className="display up cover-year">
          {year.slice(0, 2)}
          <br />
          {year.slice(2)}
        </p>
        <p className="display up names-line" style={order(2)}>
          {names[0]} × {names[1]}
        </p>
      </div>
    </>
  );
}

function Count({ stats }: { stats: YearStats }) {
  return (
    <>
      <div className="backdrop" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => {
          const random = seededRandom(i * 97 + 5);
          random();
          const w = 12 + random() * 22;
          return (
            <span
              key={i}
              className="float"
              style={
                {
                  "--y": random() * 90,
                  left: `${random() * 92 - 6}cqw`,
                  width: `${w}cqw`,
                  height: `${w * 0.55}cqw`,
                  background: ["#ff4b6e", "#fff", "#ff7a4f", "#ff8fb0"][i % 4],
                  animationDuration: `${5 + random() * 6}s`,
                  animationDelay: `-${random() * 10}s`,
                } as CSSProperties
              }
            />
          );
        })}
      </div>
      <div className="left">
        <p className={stats.messages > 9999 ? "display up count-up long" : "display up count-up"}>
          <CountUp to={stats.messages} />
        </p>
        <p className="display up" style={order(2, { fontSize: "9cqw" })}>
          tin nhắn
        </p>
      </div>
      <p className="up" style={order(4)}>
        trong {stats.days} ngày
      </p>
    </>
  );
}

function CountUp({ to }: { to: number }) {
  const [value, setValue] = useState(to);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const p = Math.min(1, Math.max(0, now - start) / 1700);
      setValue(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [to]);
  return formatNumber(value);
}

interface AnswerProps {
  stats: YearStats;
  names: [string, string];
  right: boolean;
}

function Answer({ stats, names, right }: AnswerProps) {
  const [a, b] = stats.startShare;
  return (
    <>
      <p className="display up ask-title">{right ? "Đoán trúng!" : "Trật rồi!"}</p>
      {([0, 1] as const).map((who) => {
        const share = stats.startShare[who];
        const size = 34 + share * 0.55;
        const higher = who === 0 ? a > b : b >= a;
        return (
          <div
            key={who}
            className="circle"
            style={{
              left: who ? "66cqw" : "34cqw",
              top: higher ? "43cqh" : "69cqh",
              width: `${size}cqw`,
              height: `${size}cqw`,
              background: who ? "#ffdf3d" : "#fff1ec",
            }}
          >
            <div className="pop" style={order(who * 3)}>
              <p>{names[who]}</p>
              <p className="display" style={{ fontSize: `${7 + share * 0.12}cqw` }}>
                {share}%
              </p>
            </div>
          </div>
        );
      })}
    </>
  );
}

function Phrases({ names, phrases }: { names: [string, string]; phrases: [string, string] }) {
  return (
    <>
      <div className="backdrop half-top" aria-hidden="true">
        <Marquee text={phrases[0]} rows={4} size={19} color="#ff9c7a" />
      </div>
      <div className="backdrop half-bottom" aria-hidden="true">
        <Marquee text={phrases[1]} rows={4} size={19} color="#ffb3c9" />
      </div>
      {([0, 1] as const).map((who) => (
        <div className="phrase" key={who}>
          <div className={`pop phrase-card p${who}`} style={order(who * 5)}>
            <p>{names[who]}</p>
            <p className={phrases[who].length > 9 ? "display long" : "display"}>{phrases[who]}</p>
          </div>
        </div>
      ))}
    </>
  );
}

function Hours({ stats }: { stats: YearStats }) {
  const max = Math.max(1, ...stats.hours);
  return (
    <>
      <p className="display up" style={{ fontSize: "9cqw" }}>
        Giờ của hai đứa
      </p>
      <svg
        className="hours"
        viewBox="-110 -110 220 220"
        role="img"
        aria-label={`${stats.topHour} giờ`}
      >
        {stats.hours.map((v, i) => {
          const length = 14 + 50 * Math.sqrt(v / max);
          return (
            <g key={i} transform={`rotate(${i * 15})`}>
              <rect
                className="up"
                style={order(i * 0.35)}
                x="-5.5"
                y={-44 - length}
                width="11"
                height={length}
                rx="5.5"
                fill={i === stats.topHour ? "#ffdf3d" : "#8f97ff"}
              />
            </g>
          );
        })}
        <text textAnchor="middle" y="13" className="display" fontSize="32" fill="#fff">
          {stats.topHour}h
        </text>
      </svg>
    </>
  );
}

function Months({ stats }: { stats: YearStats }) {
  const max = Math.max(1, ...stats.months);
  return (
    <>
      <p className="up">Tháng ngọt nhất</p>
      <p className="display up" style={order(1, { fontSize: "15cqw" })}>
        Tháng {stats.topMonth + 1}
      </p>
      <div className="hearts">
        {stats.months.map((v, i) => (
          <svg key={i} className="pop" style={order(i)} viewBox="0 0 100 100" aria-hidden="true">
            <path
              d="M50 88Q6 58 16 32q15-24 34 0 19-24 34 0 10 26-34 56z"
              transform={`translate(50 50) scale(${0.3 + (0.7 * v) / max}) translate(-50 -50)`}
              fill={i === stats.topMonth ? "#ffdf3d" : "#ff9fb0"}
            />
            <text x="50" y="58" textAnchor="middle" fontSize="19" className="display" fill={DARK}>
              {i + 1}
            </text>
          </svg>
        ))}
      </div>
    </>
  );
}

function Calls({ stats }: { stats: YearStats }) {
  const [value, unit] = callText(stats.callMinutes);
  const films = Math.round(stats.callMinutes / 120);
  return (
    <>
      <svg
        className="backdrop rings"
        viewBox="0 0 200 300"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <g className="spin">
          {[150, 122, 94, 66].map((r, i) => (
            <circle
              key={r}
              cx="100"
              cy="150"
              r={r}
              fill={i % 2 ? "#5fe0b7" : "#37c79a"}
              stroke={DARK}
              strokeWidth="2"
              strokeDasharray={`${8 + i * 6} ${5 + i * 3}`}
            />
          ))}
        </g>
      </svg>
      <div className="middle">
        <p className="up">Gọi cho nhau</p>
        <p className="display up" style={order(1, { fontSize: "26cqw", lineHeight: 1.05 })}>
          {value}
        </p>
        <p className="display up" style={order(2, { fontSize: "12cqw" })}>
          {unit}
        </p>
      </div>
      {films > 1 && (
        <p className="up centered" style={order(5)}>
          bằng {films} bộ phim
        </p>
      )}
    </>
  );
}

function burst(points: number, outer: number, inner: number): string {
  return Array.from({ length: points * 2 }, (_, i) => {
    const angle = (i * Math.PI) / points;
    const r = i % 2 ? inner : outer;
    return `${(100 + Math.sin(angle) * r).toFixed(1)},${(100 - Math.cos(angle) * r).toFixed(1)}`;
  }).join(" ");
}

function StyleSlide({ style }: { style: Style }) {
  const { name, path } = STYLES[style];
  return (
    <>
      <p className="up centered">Hai đứa thuộc hệ</p>
      <svg className="badge" viewBox="0 0 200 200" aria-hidden="true">
        <g className="spin">
          <polygon points={burst(16, 98, 80)} fill="#ffdf3d" />
        </g>
        <g className="pop badge-icon" style={order(4)}>
          <path transform="translate(40 40) scale(1.2)" fill="#ff4b6e" d={path} />
        </g>
      </svg>
      <p className="display up centered" style={order(6, { fontSize: "14cqw" })}>
        {name}
      </p>
    </>
  );
}

interface SummaryProps {
  stats: YearStats;
  names: [string, string];
  onRestart: () => void;
  onClose: () => void;
}

function Summary({ stats, names, onRestart, onClose }: SummaryProps) {
  const [sharing, setSharing] = useState(false);
  return (
    <>
      <p className="display up summary-title">
        {names[0]} × {names[1]}
        <br />
        <span>{stats.year}</span>
      </p>
      <div className="summary">
        {summaryTiles(stats).map(([label, value], i) => (
          <div
            key={label}
            className="pop"
            style={order(i + 2, { background: STORY_COLORS[i + 1] })}
          >
            <span>{label}</span>
            <b className="display">{value}</b>
          </div>
        ))}
      </div>
      <button
        className="share"
        disabled={sharing}
        onClick={() => {
          setSharing(true);
          void shareRecap(stats, names).finally(() => {
            setSharing(false);
          });
        }}
      >
        <Icon name="share" />
        Chia sẻ
      </button>
      <div className="two">
        <button onClick={onRestart}>Xem lại</button>
        <button onClick={onClose}>Xong</button>
      </div>
    </>
  );
}
