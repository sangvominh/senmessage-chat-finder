import { describe, expect, it } from "vitest";
import { demoBook } from "../demo/demo-book";
import type { RawMessage, Who } from "../model";
import { addDays, dayKey } from "../utils/dates";
import { indexBook } from "./analysis";
import { findMoments, howLongAgo, letterFor, reopen, type OpenedLetter } from "./moments";

const at = (y: number, m: number, d: number, h = 20, min = 0) =>
  new Date(y, m - 1, d, h, min).getTime();

/** Mỗi câu cách nhau một phút, hai người thay nhau nói. */
const talk = (start: number, ...lines: string[]): RawMessage[] =>
  lines.map((s, i) => ({ t: start + i * 60_000, f: (i % 2) as Who, s }));

describe("findMoments", () => {
  it("tách theo khoảng nghỉ và cắt ngắn cuộc trò chuyện dài", () => {
    const long = Array.from({ length: 30 }, (_, i) => `câu thứ ${i} trong ngày`);
    const index = indexBook([
      ...talk(at(2024, 1, 1), "một hai ba", "bốn năm sáu", "bảy tám chín"),
      ...talk(at(2024, 1, 2), ...long),
    ]);
    const sizes = findMoments(index).map((m) => m.messages.length);
    expect(sizes.sort((a, b) => a - b)).toEqual([3, 9]);
  });

  it("bỏ qua lời độc thoại, chuyện buồn và mật khẩu", () => {
    const index = indexBook([
      ...talk(at(2024, 1, 1), "mình chia tay đi", "ừ", "chào em"),
      ...talk(at(2024, 1, 2), "mật khẩu là gì", "abc123", "cảm ơn nha"),
      ...["a ơi", "đâu rồi", "alo"].map((s, i) => ({ t: at(2024, 1, 3) + i, f: 0 as Who, s })),
    ]);
    expect(findMoments(index)).toEqual([]);
  });
});

describe("letterFor", () => {
  const index = indexBook(demoBook().messages);
  const moments = findMoments(index);

  it("một năm liền không lặp lá nào, và mở lại đúng lá đã mở", () => {
    const opened: OpenedLetter[] = [];
    for (let d = new Date(2027, 0, 1), i = 0; i < 365; d = addDays(d, 1), i++) {
      const letter = letterFor(moments, d, opened);
      expect(letter).toBeDefined();
      if (!letter) return;
      expect(letterFor(moments, d, opened)).toBe(letter);
      const record = { on: dayKey(d), id: letter.id, size: letter.messages.length };
      expect(reopen(index, moments, record)?.messages).toEqual(letter.messages);
      opened.push(record);
    }
    expect(new Set(opened.map((o) => o.id)).size).toBe(365);
  });

  it("ưu tiên đúng ngày này năm xưa khi hôm đó đáng nhớ", () => {
    expect(letterFor(moments, new Date(2027, 1, 14), [])?.k).toBe("2024-02-14");
  });

  it("mở hết rồi thì quay lại lá mở lâu nhất, không có gì thì thôi", () => {
    const few = findMoments(
      indexBook([
        ...talk(at(2024, 1, 1), "một hai ba", "bốn năm sáu", "bảy tám chín"),
        ...talk(at(2024, 2, 1), "chín tám bảy", "sáu năm bốn", "ba hai một"),
      ]),
    );
    const opened = few.map((m, i) => ({ on: `2025-01-0${2 - i}`, id: m.id, size: 3 }));
    expect(letterFor(few, new Date(2025, 0, 3), opened)?.id).toBe(few[1]?.id);
    expect(letterFor([], new Date(2025, 0, 3), [])).toBeUndefined();
  });
});

describe("howLongAgo", () => {
  it.each([
    ["2025-12-28", "Đúng ngày này 1 năm trước"],
    ["2024-12-01", "2 năm trước"],
    ["2025-12-29", "11 tháng trước"],
    ["2026-12-20", "8 ngày trước"],
  ])("%s là %s", (k, text) => {
    expect(howLongAgo(k, new Date(2026, 11, 28))).toBe(text);
  });
});
