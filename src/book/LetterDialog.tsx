import { useEffect, useRef, useState } from "react";
import type { Message } from "../model";
import { formatDay, formatTime } from "../utils/dates";
import Dialog from "../ui/Dialog";
import Icon from "../ui/Icon";
import { describeMessage } from "./analysis";
import { useBook } from "./context";
import Envelope from "./Envelope";
import { shareLetter } from "./letter-card";
import { howLongAgo, type Moment } from "./moments";

const OPENING = 1900;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Câu dài thì gõ lâu hơn, nhưng không bắt người đọc chờ quá lâu. */
const typingTime = (m: Message) => Math.min(1700, 600 + describeMessage(m).length * 22);

interface LetterDialogProps {
  letter: Moment;
  /** Lần đầu mở thì xem phong bì bung ra và tin nhắn hiện dần. */
  first: boolean;
  /** Không bao giờ gửi lại lá này nữa. */
  onHide: () => void;
  onClose: () => void;
}

export default function LetterDialog({ letter, first, onHide, onClose }: LetterDialogProps) {
  const { names, today, demo, jar, toggleJar, openDay } = useBook();
  const { messages } = letter;
  const [animated] = useState(() => first && !calm());
  const [opening, setOpening] = useState(animated);
  const [shown, setShown] = useState(animated ? 0 : messages.length);
  const [sharing, setSharing] = useState<"no" | "busy" | "failed">("no");
  const [sure, setSure] = useState(false);
  const hurriedAt = useRef(-Infinity);
  const end = useRef<HTMLDivElement>(null);
  const next = messages[shown];
  const title = letter.milestone ?? howLongAgo(letter.k, today);
  const done = !opening && !next;

  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(() => {
      setOpening(false);
    }, OPENING);
    return () => {
      clearTimeout(timer);
    };
  }, [opening]);

  useEffect(() => {
    if (opening || !next) return;
    const timer = setTimeout(
      () => {
        setShown((n) => n + 1);
      },
      typingTime(next) + (shown ? 250 : 700),
    );
    return () => {
      clearTimeout(timer);
    };
  }, [opening, next, shown]);

  useEffect(() => {
    if (animated && !opening) end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [animated, opening, shown]);

  const hurry = () => {
    if (!done) hurriedAt.current = performance.now();
    if (opening) setOpening(false);
    else if (next) setShown(shown + 1);
  };

  return (
    <Dialog label="Lá thư hôm nay" className="letter-dialog" onClose={onClose}>
      <div className="letter" onClick={hurry}>
        {opening ? (
          <div className="letter-opening">
            <Envelope look="opening" />
          </div>
        ) : (
          <>
            <header>
              {demo && <p className="sample">Tin nhắn mẫu</p>}
              <p className="up letter-ago">{title}</p>
              <h2 className="up">{formatDay(letter.k)}</h2>
              <p className="up soft">{formatTime(messages[0]?.t ?? 0)}</p>
            </header>
            <div className="chat" aria-live="polite">
              {messages.slice(0, shown).map((m, i) => {
                const kept = jar.some((j) => j.id === m.id);
                return (
                  <button
                    key={m.id}
                    className={`bubble p${m.f}${animated ? " arrive" : ""}`}
                    aria-pressed={kept}
                    onClick={() => {
                      // Đang chạm nhanh để đọc thì không tính là bỏ vào hũ.
                      if (done && performance.now() - hurriedAt.current > 600) toggleJar(m);
                    }}
                  >
                    {describeMessage(m)}
                    {(messages[i - 1]?.f !== m.f || kept) && (
                      <small>{kept ? `${names[m.f]}, trong hũ` : names[m.f]}</small>
                    )}
                  </button>
                );
              })}
              {next && (
                <p className={`bubble typing p${next.f}`} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </p>
              )}
            </div>
            <div className="letter-end" ref={end}>
              {done ? (
                <div className={animated ? "up" : ""}>
                  <p className="soft">Chạm một tin để giữ vào hũ</p>
                  <button
                    className="main"
                    disabled={sharing === "busy"}
                    onClick={() => {
                      setSharing("busy");
                      shareLetter(letter, names, title, demo).then(
                        () => {
                          setSharing("no");
                        },
                        () => {
                          setSharing("failed");
                        },
                      );
                    }}
                  >
                    <Icon name="share" />
                    {sharing === "busy" ? "Đang vẽ ảnh" : `Gửi cho ${names[0]}`}
                  </button>
                  {sharing === "failed" && (
                    <p role="alert">Chưa tạo được ảnh. Bạn chụp màn hình giúp nhé.</p>
                  )}
                  <div className="two">
                    <button
                      onClick={() => {
                        openDay(letter.k, letter.id);
                      }}
                    >
                      Đọc cả ngày
                    </button>
                    <form method="dialog">
                      <button>Cất vào album</button>
                    </form>
                  </div>
                  <button
                    className="bare"
                    onClick={() => {
                      if (sure) onHide();
                      else setSure(true);
                    }}
                  >
                    {sure ? "Chạm lần nữa để ẩn lá này" : "Đừng gửi lại lá này"}
                  </button>
                </div>
              ) : (
                <p className="soft">Chạm để đọc nhanh hơn</p>
              )}
            </div>
          </>
        )}
      </div>
      <form method="dialog" className="letter-close">
        <button className="round" aria-label="Đóng thư">
          <Icon name="close" />
        </button>
      </form>
    </Dialog>
  );
}
