import { describe, expect, it } from "vitest";
import { demoBook } from "../demo/demo-book";
import type { RawMessage, Who } from "../model";
import {
  findMilestones,
  findPromises,
  guessPool,
  indexBook,
  messageById,
  pastDays,
  recapYears,
  searchMessages,
  yearStats,
} from "./analysis";

const at = (y: number, m: number, d: number, h = 20, min = 0) =>
  new Date(y, m - 1, d, h, min).getTime();
const say = (t: number, f: Who, s: string): RawMessage => ({ t, f, s });

describe("indexBook", () => {
  it("cho mỗi tin một mã riêng và giữ nguyên mã khi nhập thêm tin", () => {
    const t = at(2025, 1, 1);
    const first = [say(t, 0, "a"), say(t, 0, "b")];
    const ids = indexBook(first).messages.map((m) => m.id);
    expect(new Set(ids).size).toBe(2);
    const more = indexBook([say(at(2024, 1, 1), 1, "cũ"), ...first]);
    expect(more.messages.slice(1).map((m) => m.id)).toEqual(ids);
  });

  it("tìm lại đúng tin theo mã, kể cả khi trùng giờ hoặc chưa xếp thứ tự", () => {
    const t = at(2025, 1, 1);
    const index = indexBook([say(t + 1, 1, "sau"), say(t, 0, "a"), say(t, 1, "b"), say(t, 0, "c")]);
    expect(index.messages.map((m) => m.s)).toEqual(["a", "b", "c", "sau"]);
    for (const m of index.messages) expect(messageById(index, m.id)).toBe(m);
    expect(messageById(index, `${t}-0-9`)).toBeUndefined();
    expect(messageById(index, "hỏng")).toBeUndefined();
  });
});

describe("pastDays", () => {
  it("tìm ngày này năm trước, lệch tối đa ba ngày", () => {
    const index = indexBook([say(at(2023, 5, 10), 0, "y"), say(at(2024, 5, 9), 0, "x")]);
    expect(pastDays(index, new Date(2025, 4, 10)).map((p) => [p.label, p.k])).toEqual([
      ["2024", "2024-05-09"],
      ["2023", "2023-05-10"],
    ]);
  });

  it("nhìn lại theo tháng khi chưa quen đủ một năm", () => {
    const index = indexBook([say(at(2025, 3, 10), 0, "x")]);
    expect(pastDays(index, new Date(2025, 4, 10))).toMatchObject([
      { label: "2 tháng trước", k: "2025-03-10" },
    ]);
  });
});

describe("yearStats", () => {
  it("đếm tin, người nhắn trước, giờ và cuộc gọi", () => {
    const index = indexBook([
      say(at(2025, 1, 1, 21), 0, "nhớ em quá"),
      say(at(2025, 1, 1, 21, 5), 1, "ừ"),
      say(at(2025, 1, 2, 21), 0, "chào"),
      { t: at(2025, 1, 3, 9), f: 1, call: 5400 },
    ]);
    const stats = yearStats(index, "2025", new Date(2025, 0, 3));
    expect(stats).toMatchObject({
      messages: 4,
      days: 3,
      startShare: [67, 33],
      starter: 0,
      topHour: 21,
      topMonth: 0,
      callMinutes: 90,
    });
    expect(stats.quote?.s).toBe("nhớ em quá");
  });

  it("không hỏng khi cả năm không có chữ nào", () => {
    const index = indexBook([{ t: at(2025, 1, 1), f: 0, media: "photo" }]);
    const stats = yearStats(index, "2025", new Date(2025, 0, 1));
    expect(stats.quote).toBeUndefined();
    expect(stats.phrases).toEqual([null, null]);
    expect(guessPool(index, ["a", "b"])).toEqual([]);
    expect(findMilestones(index).map((m) => m.title)).toEqual(["Tin nhắn đầu tiên"]);
  });
});

describe("findPromises", () => {
  it("chỉ lấy câu có hứa thật", () => {
    const index = indexBook([
      say(1, 0, "Hôm nào đi Đà Lạt nha"),
      say(2, 1, "Tớ đâu có hứa"),
      say(3, 1, "ăn cơm chưa"),
    ]);
    expect(findPromises(index.messages)).toHaveLength(1);
  });
});

describe("searchMessages", () => {
  const index = indexBook([say(1, 0, "Uống cà phê đi"), say(2, 1, "ca nhạc tối nay")]);
  it("gõ không dấu tìm được cả câu có dấu", () => {
    expect(searchMessages(index, "ca phe")).toHaveLength(1);
    expect(searchMessages(index, "ca")).toHaveLength(2);
  });
  it("gõ có dấu thì tìm đúng dấu", () => {
    expect(searchMessages(index, "cà")).toHaveLength(1);
  });
});

describe("tin mẫu", () => {
  it("đủ để dựng mọi phần", () => {
    const book = demoBook();
    const index = indexBook(book.messages);
    expect(recapYears(index).length).toBeGreaterThan(2);
    expect(findMilestones(index).length).toBeGreaterThan(6);
    expect(guessPool(index, book.names).length).toBeGreaterThan(20);
  });
});
