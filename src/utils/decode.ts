/**
 * File JSON của Meta ghi mỗi byte UTF-8 thành một ký tự Latin-1,
 * nên "chào" thành "chÃ o". Hàm này ghép lại chữ đúng.
 */
export function decodeMetaString(value: string): string {
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) > 255) return value.normalize("NFC");
  }
  try {
    const bytes = Uint8Array.from(value, (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes).normalize("NFC");
  } catch {
    return value;
  }
}
