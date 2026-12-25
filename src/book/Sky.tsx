import { useEffect, useRef, type ReactNode } from "react";
import { daysBetween, formatDay, fromKey } from "../utils/dates";
import { seededRandom } from "../utils/random";
import type { PastDay } from "./analysis";
import { useBook } from "./context";
import Rooftops from "./Rooftops";

interface Star {
  k: string;
  x: number;
  y: number;
  /** Từ 0 đến 1: ngày nhắn càng nhiều thì sao càng sáng. */
  glow: number;
}

/** Phần trên cùng có nút ở góc phải. */
const CORNER_BUTTON = 76;

/** Bầu trời: mỗi ngày có nhắn tin là một ngôi sao, xếp từ trái sang phải theo thời gian. */
export default function Sky({ past, children }: { past: PastDay[]; children: ReactNode }) {
  const { index, today, openDay } = useBook();
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const stars = useRef<Star[]>([]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const paint = () => {
      stars.current = drawSky(el, overlay.current, index.days, past, today, (k) => {
        return index.byDay.get(k)?.length ?? 0;
      });
    };
    const observer = new ResizeObserver(paint);
    observer.observe(el);
    void document.fonts.ready.then(paint);
    return () => {
      observer.disconnect();
    };
  }, [index, past, today]);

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
  past: PastDay[],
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
  const textRight = Math.max(0, ...text.map((r) => r.right - box.left)) + 12;
  const horizon = height * 0.66;
  const busiest = Math.max(1, ...days.map(countOf));

  const first = fromKey(days[0] ?? "");
  const span = Math.max(1, daysBetween(first, today));
  const stars = days.map((k, i): Star => {
    const random = seededRandom(i * 31 + 7);
    random();
    const x = 14 + (width - 28) * Math.min(1, daysBetween(first, fromKey(k)) / span);
    const top = x > textRight ? CORNER_BUTTON : textBottom;
    return {
      k,
      x,
      y: top + random() * Math.max(30, horizon - top),
      glow: Math.sqrt(countOf(k) / busiest),
    };
  });

  const labelled = past.flatMap((p, i) => {
    const star = stars[days.indexOf(p.k)];
    if (!star) return [];
    star.y = Math.max(textBottom + 14, height * 0.36) + i * Math.max(24, height * 0.05);
    return [star];
  });
  const covered = (s: Star) =>
    labelled.some((l) => Math.abs(s.y - l.y) < 13 && Math.abs(s.x - l.x) < 118);

  ctx.fillStyle = "#fff1ec";
  for (const s of stars) {
    if (covered(s)) continue;
    ctx.globalAlpha = 0.3 + s.glow * 0.7;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 0.5 + s.glow * 1.5, 0, 7);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffe28a";
  ctx.font = '600 14px "Be Vietnam Pro", sans-serif';
  ctx.textBaseline = "middle";
  for (const s of labelled) {
    ctx.beginPath();
    for (let j = 0; j < 8; j++) {
      const angle = (j * Math.PI) / 4;
      const r = j % 2 ? 3.5 : 12;
      ctx.lineTo(s.x + Math.sin(angle) * r, s.y - Math.cos(angle) * r);
    }
    ctx.fill();
    const label = formatDay(s.k);
    const w = ctx.measureText(label).width;
    ctx.fillText(label, s.x + 18 + w > width - 8 ? s.x - 18 - w : s.x + 18, s.y);
  }
  return stars;
}
