/** Tạo file zip giống bản xuất của Instagram, chỉ dùng trong kiểm thử. */

const encoder = new TextEncoder();
const metaEncode = (s: string) => String.fromCharCode(...encoder.encode(s));

export interface FakeMessage {
  from: string;
  t: number;
  text?: string;
  extra?: Record<string, unknown>;
}

export function messageJson(id: string, people: string[], messages: FakeMessage[]): string {
  return JSON.stringify({
    participants: people.map((p) => ({ name: metaEncode(p) })),
    messages: [...messages]
      .sort((a, b) => b.t - a.t)
      .map((m) => ({
        sender_name: metaEncode(m.from),
        timestamp_ms: m.t,
        ...(m.text === undefined ? {} : { content: metaEncode(m.text) }),
        ...m.extra,
      })),
    title: metaEncode(people[0] ?? ""),
    thread_path: `inbox/${id}`,
  });
}

async function deflate(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Response(data).body!.pipeThrough(new CompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function makeZip(files: Record<string, string>, compress = true): Promise<File> {
  const parts: BlobPart[] = [];
  const directory: BlobPart[] = [];
  let offset = 0;
  let directorySize = 0;
  for (const [path, text] of Object.entries(files)) {
    const name = encoder.encode(path);
    const plain = encoder.encode(text);
    const data = compress ? await deflate(plain) : plain;
    const method = compress ? 8 : 0;

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(8, method, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, plain.length, true);
    local.setUint16(26, name.length, true);
    parts.push(local.buffer, name, data);

    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014b50, true);
    central.setUint16(10, method, true);
    central.setUint32(20, data.length, true);
    central.setUint32(24, plain.length, true);
    central.setUint16(28, name.length, true);
    central.setUint32(42, offset, true);
    directory.push(central.buffer, name);

    offset += 30 + name.length + data.length;
    directorySize += 46 + name.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  const count = Object.keys(files).length;
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, count, true);
  end.setUint16(10, count, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new File([...parts, ...directory, end.buffer], "instagram-thu.zip");
}

/** File tin nhắn mã hoá của Messenger, theo mẫu trong các nguồn ghi ở parse-messenger.ts. */
export function encryptedJson(name: string, people: string[], messages: FakeMessage[]): string {
  return JSON.stringify({
    participants: people,
    threadName: name,
    messages: messages.map((m) => ({
      senderName: m.from,
      timestamp: m.t,
      type: m.extra?.media ? "media" : "text",
      text: m.text ?? "",
      isUnsent: false,
      media: [],
      reactions: [],
      ...m.extra,
    })),
  });
}
