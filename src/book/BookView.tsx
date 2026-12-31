import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { Book, Message } from "../model";
import { usePersisted } from "../storage/persisted";
import { addDays, dayKey, startOfToday } from "../utils/dates";
import { dailyReminder } from "../ui/reminder";
import Icon, { type IconName } from "../ui/Icon";
import { indexBook, pastDays, recapYears } from "./analysis";
import { BookContext, type JarNote } from "./context";
import AlbumSection from "./AlbumSection";
import DayDialog, { type OpenDay } from "./DayDialog";
import Envelope from "./Envelope";
import GuessSection from "./GuessSection";
import JarSection from "./JarSection";
import LetterDialog from "./LetterDialog";
import LettersSection from "./LettersSection";
import MenuDialog from "./MenuDialog";
import {
  findMoments,
  howLongAgo,
  letterFor,
  reopen,
  type Moment,
  type OpenedLetter,
} from "./moments";
import MoreSection from "./MoreSection";
import PromisesSection from "./PromisesSection";
import RecapSection from "./RecapSection";
import SearchSection from "./SearchSection";
import Sky from "./Sky";
import Story from "./Story";
import TimelineSection from "./TimelineSection";
import TodaySection from "./TodaySection";

const TABS: [string, string, IconName][] = [
  ["hom-nay", "Hôm nay", "letter"],
  ["album", "Album", "album"],
  ["tong-ket", "Recap", "recap"],
  ["them", "Thêm", "more"],
];
/** Mở từ trang Thêm, nên thanh dưới vẫn sáng ở Thêm. */
const EXTRA = ["dong-thoi-gian", "doan", "hu", "loi-hua", "thu", "tim-lai"];

const subscribeHash = (change: () => void) => {
  window.addEventListener("hashchange", change);
  return () => {
    window.removeEventListener("hashchange", change);
  };
};

function useSection(): string {
  const hash = useSyncExternalStore(subscribeHash, () => location.hash.slice(1));
  return EXTRA.includes(hash) || TABS.some(([id]) => id === hash) ? hash : "hom-nay";
}

