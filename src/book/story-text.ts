import { formatNumber } from "../utils/text";
import type { Style, YearStats } from "./analysis";

export const STYLES: Record<Style, { name: string; path: string }> = {
  night: { name: "Hội không ngủ", path: "M62 20a32 32 0 1 0 20 46A28 28 0 0 1 62 20z" },
  voice: {
    name: "Nghiện giọng nhau",
    path: "M26 20l14-4 8 20-9 6q5 14 18 20l7-9 20 9-4 14q-2 6-9 5Q30 74 21 30q-1-7 5-10z",
  },
  daily: {
    name: "Dính như sam",
    path: "M36 34h12v10H36a8 8 0 0 0 0 16h12v10H36a18 18 0 0 1 0-36zM52 34h12a18 18 0 0 1 0 36H52V60h12a8 8 0 0 0 0-16H52zM36 47h28v10H36z",
  },
  sweet: { name: "Ngọt hơn chè", path: "M50 84Q8 56 18 32q14-22 32 0 18-22 32 0 10 24-32 52z" },
};

export const callText = (minutes: number): [string, string] =>
  minutes < 60 ? [String(minutes), "phút"] : [formatNumber(Math.floor(minutes / 60)), "giờ"];

/** Bốn ô ở trang cuối và trên ảnh chia sẻ. */
export const summaryTiles = (stats: YearStats): [string, string][] => [
  ["tin nhắn", formatNumber(stats.messages)],
  ["giờ vàng", `${stats.topHour}h`],
  stats.callMinutes
    ? ["gọi nhau", callText(stats.callMinutes).join(" ")]
    : ["có nhau", `${stats.days} ngày`],
  ["hệ", STYLES[stats.style].name],
];
