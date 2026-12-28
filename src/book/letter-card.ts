import type { Message } from "../model";
import { shareCanvas } from "../ui/share-file";
import { formatDay } from "../utils/dates";
import { describeMessage } from "./analysis";
import { DARK } from "./colors";
import type { Moment } from "./moments";

const WIDTH = 1080;
const HEIGHT = 1920;
const TOP = 520;
const BOTTOM = 1730;
const DISPLAY = '"Dela Gothic One", sans-serif';
const TEXT = '"Be Vietnam Pro", sans-serif';

interface Placed {
  message: Message;
  lines: string[];
  width: number;
  height: number;
  name: boolean;
}

/** Ngắt dòng theo từ, từ quá dài thì ngắt giữa chừng. */
export function wrap(text: string, width: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const joined = line ? `${line} ${word}` : word;
    if (measure(joined) <= width) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const c of word) {
      if (line && measure(line + c) > width) {
        lines.push(line);
        line = "";
      }
      line += c;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function layout(ctx: CanvasRenderingContext2D, messages: Message[], size: number): Placed[] {
  ctx.font = `400 ${size}px ${TEXT}`;
  return messages.map((message, i) => {
    const lines = wrap(describeMessage(message), 720, (s) => ctx.measureText(s).width);
    const name = messages[i - 1]?.f !== message.f;
    return {
      message,
      lines,
      name,
      width: Math.max(...lines.map((l) => ctx.measureText(l).width), 0) + size * 1.6,
      height: lines.length * size * 1.4 + size * 1.1,
    };
  });
}

/** Ảnh dọc có ngày và đoạn chat, để gửi cho người ấy. */
export function drawLetter(
  letter: Moment,
  names: [string, string],
  title: string,
  demo: boolean,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Trình duyệt không vẽ được ảnh");

  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#2b0f1d");
  sky.addColorStop(0.55, "#6d2743");
  sky.addColorStop(1, "#d9626a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe28a";
  ctx.font = `600 46px ${TEXT}`;
  ctx.fillText(title, WIDTH / 2, 260);
  ctx.fillStyle = "#fff1ec";
  ctx.font = `124px ${DISPLAY}`;
  ctx.fillText(formatDay(letter.k), WIDTH / 2, 410);

  // Đoạn dài thì thu chữ lại. Vẫn không vừa thì bỏ bớt những tin cuối.
  let size = 46;
  let shown = letter.messages;
  let placed = layout(ctx, shown, size);
  const total = () =>
    placed.reduce((sum, p) => sum + p.height + (p.name ? size * 1.5 : size * 0.4), 0);
  while (total() > BOTTOM - TOP && size > 30) placed = layout(ctx, shown, (size -= 2));
  while (total() > BOTTOM - TOP && shown.length > 1) {
    shown = shown.slice(0, -1);
    placed = layout(ctx, shown, size);
  }

  let y = TOP + (BOTTOM - TOP - total()) / 2;
  for (const p of placed) {
    const mine = p.message.f === 1;
    const x = mine ? WIDTH - 90 - p.width : 90;
    if (p.name) {
      ctx.textAlign = mine ? "right" : "left";
      ctx.fillStyle = "#fff1ec";
      ctx.font = `600 ${size * 0.72}px ${TEXT}`;
      ctx.fillText(names[p.message.f], mine ? WIDTH - 104 : 104, y + size * 1.1);
      y += size * 1.5;
    } else y += size * 0.4;
    ctx.fillStyle = mine ? "#ff9dae" : "#fff1ec";
    ctx.beginPath();
    ctx.roundRect(x, y, p.width, p.height, size * 0.9);
    ctx.fill();
    ctx.textAlign = "left";
    ctx.fillStyle = DARK;
    ctx.font = `400 ${size}px ${TEXT}`;
    p.lines.forEach((line, i) => {
      ctx.fillText(line, x + size * 0.8, y + size * (1.5 + i * 1.4));
    });
    y += p.height;
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#fff1ec";
  ctx.font = `44px ${DISPLAY}`;
  ctx.fillText(demo ? "SenMessage, tin nhắn mẫu" : "SenMessage", WIDTH / 2, 1840);
  return canvas;
}

export async function shareLetter(...parts: Parameters<typeof drawLetter>): Promise<void> {
  await document.fonts.ready;
  await shareCanvas(drawLetter(...parts), `la-thu-${parts[0].k}.png`);
}
