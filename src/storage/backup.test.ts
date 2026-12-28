import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Book } from "../model";
import { makeBackup, readBackup, restoreBackup } from "./backup";
import { clearEverything, loadBook, saveBook } from "./book-store";
import { readSetting, writeSetting } from "./persisted";

const book: Book = {
  id: "vy",
  names: ["Vy", "An"],
  format: "json",
  messages: [{ t: 1, f: 0, s: "chào" }],
};
const asFile = (x: unknown, name = "senmessage.json") => new File([JSON.stringify(x)], name);

beforeEach(clearEverything);

describe("bản dự phòng", () => {
  it("chép sang máy trống thì ra đúng như cũ", async () => {
    await saveBook(book);
    writeSetting("vy-hu", [{ id: "1-0", note: "dễ thương" }]);
    writeSetting("khac-hu", [{ id: "9-0", note: "" }]);
    const file = asFile(makeBackup(book));
    await clearEverything();

    const backup = await readBackup(file);
    expect(Object.keys(backup?.extras ?? {})).toEqual(["hu"]);
    if (backup) await restoreBackup(backup);
    expect(await loadBook()).toEqual(book);
    expect(readSetting("vy-hu", null)).toEqual([{ id: "1-0", note: "dễ thương" }]);
  });

  it("ghép với những gì đang có, không xoá và không nhân đôi", async () => {
    writeSetting("vy-la-thu", [{ on: "2026-12-29", id: "b", size: 3 }]);
    const extras = {
      "la-thu": [
        { on: "2026-12-29", id: "a", size: 3 },
        { on: "2026-12-28", id: "c", size: 3 },
      ],
    };
    await restoreBackup({ app: "SenMessage", version: 1, book, extras });
    expect(readSetting<{ id: string }[]>("vy-la-thu", []).map((x) => x.id)).toEqual(["b", "c"]);
  });

  it("không nhận nhầm file khác, và báo khi bản dự phòng hỏng", async () => {
    expect(await readBackup(asFile({ messages: [] }))).toBeNull();
    await expect(readBackup(asFile({ app: "SenMessage", book: { id: "x" } }))).rejects.toThrow();
    const cut = new File(['{"app":"SenMessage", hỏng'], "a.json");
    await expect(readBackup(cut)).rejects.toThrow("backup");
  });
});
