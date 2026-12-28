import { describe, expect, it } from "vitest";
import { decodeMetaString } from "./decode";
import { removeAccentsLower } from "./text";

const metaEncode = (s: string) => String.fromCharCode(...new TextEncoder().encode(s));

describe("decodeMetaString", () => {
  it("ghép lại chữ Việt và emoji", () => {
    expect(decodeMetaString(metaEncode("Chào cậu, nhớ quá 🥺"))).toBe("Chào cậu, nhớ quá 🥺");
  });

  it("giữ nguyên chữ không dấu, chữ đã đúng và byte hỏng", () => {
    for (const s of ["", "hello", "Đã đúng sẵn", "\u00ff\u00fe"]) {
      expect(decodeMetaString(s)).toBe(s);
    }
  });

  it("câu hỏng không làm sai câu đọc sau nó", () => {
    decodeMetaString("a\u00c3");
    expect(decodeMetaString(metaEncode("ổn"))).toBe("ổn");
  });
});

describe("removeAccentsLower", () => {
  it("bỏ dấu chữ dựng sẵn và chữ tổ hợp như nhau", () => {
    const s = "Đường Về NHÀ, nhớ ƯỚT mưa";
    expect(removeAccentsLower(s)).toBe("duong ve nha, nho uot mua");
    expect(removeAccentsLower(s.normalize("NFD"))).toBe("duong ve nha, nho uot mua");
  });

  it("giữ nguyên emoji và dấu câu", () => {
    expect(removeAccentsLower("Ôm 🥺🏽 cái!")).toBe("om 🥺🏽 cai!");
  });
});
