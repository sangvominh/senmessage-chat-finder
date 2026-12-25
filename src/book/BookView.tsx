import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { Book, Message } from "../model";
import { usePersisted } from "../storage/persisted";
import { addDays, startOfToday } from "../utils/dates";
import Icon, { type IconName } from "../ui/Icon";
import { indexBook, pastDays, recapYears } from "./analysis";
import { BookContext, type JarNote } from "./context";
import DayDialog, { type OpenDay } from "./DayDialog";
import GuessSection from "./GuessSection";
import JarSection from "./JarSection";
import LettersSection from "./LettersSection";
import MenuDialog from "./MenuDialog";
import PromisesSection from "./PromisesSection";
import RecapSection from "./RecapSection";
import SearchSection from "./SearchSection";
import Sky from "./Sky";
import Story from "./Story";
import TimelineSection from "./TimelineSection";
import TodaySection from "./TodaySection";

const TABS: [string, string, IconName][] = [
  ["hom-nay", "Hôm nay", "today"],
  ["tong-ket", "Recap", "recap"],
  ["doan", "Đoán", "guess"],
  ["hu", "Hũ", "jar"],
  ["dong-thoi-gian", "Mốc", "flag"],
];
/** Mở từ trang Hôm nay, nên thanh dưới vẫn sáng ở Hôm nay. */
const EXTRA = ["loi-hua", "thu", "tim-lai"];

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

interface BookViewProps {
  book: Book;
  demo: boolean;
  /** Mở recap ngay, dành cho lúc vừa nhập xong. */
  autoPlay: boolean;
  onImport: () => void;
  onErase: () => Promise<void>;
}

export default function BookView({ book, demo, autoPlay, onImport, onErase }: BookViewProps) {
  const section = useSection();
  const [today] = useState(startOfToday);
  const [offset, setOffset] = useState(0);
  const [day, setDay] = useState<OpenDay | null>(null);
  const [menu, setMenu] = useState(false);
  const [jar, setJar] = usePersisted<JarNote[]>(`${book.id}-hu`, []);
  const index = useMemo(() => indexBook(book.messages), [book]);
  const years = useMemo(() => recapYears(index), [index]);
  const [playing, setPlaying] = useState<string | null>(autoPlay ? (years[0] ?? null) : null);

  const date = useMemo(() => addDays(today, offset), [today, offset]);
  const past = useMemo(() => pastDays(index, date), [index, date]);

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
    () => ({ bookId: book.id, names: book.names, index, today, jar, setJar, toggleJar, openDay }),
    [book, index, today, jar, setJar, toggleJar, openDay],
  );

  return (
    <BookContext.Provider value={context}>
      {section === "hom-nay" && (
        <Sky past={past}>
          <h1>
            {book.names[0]} × {book.names[1]}
          </h1>
          <p>Mỗi ngôi sao là một ngày</p>
          {years[0] && (
            <button
              className="play"
              onClick={() => {
                setPlaying(years[0] ?? null);
              }}
            >
              ▶ Recap {years[0]}
            </button>
          )}
        </Sky>
      )}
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
                id === section || (id === "hom-nay" && EXTRA.includes(section)) ? "page" : undefined
              }
            >
              <Icon name={icon} />
              {label}
            </a>
          ))}
        </div>
      </nav>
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
