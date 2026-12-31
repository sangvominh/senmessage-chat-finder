// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ImportError } from "./errors";
import { makeZip, messageJson, type FakeMessage } from "./fixtures";
import { findChats, mergeMessages, readChat, swapPeople } from "./read-export";

const T = new Date(2025, 0, 5, 20).getTime();
const inbox = (id: string, n = 1) =>
  `your_instagram_activity/messages/inbox/${id}/message_${n}.json`;
const talk = (a: string, b: string, count: number, from = T): FakeMessage[] =>
  Array.from({ length: count }, (_, i) => ({
    from: i % 2 ? a : b,
    t: from + i * 60_000,
    text: `Chào số ${i}`,
  }));
const noProgress = () => undefined;

async function problemOf(files: File[]) {
  try {
    await findChats(files, noProgress);
    return null;
  } catch (e) {
    return e instanceof ImportError ? e.problem : e;
  }
}

describe("findChats", () => {
  it.each([true, false])("đọc được zip (nén: %s) và nhận ra chủ máy", async (compress) => {
    const zip = await makeZip(
      {
        [inbox("vy_1")]: messageJson("vy_1", ["Vy", "Ân"], talk("Vy", "Ân", 8)),
        [inbox("me_2")]: messageJson("me_2", ["Mẹ", "Ân"], talk("Mẹ", "Ân", 3)),
        [inbox("lop_3")]: messageJson("lop_3", ["Vy", "Khoa", "Ân"], talk("Khoa", "Ân", 20)),
        "personal_information/khac.json": "{}",
      },
      compress,
    );
    const chats = await findChats([zip], noProgress);
    expect(chats.map((c) => c.names)).toEqual([
      ["Vy", "Ân"],
      ["Mẹ", "Ân"],
    ]);
    expect(chats[0]).toMatchObject({ count: 8, days: 1, since: T });
  });

  it("ghép các phần message_1, message_2 theo đúng thứ tự thời gian", async () => {
    const zip = await makeZip({
      [inbox("vy_1", 1)]: messageJson("vy_1", ["Vy", "An"], talk("Vy", "An", 4, T + 864e5)),
      [inbox("vy_1", 2)]: messageJson("vy_1", ["Vy", "An"], talk("Vy", "An", 4)),
    });
    const [chat] = await findChats([zip], noProgress);
    const book = await readChat(chat!, ["Vy", "An"]);
    expect(book.messages).toHaveLength(8);
    const times = book.messages.map((m) => m.t);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(book.messages[0]).toEqual({ t: T, f: 1, s: "Chào số 0" });
  });

  it("đổi chỗ hai người thì lời của ai vẫn là của người đó", async () => {
    const zip = await makeZip({
      [inbox("vy")]: messageJson("vy", ["Vy", "Ân"], talk("Vy", "Ân", 2)),
    });
    const [chat] = await findChats([zip], noProgress);
    if (!chat) throw new Error("không thấy cuộc trò chuyện");
    for (const c of [chat, swapPeople(chat)]) {
      const book = await readChat(c, c.names);
      expect(book.messages.map((m) => book.names[m.f])).toEqual(["Ân", "Vy"]);
      expect(book.owner).toBe(c.names[1]);
    }
  });

  it("nói rõ vì sao file không dùng được", async () => {
    const group = await makeZip({
      [inbox("lop")]: messageJson("lop", ["Vy", "Khoa", "An"], talk("Khoa", "An", 2)),
    });
    const good = await makeZip({
      [inbox("vy")]: messageJson("vy", ["Vy", "An"], talk("Vy", "An", 9)),
    });
    expect(await problemOf([new File(["x"], "anh.png")])).toBe("type");
    expect(await problemOf([await makeZip({ "a/b.json": "{}" })])).toBe("none");
    expect(await problemOf([group])).toBe("group");
    expect(await problemOf([new File([good.slice(0, good.size - 40)], "x.zip")])).toBe("zip");
  });
});

describe("mergeMessages", () => {
  it("bỏ tin trùng khi nhập lại và thêm tin mới", () => {
    const a = { t: 1, f: 0 as const, s: "a" };
    const b = { t: 2, f: 1 as const, s: "b" };
    const c = { t: 3, f: 1 as const, s: "c" };
    expect(mergeMessages([a, b], [b, c])).toEqual([a, b, c]);
  });
});
