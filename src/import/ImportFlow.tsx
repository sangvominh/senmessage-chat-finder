import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Book } from "../model";
import { readSetting, writeSetting } from "../storage/persisted";
import { readBackup, restoreBackup, type Backup } from "../storage/backup";
import { saveBook } from "../storage/book-store";
import { formatNumber, removeAccentsLower } from "../utils/text";
import InstallButton from "../ui/InstallButton";
import Icon from "../ui/Icon";
import { isIos } from "../ui/install";
import { ImportError, type ImportProblem } from "./errors";
import {
  EXPORT_PAGE,
  EXPORT_PAGE_PREFILLED,
  FACEBOOK_EXPORT_PAGE,
  MESSENGER_PAGE,
  reminderLink,
} from "./links";
import { findChats, readChat, swapPeople, type Chat } from "./read-export";
import Town from "./Town";

type Source = "instagram" | "messenger";
type Step =
  | "start"
  | "app"
  | "ask"
  | "wait"
  | "file"
  | "read"
  | "bad"
  | "chat"
  | "names"
  | "restore";

const MAIL: Record<Step, readonly [number, number]> = {
  start: [62, 176],
  app: [74, 160],
  ask: [88, 146],
  wait: [180, 96],
  file: [262, 132],
  read: [300, 170],
  bad: [262, 132],
  chat: [338, 190],
  names: [338, 190],
  restore: [338, 190],
};

const BACK: Partial<Record<Step, Step>> = {
  app: "start",
  ask: "app",
  wait: "ask",
  file: "wait",
  read: "file",
  bad: "file",
  chat: "file",
  names: "chat",
  restore: "file",
};

const PROBLEMS: Record<ImportProblem, [string, string]> = {
  none: ["Không thấy tin nhắn trong file", "Có thể lúc tải chưa chọn mục Tin nhắn."],
  zip: ["File chưa tải xong", "Hãy tải lại rồi chọn lần nữa."],
  type: ["Đây không phải file tin nhắn", "Hãy chọn file zip tải từ Instagram hoặc Messenger."],
  old: ["Điện thoại cần cập nhật", "Trình duyệt này chưa mở được file zip."],
  group: ["Chỉ thấy nhóm chat", "SenMessage cần một cuộc trò chuyện hai người."],
  html: ["Facebook đã gửi dạng HTML", "Hãy xin lại file và chọn dạng JSON."],
  broken: ["File bị hỏng", "Hãy tải lại rồi chọn lần nữa."],
  dates: ["Không đọc được ngày giờ", "Hãy xin lại file và chọn dạng JSON."],
  backup: ["Bản dự phòng bị hỏng", "Hãy chọn bản khác, hoặc nhập lại file tin nhắn."],
  storage: ["Máy chưa lưu được", "Hãy tắt chế độ ẩn danh hoặc dọn bớt bộ nhớ."],
};

/** Bước còn dang dở được nhớ lại, vì Instagram có thể mất vài giờ đến vài ngày. */
interface Progress {
  step: Step;
  askedAt: number;
  /** Bản cũ chưa có mục này, khi đó chỉ có Instagram. */
  source?: Source;
}
const RESUMABLE: Step[] = ["start", "app", "ask", "wait", "file"];

function loadProgress(): Progress {
  const saved = readSetting<Progress>("import", { step: "start", askedAt: 0 });
  return RESUMABLE.includes(saved.step) ? saved : { step: "start", askedAt: 0 };
}

function waited(since: number): string {
  const minutes = Math.max(0, Math.floor((Date.now() - since) / 6e4));
  if (minutes < 2) return "Vừa gửi yêu cầu";
  if (minutes < 60) return `Đã chờ ${minutes} phút`;
  if (minutes < 1440) return `Đã chờ ${Math.floor(minutes / 60)} giờ`;
  return `Đã chờ ${Math.floor(minutes / 1440)} ngày`;
}

const monthOf = (t: number) => {
  const d = new Date(t);
  return `${d.getMonth() + 1}/${d.getFullYear()}`;
};

