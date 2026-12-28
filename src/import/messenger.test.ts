// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ImportError } from "./errors";
import { encryptedJson, makeZip, messageJson, type FakeMessage } from "./fixtures";
import { parseJson } from "./parse";
import { findChats, readChat } from "./read-export";

const T = new Date(2025, 0, 5, 20).getTime();
const inbox = (id: string) => `your_facebook_activity/messages/inbox/${id}/message_1.json`;
const say = (from: string, i: number, text = `Chào số ${i}`): FakeMessage => ({
  from,
  t: T + i * 60_000,
  text,
});
const find = (...files: File[]) => findChats(files, () => undefined);
const problemOf = (...files: File[]) =>
  find(...files).then(
    () => null,
    (e: unknown) => (e instanceof ImportError ? e.problem : e),
  );

describe("tin nhắn mã hoá của Messenger", () => {
  it("đọc chữ, ảnh, bỏ tin đã thu hồi", () => {
    const file = parseJson(
      encryptedJson(
        "Vy_12",
        ["Ân", "Vy"],
        [
          say("Vy", 2, "Nhớ cậu 💌"),
          { from: "Ân", t: T, extra: { media: [{ uri: "./media/a.jpeg" }] } },
          { from: "Ân", t: T + 1, text: "nhầm", extra: { isUnsent: true } },
        ],
      ),
    );
    expect(file).toMatchObject({ title: "Vy", people: ["Ân", "Vy"], encrypted: true });
    expect(file?.messages).toEqual([
      { t: T, sender: "Ân", media: "photo" },
      { t: T + 120_000, sender: "Vy", s: "Nhớ cậu 💌" },
    ]);
  });

  it.each(["", "messages/", "your_facebook_activity/messages/"])(
    "tìm thấy file ở thư mục “%s” và nhận ra người kia theo tên cuộc trò chuyện",
    async (folder) => {
      const zip = await makeZip({
        [`${folder}Vy_12.json`]: encryptedJson("Vy_12", ["Ân", "Vy"], [say("Ân", 0), say("Vy", 1)]),
        [`${folder}Lớp_3.json`]: encryptedJson("Lớp_3", ["Ân", "Vy", "Khoa"], [say("Khoa", 0)]),
      });
      const chats = await find(zip);
      expect(chats.map((c) => c.names)).toEqual([["Vy", "Ân"]]);
      const book = await readChat(chats[0]!, ["Vy", "Ân"]);
      expect(book.messages.map((m) => m.f)).toEqual([1, 0]);
    },
  );

  it("bỏ chat với chính mình và tin không rõ người gửi", async () => {
    const zip = await makeZip({
      "Vy_1.json": encryptedJson("Vy_1", ["Ân", "Vy"], [say("Vy", 0), say("", 1)]),
      "Mẹ_2.json": encryptedJson("Mẹ_2", ["Ân", "Mẹ"], [say("Mẹ", 0)]),
      "Ân_3.json": encryptedJson("Ân_3", ["Ân", "Ân"], [say("Ân", 0)]),
    });
    const chats = await find(zip);
    expect(chats.map((c) => [c.names[0], c.count])).toEqual([
      ["Vy", 1],
      ["Mẹ", 1],
    ]);
  });
});

describe("bản xuất thông thường của Facebook", () => {
  const read = (extra: Record<string, unknown>, text?: string) =>
    parseJson(messageJson("x", ["Vy", "An"], [{ from: "Vy", t: 5, text, extra }]), true)?.messages;

  it("phân biệt gọi được, gọi nhỡ và không rõ thời lượng", () => {
    expect(read({ type: "Call", call_duration: 192 })).toEqual([{ t: 5, sender: "Vy", call: 192 }]);
    expect(read({ type: "Call", call_duration: 0, missed: true })).toMatchObject([{ call: 0 }]);
    expect(read({ type: "Call", missed: false }, "The video call ended.")).toEqual([]);
  });

  it("giữ lời nhắn kèm đường dẫn, bỏ dòng hệ thống", () => {
    expect(read({ type: "Share", share: { link: "x" } }, "Xem nè")).toMatchObject([
      { s: "Xem nè" },
    ]);
    expect(read({ type: "Unsubscribe" }, "Vy left the chat")).toEqual([]);
  });
});

describe("ghép hai bản tải của Messenger", () => {
  const old = messageJson("vy_99", ["Vy", "Ân"], [say("Vy", 0), say("Ân", 1)]);
  const recent = encryptedJson("Vy_12", ["Ân", "Vy"], [say("Ân", 1), say("Vy", 2)]);

  it("chọn cả hai file thì thành một cuốn, tin trùng chỉ giữ một", async () => {
    const chats = await find(
      await makeZip({ [inbox("vy_99")]: old }),
      await makeZip({ "Vy_12.json": recent }),
    );
    expect(chats).toHaveLength(1);
    const book = await readChat(chats[0]!, chats[0]!.names);
    expect(book.messages.map((m) => [m.f, m.s])).toEqual([
      [0, "Chào số 0"],
      [1, "Chào số 1"],
      [0, "Chào số 2"],
    ]);
  });

  it("nhập từng file một vẫn ra cùng mã cuốn", async () => {
    const [a] = await find(await makeZip({ [inbox("vy_99")]: old }));
    const [b] = await find(await makeZip({ "Vy_12.json": recent }));
    expect(a?.id).toBe(b?.id);
    expect(a?.names).toEqual(b?.names);
  });

  it("hai người trùng tên thì để riêng", async () => {
    const chats = await find(
      await makeZip({ [inbox("vy_1")]: old, [inbox("vy_2")]: old.replace("vy_99", "vy_2") }),
    );
    expect(new Set(chats.map((c) => c.id)).size).toBe(2);
  });
});

describe("báo lỗi", () => {
  it("nói rõ vì sao file Messenger không dùng được", async () => {
    const group = encryptedJson("Lớp_1", ["Vy", "Khoa", "An"], [say("Vy", 0)]);
    const good = encryptedJson("Vy_1", ["An", "Vy"], [say("Vy", 0)]);
    const html = { [inbox("vy").replace("json", "html")]: "<p>x</p>" };
    expect(await problemOf(await makeZip({ "Lớp_1.json": group }))).toBe("group");
    expect(
      await problemOf(await makeZip({ "Vy_1.json": encryptedJson("Vy_1", ["An", "Vy"], []) })),
    ).toBe("none");
    expect(await problemOf(new File([good.slice(0, 80)], "Vy_1.json"))).toBe("broken");
    expect(await problemOf(await makeZip(html))).toBe("html");
  });
});
