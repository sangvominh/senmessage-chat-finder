import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { daysBetween, fromKey } from "../utils/dates";
import { seededRandom } from "../utils/random";
import { messageById } from "./analysis";
import { useBook } from "./context";
import type { OpenedLetter } from "./moments";
import Rooftops from "./Rooftops";

interface Star {
  k: string;
  x: number;
  y: number;
  /** Từ 0 đến 1: ngày nhắn càng nhiều thì sao càng sáng. */
  glow: number;
}

/** Mỗi ngày có nhắn tin là một ngôi sao, cũ bên trái. Ngày đã mở thư thì sao hoá vàng. */
interface SkyProps {
  /** Lá thư treo giữa trời. */
  letter: ReactNode;
  opened: OpenedLetter[];
  children: ReactNode;
}

export default function Sky({ letter, opened, children }: SkyProps) {
  const { index, today, openDay } = useBook();
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const stars = useRef<Star[]>([]);

  const golden = useMemo(
    () => new Set(opened.map((o) => messageById(index, o.id)?.k ?? "")),
    [index, opened],
  );

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const paint = () => {
      stars.current = drawSky(el, overlay.current, index.days, golden, today, (k) => {
        return index.byDay.get(k)?.length ?? 0;
      });
    };
    const observer = new ResizeObserver(paint);
    observer.observe(el);
    void document.fonts.ready.then(paint);
    return () => {
      observer.disconnect();
    };
  }, [index, golden, today]);

  return (
    <header className="sky">
      <canvas
        ref={canvas}
        aria-hidden="true"
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - box.left;
          const y = e.clientY - box.top;
          const near = nearest(stars.current, x, y);
          if (near) openDay(near.k);
        }}
      />
      <Rooftops />
      {letter}
      <div className="sky-text" ref={overlay}>
        {children}
      </div>
    </header>
  );
}

function nearest(stars: Star[], x: number, y: number): Star | undefined {
  let found: Star | undefined;
  let reach = 34;
  for (const s of stars) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < reach) {
      reach = d;
      found = s;
    }
  }
  return found;
}

function drawSky(
  canvas: HTMLCanvasElement,
  overlay: HTMLElement | null,
  days: string[],
  golden: Set<string>,
  today: Date,
  countOf: (k: string) => number,
): Star[] {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const ctx = canvas.getContext("2d");
  if (!width || !ctx) return [];
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  // Chừa chỗ cho chữ để sao không đè lên.
  const box = canvas.getBoundingClientRect();
  const text = [...(overlay?.children ?? [])].map((c) => c.getBoundingClientRect());
  const textBottom = Math.max(0, ...text.map((r) => r.bottom - box.top)) + 14;
  const horizon = height * 0.66;
  const busiest = Math.max(1, ...days.map(countOf));

  const first = fromKey(days[0] ?? "");
  const span = Math.max(1, daysBetween(first, today));
  const stars = days.map((k, i): Star => {
    const random = seededRandom(i * 31 + 7);
    random();
    const x = 14 + (width - 28) * Math.min(1, daysBetween(first, fromKey(k)) / span);
    return {
      k,
      x,
      y: textBottom + random() * Math.max(30, horizon - textBottom),
      glow: Math.sqrt(countOf(k) / busiest),
    };
  });

  ctx.fillStyle = "#fff1ec";
  for (const s of stars) {
    if (golden.has(s.k)) continue;
    ctx.globalAlpha = 0.3 + s.glow * 0.7;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 0.5 + s.glow * 1.5, 0, 7);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffe28a";
  for (const s of stars.filter((x) => golden.has(x.k))) {
    ctx.beginPath();
    for (let j = 0; j < 8; j++) {
      const angle = (j * Math.PI) / 4;
      const r = j % 2 ? 2.6 : 9;
      ctx.lineTo(s.x + Math.sin(angle) * r, s.y - Math.cos(angle) * r);
    }
    ctx.fill();
  }
  return stars;
}
