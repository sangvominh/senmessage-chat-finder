import type { Book, RawMessage, SourceFormat } from "../model";
import { dayKey } from "../utils/dates";
import { ImportError } from "./errors";
import { parseHtml, parseJson, type ParsedFile, type ParsedMessage } from "./parse";
import { isZip, listZip, type Entry } from "./zip";

const MESSAGE_FILE = /(^|\/)message_\d+\.(json|html)$/i;

/** Một cuộc trò chuyện hai người tìm thấy trong file, chưa đọc hết nội dung. */
export interface Chat {
  id: string;
  /** Người kia và chủ máy, theo tên trong file. */
  names: [string, string];
  count: number;
  days: number;
  since: number;
  format: SourceFormat;
  entries: Entry[];
}

interface Tally {
  title: string;
  people: Set<string>;
  days: Set<string>;
  count: number;
  since: number;
  undated: number;
  format: SourceFormat;
  entries: Entry[];
}

const parse = (name: string, text: string): ParsedFile | null =>
  /json$/i.test(name) ? parseJson(text) : parseHtml(text);

async function listEntries(files: File[]): Promise<Entry[]> {
  const entries: Entry[] = [];
  let zips = 0;
  for (const file of files) {
    if (await isZip(file)) {
      zips++;
      entries.push(...(await listZip(file, MESSAGE_FILE)));
    } else if (/\.zip$/i.test(file.name)) {
      throw new ImportError("zip");
    } else if (/\.(json|html)$/i.test(file.name)) {
      entries.push({ name: file.name, size: file.size, text: () => file.text() });
    }
  }
  if (!entries.length) throw new ImportError(zips ? "none" : "type");
  return entries;
}

/**
 * Lượt đọc đầu: chỉ đếm xem có những cuộc trò chuyện nào. Mỗi lúc chỉ giữ một
 * file trong bộ nhớ, còn nội dung thì để đến khi người dùng chọn xong.
 */
export async function findChats(
  files: File[],
  onProgress: (ratio: number, messages: number) => void,
  signal?: AbortSignal,
): Promise<Chat[]> {
  const entries = await listEntries(files);
  const total = entries.reduce((sum, e) => sum + e.size, 0) || 1;
  const tallies = new Map<string, Tally>();
  let done = 0;
  let messages = 0;
  let paintedAt = 0;

  for (const entry of entries) {
    const file = parse(entry.name, await entry.text());
    signal?.throwIfAborted();
    if (file) {
      messages += file.messages.length;
      tally(tallies, entry, file);
    }
    done += entry.size;
    if (performance.now() - paintedAt > 60 || done === total) {
      paintedAt = performance.now();
      onProgress(done / total, messages);
      await new Promise((resolve) => setTimeout(resolve));
      signal?.throwIfAborted();
    }
  }

  const all = [...tallies.values()].filter((c) => c.count > 0);
  if (!all.length) throw new ImportError("none");
  if (all.every((c) => c.undated * 2 > c.count)) throw new ImportError("dates");

  const me = findOwner(all);
  const chats = [...tallies]
    .filter(([, c]) => c.count > c.undated && c.people.size > 0 && c.people.size <= 2)
    .map(([id, c]): Chat => {
      const people = [...c.people];
      const owner = me && c.people.has(me) ? me : (people[1] ?? "");
      const other = people.find((p) => p !== owner) ?? c.title;
      return {
        id,
        names: [other || "Không tên", owner || "Mình"],
        count: c.count - c.undated,
        days: c.days.size,
        since: c.since,
        format: c.format,
        entries: c.entries,
      };
    });
  if (!chats.length) throw new ImportError("group");
  return chats.sort((a, b) => b.count - a.count);
}

function tally(tallies: Map<string, Tally>, entry: Entry, file: ParsedFile) {
  const folder = entry.name.split("/").slice(-2, -1)[0] ?? "";
  const id = file.thread.split("/").pop() || folder || file.title;
  let c = tallies.get(id);
  if (!c) {
    c = {
      title: file.title,
      people: new Set(),
      days: new Set(),
      count: 0,
      since: 0,
      undated: 0,
      format: file.format,
      entries: [],
    };
    tallies.set(id, c);
  }
  c.entries.push(entry);
  for (const p of file.people) c.people.add(p);
  for (const m of file.messages) {
    c.count++;
    if (!m.t) {
      c.undated++;
      continue;
    }
    c.days.add(dayKey(new Date(m.t)));
    if (!c.since || m.t < c.since) c.since = m.t;
  }
}

/** Chủ tài khoản là người có mặt trong nhiều cuộc trò chuyện nhất. */
function findOwner(all: Tally[]): string | null {
  const seen = new Map<string, number>();
  for (const c of all) for (const p of c.people) seen.set(p, (seen.get(p) ?? 0) + 1);
  const [first, second] = [...seen].sort((a, b) => b[1] - a[1]);
  return first && (!second || first[1] > second[1]) ? first[0] : null;
}

/** Lượt đọc thứ hai: lấy đủ tin nhắn của cuộc trò chuyện đã chọn. */
export async function readChat(chat: Chat, names: [string, string]): Promise<Book> {
  const read: ParsedMessage[] = [];
  for (const entry of chat.entries) {
    const file = parse(entry.name, await entry.text());
    if (file) for (const m of file.messages) if (m.t) read.push(m);
  }
  const messages = read.map(
    ({ sender, ...rest }): RawMessage => ({
      ...rest,
      f: sender === chat.names[1] ? 1 : 0,
    }),
  );
  return {
    id: chat.id,
    names,
    format: chat.format,
    messages: mergeMessages([], messages),
  };
}

const signature = (m: RawMessage) => [m.t, m.f, m.s ?? "", m.call ?? "", m.media ?? ""].join("|");

/** Gộp hai lần xuất có đoạn trùng nhau, sắp theo thời gian. */
export function mergeMessages(a: RawMessage[], b: RawMessage[]): RawMessage[] {
  const seen = new Set<string>();
  const out: RawMessage[] = [];
  for (const m of [...a, ...b]) {
    const sig = signature(m);
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push(m);
  }
  return out.sort((x, y) => x.t - y.t);
}