/** Tên người Việt thường gọi bằng chữ cuối. */
function shortName(name: string): string {
  if (name.length <= 10) return name;
  const words = name.split(/\s+/).filter((w) => /\p{L}/u.test(w));
  return (words.pop() ?? name).slice(0, 16);
}

interface ImportFlowProps {
  /** Cuộc trò chuyện đang có trên máy, để giữ lại tên đã đặt. */
  current: Book | null;
  onDone: (book: Book) => void;
  onDemo: () => void;
  /** Có khi người dùng đang có sẵn cuốn kỷ niệm và muốn quay về. */
  onCancel?: () => void;
}

export default function ImportFlow({ current, onDone, onDemo, onCancel }: ImportFlowProps) {
  const [{ step, askedAt, source = "instagram" }, setProgress] = useState(loadProgress);
  const [opened, setOpened] = useState(false);
  const [problem, setProblem] = useState<ImportProblem>("zip");
  const [read, setRead] = useState({ ratio: 0, messages: 0 });
  const [chats, setChats] = useState<Chat[]>([]);
  const [chosen, setChosen] = useState<Chat | null>(null);
  const [names, setNames] = useState<[string, string]>(["", ""]);
  const [backup, setBackup] = useState<Backup | null>(null);
  const [saving, setSaving] = useState(false);
  const [, refresh] = useState(0);
  const picker = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLElement>(null);
  const reading = useRef<AbortController | null>(null);

  const go = (next: Step, at = askedAt, from = source) => {
    if (next !== "read") reading.current?.abort();
    setProgress({ step: next, askedAt: at, source: from });
    writeSetting("import", {
      step: next === "read" || next === "bad" ? "file" : RESUMABLE.includes(next) ? next : "start",
      askedAt: at,
      source: from,
    });
    panel.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    // Quay lại từ Instagram thì tính lại thời gian đã chờ.
    const update = () => {
      refresh((n) => n + 1);
    };
    document.addEventListener("visibilitychange", update);
    return () => {
      document.removeEventListener("visibilitychange", update);
      reading.current?.abort();
    };
  }, []);

  const fail = (error: unknown) => {
    setProblem(error instanceof ImportError ? error.problem : "zip");
    go("bad");
  };

  const open = async (files: File[]) => {
    go("read");
    setRead({ ratio: 0, messages: 0 });
    reading.current?.abort();
    const mine = new AbortController();
    reading.current = mine;
    try {
      const copy = files.length === 1 && files[0] ? await readBackup(files[0]) : null;
      mine.signal.throwIfAborted();
      if (copy) {
        setBackup(copy);
        go("restore");
        return;
      }
      const found = await findChats(
        files,
        (ratio, messages) => {
          setRead({ ratio, messages });
        },
        mine.signal,
      );
      if (mine.signal.aborted) return;
      setChats(found);
      go("chat");
    } catch (error) {
      if (!mine.signal.aborted) fail(error);
    }
  };

  const choose = (found: Chat) => {
    // Lần trước đã chọn ai là chủ máy thì giữ nguyên, để tin cũ và mới khớp nhau.
    const known = current?.id === found.id && current.owner === found.names[0];
    const chat = known ? swapPeople(found) : found;
    setChosen(chat);
    setNames(
      current?.id === chat.id
        ? current.names
        : [shortName(chat.names[0]), shortName(chat.names[1])],
    );
    go("names");
  };

  const finish = async (chat: Chat) => {
    setSaving(true);
    try {
      const book = await readChat(chat, [
        names[0].trim() || shortName(chat.names[0]),
        names[1].trim() || shortName(chat.names[1]),
      ]);
      let saved: Book;
      try {
        saved = await saveBook(book);
      } catch {
        throw new ImportError("storage");
      }
      // Xin trình duyệt đừng tự dọn dữ liệu. Bị từ chối thì app vẫn chạy.
      if ("storage" in navigator) await navigator.storage.persist().catch(() => false);
      writeSetting("import", { step: "start", askedAt: 0 });
      onDone(saved);
    } catch (error) {
      setSaving(false);
      fail(error);
    }
  };

  const restore = async (copy: Backup) => {
    setSaving(true);
    try {
      const saved = await restoreBackup(copy);
      if ("storage" in navigator) await navigator.storage.persist().catch(() => false);
      writeSetting("import", { step: "start", askedAt: 0 });
      onDone(saved);
    } catch {
      setSaving(false);
      fail(new ImportError("storage"));
    }
  };

  const pickFile = () => picker.current?.click();
  const messenger = source === "messenger";
  // Messenger tải được ngay nên không có bước chờ.
  const back = messenger && step === "file" ? "ask" : BACK[step];

  const screens: Record<Step, () => ReactNode> = {
    start: () => (
      <>
        <h1>Mỗi ngày mở một kỷ niệm của hai bạn</h1>
        <p className="soft">
          Đoạn chat cũ trên Instagram hoặc Messenger được gói thành lá thư, mỗi ngày một lá.
        </p>
        <button
          className="main"
          onClick={() => {
            go("app");
          }}
        >
          Bắt đầu
        </button>
        <button onClick={onDemo}>Xem thử với tin nhắn mẫu</button>
        <InstallButton />
        <button
          className="bare"
          onClick={() => {
            go("file");
          }}
        >
          Mình có file rồi
        </button>
        <OnDevice />
      </>
    ),
    app: () => (
      <>
        <h1>Hai bạn nhắn tin ở đâu?</h1>
        {(["instagram", "messenger"] as const).map((from) => (
          <button
            key={from}
            className="main"
            onClick={() => {
              setOpened(false);
              go("ask", askedAt, from);
            }}
          >
            {from === "messenger" ? "Messenger" : "Instagram"}
          </button>
        ))}
        <OnDevice />
      </>
    ),
    ask: () =>
      messenger ? (
        <MessengerSteps
          onReady={() => {
            go("file");
          }}
        />
      ) : opened ? (
        <>
          <h1>Đã bấm “Bắt đầu xuất” chưa?</h1>
          <button
            className="main"
            onClick={() => {
              go("wait", Date.now());
            }}
          >
            Bấm rồi
          </button>
          <a className="btn" href={EXPORT_PAGE_PREFILLED} target="_blank" rel="noreferrer">
            Mở lại Instagram
          </a>
          <ExportHelp />
        </>
      ) : (
        <>
          <h1>Xin file từ Instagram</h1>
          <ul className="picked">
            <li>
              <Icon name="chat" />
              Chỉ tin nhắn
            </li>
            <li>
              <Icon name="clock" />
              Từ đầu đến nay
            </li>
            <li>
              <Icon name="file" />
              Dạng JSON
            </li>
          </ul>
          <a
            className="btn main"
            href={EXPORT_PAGE_PREFILLED}
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              setTimeout(() => {
                setOpened(true);
              }, 500);
            }}
          >
            Mở Instagram
            <Icon name="out" />
          </a>
          <ExportHelp />
        </>
      ),
    wait: () => (
      <>
        <h1>File đang trên đường về</h1>
        <p className="soft">{waited(askedAt)}. Instagram sẽ gửi email khi xong.</p>
        <button
          className="main"
          onClick={() => {
            go("file");
          }}
        >
          Đã tải file về
        </button>
        <div className="two">
          <a className="btn" href={EXPORT_PAGE} target="_blank" rel="noreferrer">
            Kiểm tra
          </a>
          <a className="btn" href={reminderLink()} target="_blank" rel="noreferrer">
            <Icon name="bell" />
            Nhắc mình
          </a>
        </div>
        <p className="soft">Nhớ tải trong 4 ngày.</p>
      </>
    ),
    file: () => (
      <>
        <h1>Chọn file vừa tải</h1>
        <p className="soft">
          {isIos ? "Trong Tệp, mục Tải về" : "Trong mục Tải xuống"}. Không cần giải nén.
          {messenger && " Có hai file thì chọn cả hai."}
        </p>
        <button className="main" onClick={pickFile}>
          <Icon name="file" />
          Chọn file
        </button>
        <OnDevice />
      </>
    ),
    read: () => (
      <>
        <h1>Đang mở thư</h1>
        <div
          className="bar"
          role="progressbar"
          aria-label="Tiến độ đọc"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(read.ratio * 100)}
        >
          <i style={{ width: `${read.ratio * 100}%` }} />
        </div>
        <p className="soft">{formatNumber(read.messages)} tin</p>
        <OnDevice />
      </>
    ),
    bad: () => (
      <>
        <h1>{PROBLEMS[problem][0]}</h1>
        <p className="soft">{PROBLEMS[problem][1]}</p>
        <button className="main" onClick={pickFile}>
          Chọn file khác
        </button>
        {(problem === "zip" || problem === "broken") && !messenger ? (
          <a className="btn" href={EXPORT_PAGE} target="_blank" rel="noreferrer">
            Tải lại
          </a>
        ) : (
          ["none", "dates", "html", "zip", "broken"].includes(problem) && (
            <button
              onClick={() => {
                setOpened(false);
                go("ask");
              }}
            >
              {messenger ? "Xem lại cách tải" : "Xin lại file"}
            </button>
          )
        )}
      </>
    ),
    chat: () => <ChatPicker chats={chats} onChoose={choose} />,
    names: () =>
      chosen && (
        <form
          className="names"
          onSubmit={(e) => {
            e.preventDefault();
            void finish(chosen);
          }}
        >
          <h1>Gọi hai bạn là gì?</h1>
          <div className="two">
            {([1, 0] as const).map((who) => (
              <label key={who}>
                {who ? "Bạn" : "Người ấy"}
                <input
                  value={names[who]}
                  maxLength={16}
                  autoComplete="off"
                  onChange={(e) => {
                    const text = e.target.value;
                    setNames(who ? [names[0], text] : [text, names[1]]);
                  }}
                />
              </label>
            ))}
          </div>
          {current?.id !== chosen.id && (
            <button
              type="button"
              className="bare"
              disabled={saving}
              onClick={() => {
                setChosen(swapPeople(chosen));
                setNames([names[1], names[0]]);
              }}
            >
              Ngược rồi, đổi chỗ hai người
            </button>
          )}
          <div className="numbers">
            <div>
              <b>{formatNumber(chosen.count)}</b>tin nhắn
            </div>
            <div>
              <b>{formatNumber(chosen.days)}</b>ngày trò chuyện
            </div>
          </div>
          <Replacing current={current} next={chosen.id} />
          <button className="main" disabled={saving}>
            {saving ? "Đang mở" : "Nhận lá thư đầu tiên"}
          </button>
        </form>
      ),
    restore: () =>
      backup && (
        <>
          <h1>
            Mở lại cuốn của {backup.book.names[0]} và {backup.book.names[1]}?
          </h1>
          <p className="soft">{formatNumber(backup.book.messages.length)} tin nhắn</p>
          <Replacing current={current} next={backup.book.id} />
          <button
            className="main"
            disabled={saving}
            onClick={() => {
              void restore(backup);
            }}
          >
            {saving ? "Đang mở" : "Mở cuốn này"}
          </button>
        </>
      ),
  };

  return (
    <div className="import">
      <header>
        <Town mail={MAIL[step]} messenger={messenger && step !== "start" && step !== "app"} />
        {(back ?? onCancel) && (
          <button
            className="round"
            aria-label="Quay lại"
            disabled={saving}
            onClick={() => {
              if (step === "ask" && opened) {
                setOpened(false);
              } else if (back) {
                setOpened(false);
                go(back);
              } else {
                onCancel?.();
              }
            }}
          >
            <Icon name="back" />
          </button>
        )}
      </header>
      <main ref={panel} tabIndex={-1} aria-live="polite">
        {screens[step]()}
      </main>
      <input
        ref={picker}
        type="file"
        multiple
        hidden
        accept=".zip,.json,.html,application/zip,application/x-zip-compressed,application/octet-stream"
        aria-label="Chọn file tin nhắn"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) void open(files);
        }}
      />
    </div>
  );
}

