import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Book } from "../model";
import { clearEverything, loadBook, saveBook } from "./book-store";

const book = (id: string, ...times: number[]): Book => ({
  id,
  names: ["Vy", "An"],
  format: "json",
  messages: times.map((t) => ({ t, f: 0, s: `tin ${t}` })),
});

beforeEach(clearEverything);

describe("book-store", () => {
  it("mở lại app vẫn còn dữ liệu", async () => {
    expect(await loadBook()).toBeNull();
    await saveBook(book("vy", 1, 2));
    expect(await loadBook()).toEqual(book("vy", 1, 2));
  });

  it("nhập lại cùng người thì ghép thêm, khác người thì thay", async () => {
    await saveBook(book("vy", 1, 2));
    await saveBook(book("vy", 2, 3));
    expect(await loadBook()).toEqual(book("vy", 1, 2, 3));
    await saveBook(book("khoa", 9));
    expect(await loadBook()).toEqual(book("khoa", 9));
  });

  it("xoá hết cả hũ và thư", async () => {
    localStorage.setItem("sen-vy-hu", "[]");
    localStorage.setItem("khac", "1");
    await saveBook(book("vy", 1));
    await clearEverything();
    expect(await loadBook()).toBeNull();
    expect(localStorage.getItem("sen-vy-hu")).toBeNull();
    expect(localStorage.getItem("khac")).toBe("1");
  });
});
