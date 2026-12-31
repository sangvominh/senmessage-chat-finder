import type { Book, RawMessage, SourceFormat } from "../model";
import { dayKey } from "../utils/dates";
import { ImportError } from "./errors";
import { parseHtml, parseJson, type ParsedFile, type ParsedMessage } from "./parse";
import { isZip, listZip, type Entry } from "./zip";

const MESSAGE_FILE = /(^|\/)message_\d+\.(json|html)$/i;
/** Thêm các file JSON nằm ngay ở gốc zip hoặc ngay trong messages/, là chỗ của tin nhắn mã hoá. */
const WANTED =
  /(^|\/)message_\d+\.(json|html)$|^([^/]+\/)?[^/]+\.json$|(^|\/)messages\/[^/]+\.json$/i;
const FACEBOOK_FOLDER =
  /(^|\/)(your_facebook_activity|your_activity_across_facebook|e2ee_cutover)\//i;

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
  facebook: boolean;
  encrypted: boolean;
  entries: Entry[];
}

function parse(entry: Entry, text: string): ParsedFile | null {
  if (!/json$/i.test(entry.name)) return entry.facebook ? null : parseHtml(text);
  const file = parseJson(text, entry.facebook);
  return file && (file.encrypted || entry.loose || MESSAGE_FILE.test(entry.name)) ? file : null;
}

async function listEntries(files: File[]): Promise<Entry[]> {
  const entries: Entry[] = [];
  let zips = 0;
  for (const file of files) {
    if (await isZip(file)) {
      zips++;
      const facebook = /^facebook/i.test(file.name);
      for (const entry of await listZip(file, WANTED)) {
        entries.push({ ...entry, facebook: facebook || FACEBOOK_FOLDER.test(entry.name) });
      }
    } else if (/\.zip$/i.test(file.name)) {
      throw new ImportError("zip");
    } else if (/\.(json|html)$/i.test(file.name)) {
      entries.push({ name: file.name, size: file.size, loose: true, text: () => file.text() });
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
  let broken = false;
  let facebookHtml = false;

  for (const entry of entries) {
    const text = await entry.text();
    signal?.throwIfAborted();
    const file = parse(entry, text);
    if (file) {
      messages += file.messages.length;
      tally(tallies, entry, file);
    } else if (/json$/i.test(entry.name)) {
      // JSON trọn vẹn luôn kết thúc bằng dấu đóng.
      broken ||= !/[}\]]\s*$/.test(text.slice(-20));
    } else {
      facebookHtml ||= !!entry.facebook;
    }
    done += entry.size;
    if (performance.now() - paintedAt > 60 || done === total) {
      paintedAt = performance.now();
      onProgress(done / total, messages);
      await new Promise((resolve) => setTimeout(resolve));
      signal?.throwIfAborted();
    }
  }

  joinMessenger(tallies);
  const all = [...tallies.values()].filter((c) => c.count > 0);
  if (!all.length) throw new ImportError(facebookHtml ? "html" : broken ? "broken" : "none");
  if (all.every((c) => c.undated * 2 > c.count)) throw new ImportError("dates");

  const me = findOwner(all);
  const chats = [...tallies]
    .filter(([, c]) => c.count > c.undated && c.people.size > 0 && c.people.size <= 2)
    // Messenger có cả cuộc trò chuyện với chính mình.
    .filter(([, c]) => !(c.facebook && c.people.size === 1 && me && c.people.has(me)))
    .map(([id, c]): Chat => {
      const people = [...c.people];
      // Tên cuộc trò chuyện trên Messenger là tên người kia.
      const byTitle = c.facebook ? people.find((p) => c.people.has(c.title) && p !== c.title) : "";
      const owner = me && c.people.has(me) ? me : byTitle || (people[1] ?? "");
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
  const id = file.encrypted
    ? `messenger/${entry.name.split("/").pop() ?? ""}`
    : file.thread.split("/").pop() || folder || file.title;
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
      facebook: !!entry.facebook || !!file.encrypted,
      encrypted: !!file.encrypted,
      entries: [],
    };
    tallies.set(id, c);
  }
  c.entries.push(entry);
  for (const p of file.people) c.people.add(p);
  for (const m of file.messages) {
    if (!knownSender(file, m, entry)) continue;
    c.count++;
    if (!m.t) {
      c.undated++;
      continue;
    }
    c.days.add(dayKey(new Date(m.t)));
    if (!c.since || m.t < c.since) c.since = m.t;
  }
}

/**
 * Tin nhắn Messenger nằm ở hai bản tải: bản mã hoá có tin mới, bản thông thường có tin cũ.
 * Hai bản chỉ có chung tên người, nên ghép theo tên và lấy tên làm mã, để nhập lần lượt
 * từng bản vẫn vào cùng một cuốn. Có hai người trùng tên thì để riêng, không đoán.
 */
function joinMessenger(tallies: Map<string, Tally>) {
  const groups = new Map<string, [string, Tally][]>();
  for (const [id, c] of tallies) {
    if (!c.facebook || c.people.size !== 2) continue;
    const key = `messenger:${[...c.people].sort().join("|")}`;
    groups.set(key, [...(groups.get(key) ?? []), [id, c]]);
  }
  for (const [key, group] of groups) {
    const encrypted = group.filter(([, c]) => c.encrypted).length;
    const clear = encrypted <= 1 && group.length - encrypted <= 1;
    for (const [id, c] of group) {
      tallies.delete(id);
      const joined = clear ? tallies.get(key) : undefined;
      if (!joined) {
        tallies.set(clear ? key : `${key}:${id}`, c);
        continue;
      }
      joined.count += c.count;
      joined.undated += c.undated;
      joined.since = Math.min(joined.since || c.since, c.since || joined.since);
      for (const day of c.days) joined.days.add(day);
      joined.entries.push(...c.entries);
    }
  }
}

/** Chủ tài khoản là người có mặt trong nhiều cuộc trò chuyện nhất. */
function findOwner(all: Tally[]): string | null {
  const seen = new Map<string, number>();
  for (const c of all) for (const p of c.people) seen.set(p, (seen.get(p) ?? 0) + 1);
  const [first, second] = [...seen].sort((a, b) => b[1] - a[1]);
  return first && (!second || first[1] > second[1]) ? first[0] : null;
}

/** Tin Messenger không ghi rõ ai gửi thì bỏ, để khỏi gán nhầm lời cho người kia. */
const knownSender = (file: ParsedFile, m: ParsedMessage, entry: Entry) =>
  !(entry.facebook || file.encrypted) ||
  new Set(file.people).size !== 2 ||
  file.people.includes(m.sender);

/** File chỉ có một cuộc trò chuyện thì không biết chắc ai là chủ máy, nên cho đổi lại. */
export const swapPeople = (chat: Chat): Chat => ({
  ...chat,
  names: [chat.names[1], chat.names[0]],
});

/** Lượt đọc thứ hai: lấy đủ tin nhắn của cuộc trò chuyện đã chọn. */
export async function readChat(chat: Chat, names: [string, string]): Promise<Book> {
  const read: ParsedMessage[] = [];
  for (const entry of chat.entries) {
    const file = parse(entry, await entry.text());
    if (!file) continue;
    for (const m of file.messages) if (m.t && knownSender(file, m, entry)) read.push(m);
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
    owner: chat.names[1],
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