/** Máy chỉ giữ một cuốn, nên phải nói trước khi thay cuốn khác. */
function Replacing({ current, next }: { current: Book | null; next: string }) {
  if (!current || current.id === next) return null;
  return (
    <p role="alert">
      Cuốn của {current.names[0]} và {current.names[1]} trên máy này sẽ được thay. Muốn giữ thì quay
      lại và lưu bản dự phòng trước.
    </p>
  );
}

function OnDevice() {
  return (
    <p className="lock">
      <Icon name="lock" />
      Tin nhắn chỉ nằm trên máy này
    </p>
  );
}

function MessengerSteps({ onReady }: { onReady: () => void }) {
  return (
    <>
      <h1>Lấy file từ Messenger</h1>
      <ol className="steps">
        <li>Mở trang tải file, tốt nhất là trên máy tính</li>
        <li>Tải file về và giữ trang mở tới khi xong</li>
        <li>Chuyển file zip sang máy này</li>
      </ol>
      <a className="btn main" href={MESSENGER_PAGE} target="_blank" rel="noreferrer">
        Mở trang tải file
        <Icon name="out" />
      </a>
      <button onClick={onReady}>Đã có file</button>
      <p className="soft">Trên máy tính, gõ facebook.com/secure_storage/dyi</p>
      <details>
        <summary>Thiếu tin nhắn cũ?</summary>
        <ol className="steps">
          <li>
            Mở{" "}
            <a href={FACEBOOK_EXPORT_PAGE} target="_blank" rel="noreferrer">
              trang xuất của Facebook
            </a>
          </li>
          <li>Xuất ra thiết bị, chỉ giữ Tin nhắn</li>
          <li>Từ trước đến nay, dạng JSON</li>
          <li>Khi có đủ hai file, chọn cả hai cùng lúc</li>
        </ol>
      </details>
    </>
  );
}

