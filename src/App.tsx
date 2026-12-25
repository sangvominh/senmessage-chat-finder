import { useEffect, useMemo, useState } from "react";
import BookView from "./book/BookView";
import { demoBook } from "./demo/demo-book";
import ImportFlow from "./import/ImportFlow";
import type { Book } from "./model";
import { clearEverything, loadBook } from "./storage/book-store";

type Screen = "loading" | "import" | "book" | "demo";

export default function App() {
  const [screen, setScreen] = useState<Screen>("loading");
  const [book, setBook] = useState<Book | null>(null);
  const [fresh, setFresh] = useState(false);
  const demo = useMemo(() => (screen === "demo" ? demoBook() : null), [screen]);

  useEffect(() => {
    // Trình duyệt chặn lưu trữ thì vẫn vào được để xem thử.
    loadBook()
      .catch(() => null)
      .then((saved) => {
        setBook(saved);
        setScreen(saved ? "book" : "import");
      })
      .catch(console.error);
  }, []);

  const showImport = () => {
    history.replaceState(null, "", location.pathname + location.search);
    setScreen("import");
  };

  if (screen === "loading") return null;

  if (screen === "import" || (screen === "book" && !book)) {
    return (
      <ImportFlow
        current={book}
        onDone={(saved) => {
          setBook(saved);
          setFresh(true);
          setScreen("book");
        }}
        onDemo={() => {
          setScreen("demo");
        }}
        onCancel={
          book
            ? () => {
                setFresh(false);
                setScreen("book");
              }
            : undefined
        }
      />
    );
  }

  const shown = demo ?? book;
  if (!shown) return null;
  return (
    <BookView
      key={screen}
      book={shown}
      demo={screen === "demo"}
      autoPlay={screen === "demo" || fresh}
      onImport={showImport}
      onErase={async () => {
        await clearEverything();
        setBook(null);
        showImport();
      }}
    />
  );
}
