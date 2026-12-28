import { ImportError } from "./errors";

/** Một file nằm trong zip, chỉ được đọc khi gọi text(). */
export interface Entry {
  name: string;
  size: number;
  /** Đến từ bản xuất của Facebook, không phải Instagram. */
  facebook?: boolean;
  /** Người dùng chọn thẳng file này, không nằm trong zip. */
  loose?: boolean;
  text: () => Promise<string>;
}

const END = 0x06054b50;
const END64 = 0x06064b50;
const END64_LOCATOR = 0x07064b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
const MAX32 = 0xffffffff;

const view = async (blob: Blob, start: number, end: number) =>
  new DataView(await blob.slice(start, end).arrayBuffer());

const u64 = (v: DataView, at: number) => Number(v.getBigUint64(at, true));

export async function isZip(file: Blob): Promise<boolean> {
  const head = await view(file, 0, 4);
  return head.byteLength === 4 && head.getUint16(0, false) === 0x504b;
}

/**
 * Liệt kê các file hợp với `wanted` mà không nạp cả zip vào bộ nhớ,
 * vì bản xuất có thể nặng vài GB còn điện thoại thì không.
 */
export async function listZip(zip: Blob, wanted: RegExp): Promise<Entry[]> {
  const tailAt = Math.max(0, zip.size - 65557);
  const tail = await view(zip, tailAt, zip.size);
  let i = tail.byteLength - 22;
  while (i >= 0 && tail.getUint32(i, true) !== END) i--;
  if (i < 0) throw new ImportError("zip");

  let size = tail.getUint32(i + 12, true);
  let offset = tail.getUint32(i + 16, true);
  if (i >= 20 && tail.getUint32(i - 20, true) === END64_LOCATOR) {
    const at = u64(tail, i - 12);
    const end64 = await view(zip, at, at + 56);
    if (end64.byteLength < 56 || end64.getUint32(0, true) !== END64) throw new ImportError("zip");
    size = u64(end64, 40);
    offset = u64(end64, 48);
  }
  if (offset + size > zip.size) throw new ImportError("zip");

  const dir = await view(zip, offset, offset + size);
  const decoder = new TextDecoder();
  const entries: Entry[] = [];
  let p = 0;
  while (p + 46 <= dir.byteLength && dir.getUint32(p, true) === CENTRAL) {
    const nameLength = dir.getUint16(p + 28, true);
    const extraLength = dir.getUint16(p + 30, true);
    const commentLength = dir.getUint16(p + 32, true);
    const name = decoder.decode(new Uint8Array(dir.buffer, p + 46, nameLength));
    if (wanted.test(name)) {
      const extraAt = p + 46 + nameLength;
      entries.push(readEntry(zip, dir, p, name, extraAt, extraAt + extraLength));
    }
    p += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function readEntry(
  zip: Blob,
  dir: DataView,
  p: number,
  name: string,
  extraAt: number,
  extraEnd: number,
): Entry {
  const method = dir.getUint16(p + 10, true);
  const plainSize = dir.getUint32(p + 24, true);
  let size = dir.getUint32(p + 20, true);
  let at = dir.getUint32(p + 42, true);
  for (let x = extraAt; x + 4 <= extraEnd; x += 4 + dir.getUint16(x + 2, true)) {
    if (dir.getUint16(x, true) !== 1) continue;
    let y = x + 4;
    if (plainSize === MAX32) y += 8;
    if (size === MAX32) {
      size = u64(dir, y);
      y += 8;
    }
    if (at === MAX32) at = u64(dir, y);
  }

  const text = async () => {
    const head = await view(zip, at, at + 30);
    if (head.byteLength < 30 || head.getUint32(0, true) !== LOCAL) throw new ImportError("zip");
    const start = at + 30 + head.getUint16(26, true) + head.getUint16(28, true);
    const raw = zip.slice(start, start + size);
    if (method === 0) return raw.text();
    let inflate: DecompressionStream;
    try {
      inflate = new DecompressionStream("deflate-raw");
    } catch {
      throw new ImportError("old");
    }
    try {
      return await new Response(raw.stream().pipeThrough(inflate)).text();
    } catch {
      throw new ImportError("zip");
    }
  };
  return { name, size, text };
}