function ExportHelp() {
  return (
    <details>
      <summary>Không thấy chọn sẵn?</summary>
      <ol className="steps">
        <li>Tạo bản xuất, chọn Instagram</li>
        <li>Xuất ra thiết bị</li>
        <li>Chỉ giữ Tin nhắn</li>
        <li>Từ trước đến nay, JSON, chất lượng thấp</li>
      </ol>
    </details>
  );
}

function ChatPicker({ chats, onChoose }: { chats: Chat[]; onChoose: (chat: Chat) => void }) {
  const [query, setQuery] = useState("");
  const [first, ...others] = chats;
  const q = removeAccentsLower(query.trim());
  const shown = q ? chats.filter((c) => removeAccentsLower(c.names[0]).includes(q)) : others;
  return (
    <>
      <h1>Là người này phải không?</h1>
      {first && <ChatRow chat={first} main onChoose={onChoose} />}
      {others.length > 0 && (
        <details>
          <summary>Người khác</summary>
          <div className="chats">
            {chats.length > 7 && (
              <input
                type="search"
                aria-label="Tìm tên"
                placeholder="Tìm tên"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                }}
              />
            )}
            {shown.slice(0, 40).map((c) => (
              <ChatRow key={c.id} chat={c} onChoose={onChoose} />
            ))}
            {!shown.length && <p className="soft">Không có tên này.</p>}
          </div>
        </details>
      )}
    </>
  );
}

interface ChatRowProps {
  chat: Chat;
  main?: boolean;
  onChoose: (chat: Chat) => void;
}

function ChatRow({ chat, main, onChoose }: ChatRowProps) {
  const name = chat.names[0];
  return (
    <button
      className={main ? "chat-row main" : "chat-row"}
      onClick={() => {
        onChoose(chat);
      }}
    >
      <span className="avatar">{Array.from(name)[0]}</span>
      <span>
        <b>{name}</b>
        <small>
          {formatNumber(chat.count)} tin từ {monthOf(chat.since)}
        </small>
      </span>
      {main && <Icon name="check" />}
    </button>
  );
}
