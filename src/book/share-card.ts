import { shareCanvas } from "../ui/share-file";
import type { YearStats } from "./analysis";
import { DARK, STORY_COLORS } from "./colors";
import { summaryTiles } from "./story-text";

const WIDTH = 1080;
const HEIGHT = 1920;
const DISPLAY = '"Dela Gothic One", sans-serif';

/** Vẽ ảnh dọc vừa khung story. Ảnh chỉ có con số, không có tin nhắn nào. */
function drawCard(stats: YearStats, names: [string, string]): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Trình duyệt không vẽ được ảnh");

  const write = (text: string, x: number, y: number, size: number, width: number) => {
    let s = size;
    do ctx.font = `${s}px ${DISPLAY}`;
    while (ctx.measureText(text).width > width && --s > 20);
    ctx.fillText(text, x, y);
  };

  ctx.fillStyle = "#ff4b6e";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#ff7d95";
  ctx.save();
  ctx.translate(WIDTH / 2, HEIGHT / 2);
  ctx.rotate(-0.2);
  ctx.font = `360px ${DISPLAY}`;
  for (let i = -3; i <= 3; i++) ctx.fillText(`${stats.year} ${stats.year}`, -900 + i * 60, i * 380);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffdf3d";
  write(stats.year, WIDTH / 2, 560, 340, 900);
  ctx.fillStyle = "#fff";
  write(`${names[0]} × ${names[1]}`, WIDTH / 2, 730, 110, 920);

  ctx.textAlign = "left";
  summaryTiles(stats).forEach(([label, value], i) => {
    const x = 80 + (i % 2) * 470;
    const y = 860 + Math.floor(i / 2) * 380;
    ctx.fillStyle = STORY_COLORS[i + 1] ?? "#fff";
    ctx.beginPath();
    ctx.roundRect(x, y, 450, 350, 60);
    ctx.fill();
    ctx.fillStyle = DARK;
    ctx.font = '600 42px "Be Vietnam Pro", sans-serif';
    ctx.fillText(label, x + 44, y + 88);
    write(value, x + 44, y + 290, 92, 362);
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  write("SenMessage", WIDTH / 2, 1760, 54, 900);
  return canvas;
}

export async function shareRecap(stats: YearStats, names: [string, string]): Promise<void> {
  await shareCanvas(drawCard(stats, names), `senmessage-${stats.year}.png`);
}
