export const formatNumber = (n: number) => n.toLocaleString("vi-VN");

const MARK = /\p{M}/gu;
/** Chữ có dấu và chữ gốc của nó. Tiếng Việt chỉ có hơn trăm chữ nên bảng này luôn nhỏ. */
const plainLetters = new Map<string, string>();

function plainLetter(letter: string): string {
  let plain = plainLetters.get(letter);
  if (plain === undefined) {
    plain = letter.normalize("NFD").replace(MARK, "").replace("đ", "d");
    plainLetters.set(letter, plain);
  }
  return plain;
}

export function removeAccentsLower(s: string): string {
  const lower = s.toLowerCase();
  let out = "";
  let copied = 0;
  for (let i = 0; i < lower.length; i++) {
    if (lower.charCodeAt(i) < 128) continue;
    out += lower.slice(copied, i) + plainLetter(lower.charAt(i));
    copied = i + 1;
  }
  return copied ? out + lower.slice(copied) : lower;
}
