import { describe, expect, it } from "vitest";
import { messageJson } from "./fixtures";
import { parseHtml, parseJson, parseTimestamp } from "./parse";

describe("parseJson", () => {
  const read = (text?: string, extra?: Record<string, unknown>) =>
    parseJson(messageJson("x", ["Vy", "An"], [{ from: "Vy", t: 5, text, extra }]))?.messages;

  it("sửa chữ Việt bị Meta ghi sai", () => {
    expect(read("Nhớ cậu quá 💌")).toEqual([{ t: 5, sender: "Vy", s: "Nhớ cậu quá 💌" }]);
  });

  it("bỏ câu Instagram tự thêm, giữ ảnh và cuộc gọi", () => {
    expect(read("Liked a message")).toEqual([]);
    expect(read("Reacted ❤️ to your message ")).toEqual([]);
    expect(read("Vy sent an attachment.", { share: { link: "x" } })).toEqual([
      { t: 5, sender: "Vy", media: "share" },
    ]);
    expect(read(undefined, { photos: [{}] })).toEqual([{ t: 5, sender: "Vy", media: "photo" }]);
    expect(read("Vy started a video chat", { call_duration: 90 })).toEqual([
      { t: 5, sender: "Vy", call: 90 },
    ]);
  });

  it("bỏ qua file không phải tin nhắn", () => {
    expect(parseJson("không phải json")).toBeNull();
    expect(parseJson("null")).toBeNull();
    expect(parseJson('{"a":1}')).toBeNull();
  });
});

describe("parseHtml", () => {
  it("lấy người gửi, nội dung và ngày giờ, cũ trước mới sau", () => {
    const block = (who: string, text: string, time: string) =>
      `<div class="pam _3-95 _2ph- _a6-g"><h2 class="_a6-h _a6-i">${who}</h2><div class="_a6-p"><div><div></div><div>${text}</div><ul><li>❤️An</li></ul></div></div><div class="_a6-o">${time}</div></div>`;
    const file = parseHtml(
      `<title>Vy</title>${block("Vy", "Sau", "Jan 06, 2025 9:15 PM")}${block("An", "Trước", "Jan 05, 2025 9:15 PM")}`,
    );
    expect(file?.people).toEqual(["An", "Vy"]);
    expect(file?.messages).toEqual([
      { t: new Date(2025, 0, 5, 21, 15).getTime(), sender: "An", s: "Trước" },
      { t: new Date(2025, 0, 6, 21, 15).getTime(), sender: "Vy", s: "Sau" },
    ]);
  });
});

describe("parseTimestamp", () => {
  const at = (...a: [number, number, number, number, number]) => new Date(...a).getTime();

  it.each([
    ["15 thg 2, 2026, 10:30", at(2026, 1, 15, 10, 30)],
    ["1 thg 1 2026 08:05", at(2026, 0, 1, 8, 5)],
    ["thg 2 15, 2026 9:30 CH", at(2026, 1, 15, 21, 30)],
    ["15/02/2026 10:30", at(2026, 1, 15, 10, 30)],
    ["1/1/2026 8:5", at(2026, 0, 1, 8, 5)],
    ["29/02/2024 10:30", at(2024, 1, 29, 10, 30)],
    ["2026-02-15T10:30:00.000Z", Date.UTC(2026, 1, 15, 10, 30)],
    ["", 0],
    ["not a date", 0],
  ])("%s", (text, expected) => {
    expect(parseTimestamp(text)).toBe(expected);
  });
});