/** App nằm sẵn trên điện thoại nhiều ngày liền, nên phải tự nhận ra đã sang ngày mới. */
function useToday(): Date {
  const [today, setToday] = useState(startOfToday);
  useEffect(() => {
    const check = () => {
      setToday((old) => {
        const now = startOfToday();
        return now.getTime() === old.getTime() ? old : now;
      });
    };
    const timer = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return today;
}

/** Hé lộ một chút để người ta tò mò, nhưng chưa nói hôm đó có chuyện gì. */
function skyLine(letter: Moment | undefined, date: Date, when: "Hôm nay" | "Ngày mai"): string {
  if (!letter) return "Cần thêm vài đoạn chat dài hơn để có thư";
  const ago = howLongAgo(letter.k, date);
  if (ago.startsWith("Đúng")) return when === "Hôm nay" ? ago : `Ngày mai: ${ago.toLowerCase()}`;
  return `${when} có lá thư từ ${ago}`;
}

interface BookViewProps {
  book: Book;
  demo: boolean;
  onImport: () => void;
  onErase: () => Promise<void>;
}

export default function BookView({ book, demo, onImport, onErase }: BookViewProps) {
  const section = useSection();
  const realToday = useToday();
  /** Bản xem thử cho mở luôn lá của những ngày sau. */
  const [skipped, setSkipped] = useState(0);
  const today = useMemo(() => addDays(realToday, skipped), [realToday, skipped]);
  const [offset, setOffset] = useState(0);
  const [day, setDay] = useState<OpenDay | null>(null);
  const [reminded, setReminded] = usePersisted("da-nhac", false);
  const [menu, setMenu] = useState(false);
  const [jar, setJar] = usePersisted<JarNote[]>(`${book.id}-hu`, []);
  const index = useMemo(() => indexBook(book.messages), [book]);
  const years = useMemo(() => recapYears(index), [index]);
  const [playing, setPlaying] = useState<string | null>(null);

  const date = useMemo(() => addDays(today, offset), [today, offset]);
  const past = useMemo(() => pastDays(index, date), [index, date]);

  const [hiddenIds, setHiddenIds] = usePersisted<string[]>(`${book.id}-an`, []);
  const everyMoment = useMemo(() => findMoments(index), [index]);
  const moments = useMemo(() => {
    const hidden = new Set(hiddenIds);
    return everyMoment.filter((m) => !hidden.has(m.id));
  }, [everyMoment, hiddenIds]);
  const [saved, setSaved] = usePersisted<OpenedLetter[]>(`${book.id}-la-thu`, []);
  const [tried, setTried] = useState<OpenedLetter[]>([]);
  const opened = useMemo(
    () => (demo ? tried : saved).filter((o) => !hiddenIds.includes(o.id)),
    [demo, tried, saved, hiddenIds],
  );
  const [reading, setReading] = useState<{ letter: Moment; first: boolean } | null>(null);
  const todayKey = dayKey(today);
  const record = opened.find((o) => o.on === todayKey);
  const letter = useMemo(
    () =>
      (record && reopen(index, moments, record)) ??
      letterFor(
        moments,
        today,
        opened.filter((o) => o !== record),
      ),
    [index, moments, today, opened, record],
  );
  const tomorrow = useMemo(() => addDays(today, 1), [today]);
  const nextLetter = useMemo(
    () => (record ? letterFor(moments, tomorrow, opened) : undefined),
    [moments, tomorrow, opened, record],
  );
  const openLetter = () => {
    if (!letter) return;
    setReading({ letter, first: !record });
    if (record?.id === letter.id) return;
    const mine = { on: todayKey, id: letter.id, size: letter.messages.length };
    (demo ? setTried : setSaved)([mine, ...opened.filter((o) => o.on !== todayKey)]);
  };

  useEffect(() => {
    document.documentElement.dataset.section = section;
    window.scrollTo(0, 0);
    return () => {
      delete document.documentElement.dataset.section;
    };
  }, [section]);

  const openDay = useCallback((k: string, messageId?: string) => {
    setDay({ k, messageId });
  }, []);
  const toggleJar = useCallback(
    (m: Message) => {
      setJar(
        jar.some((j) => j.id === m.id)
          ? jar.filter((j) => j.id !== m.id)
          : [{ id: m.id, note: "" }, ...jar],
      );
    },
    [jar, setJar],
  );

  const context = useMemo(
    () => ({
      bookId: book.id,
      names: book.names,
      demo,
      index,
      today,
      jar,
      setJar,
      toggleJar,
      openDay,
    }),
    [book, demo, index, today, jar, setJar, toggleJar, openDay],
  );

  return (
    <BookContext.Provider value={context}>
      {section === "hom-nay" && (
        <Sky
          opened={opened}
          letter={
            letter ? (
              <button className={record ? "daily read" : "daily waiting"} onClick={openLetter}>
                <Envelope look={record ? "open" : "sealed"} />
                <b>{record ? "Đọc lại" : "Mở thư hôm nay"}</b>
              </button>
            ) : undefined
          }
        >
          <h1>
            {book.names[0]} × {book.names[1]}
          </h1>
          <p>
            {record ? skyLine(nextLetter, tomorrow, "Ngày mai") : skyLine(letter, today, "Hôm nay")}
          </p>
          {!demo && record && !reminded && (
            <a
              className="btn tomorrow"
              href={dailyReminder()}
              target="_blank"
              rel="noreferrer"
              onClick={() => {
                setReminded(true);
              }}
            >
              <Icon name="bell" />
              Nhắc mình mỗi tối
            </a>
          )}
          {demo && record && (
            <button
              className="tomorrow"
              onClick={() => {
                setSkipped(skipped + 1);
              }}
            >
              Thử lá ngày mai
            </button>
          )}
        </Sky>
      )}
      {demo && <p className="sample pinned">Tin nhắn mẫu</p>}
      {demo ? (
        <button className="corner use-own" onClick={onImport}>
          Dùng tin của bạn
        </button>
      ) : (
        section === "hom-nay" && (
          <button
            className="corner round"
            aria-label="Tùy chọn"
            onClick={() => {
              setMenu(true);
            }}
          >
            <Icon name="menu" />
          </button>
        )
      )}
      <main className="book">
        {section === "hom-nay" && (
          <TodaySection
            date={date}
            past={past}
            onStep={(n) => {
              setOffset(offset + n);
            }}
          />
        )}
        {section === "album" && (
          <AlbumSection
            opened={opened}
            moments={moments}
            onRead={(l) => {
              setReading({ letter: l, first: false });
            }}
          />
        )}
        {section === "them" && <MoreSection />}
        {section === "tong-ket" && <RecapSection years={years} onPlay={setPlaying} />}
        {section === "doan" && <GuessSection />}
        {section === "hu" && <JarSection />}
        {section === "dong-thoi-gian" && <TimelineSection />}
        {section === "loi-hua" && <PromisesSection />}
        {section === "thu" && <LettersSection />}
        {section === "tim-lai" && <SearchSection />}
      </main>
      <nav className="tabs" aria-label="Các phần">
        <div>
          {TABS.map(([id, label, icon]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={
                id === section || (id === "them" && EXTRA.includes(section)) ? "page" : undefined
              }
            >
              <Icon name={icon} />
              {label}
            </a>
          ))}
        </div>
      </nav>
      {reading && (
        <LetterDialog
          {...reading}
          onHide={() => {
            setHiddenIds([...hiddenIds, reading.letter.id]);
            setReading(null);
          }}
          onClose={() => {
            setReading(null);
          }}
        />
      )}
      {day && (
        <DayDialog
          day={day}
          onClose={() => {
            setDay(null);
          }}
        />
      )}
      {playing && (
        <Story
          year={playing}
          onClose={() => {
            setPlaying(null);
          }}
        />
      )}
      {menu && (
        <MenuDialog
          hidden={hiddenIds.length}
          onUnhide={() => {
            setHiddenIds([]);
          }}
          onImport={onImport}
          onErase={onErase}
          onClose={() => {
            setMenu(false);
          }}
        />
      )}
    </BookContext.Provider>
  );
}
