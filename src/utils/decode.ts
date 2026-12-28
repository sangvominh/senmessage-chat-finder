// Tạo một lần rồi dùng lại: một cuộc trò chuyện dài gọi hàm này cả trăm nghìn lần.
const decoder = new TextDecoder("utf-8", { fatal: true });

/**
 * File JSON của Meta ghi mỗi byte UTF-8 thành một ký tự Latin-1,
 * nên "chào" thành "chÃ o". Hàm này ghép lại chữ đúng.
 */
export function decodeMetaString(value: string): string {
  const bytes = new Uint8Array(value.length);
  let plain = true;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code > 255) return value.normalize("NFC");
    if (code > 127) plain = false;
    bytes[i] = code;
  }
  if (plain) return value;
  try {
    return decoder.decode(bytes).normalize("NFC");
  } catch {
    return value;
  }
}
