import { useEffect, useMemo, useState } from "react";
import BookView from "./book/BookView";
import { demoBook } from "./demo/demo-book";
import ImportFlow from "./import/ImportFlow";
import type { Book } from "./model";
import { clearEverything, loadBook } from "./storage/book-store";
import Loading from "./ui/Loading";

type Screen = "loading" | "import" | "book" | "demo";

export default function App() {
  const [screen, setScreen] = useState<Screen>("loading");
  const [book, setBook] = useState<Book | null>(null);
  const demo = useMemo(() => (screen === "demo" ? demoBook() : null), [screen]);

  useEffect(() => {
    // Trình duyệt chặn lưu trữ thì vẫn vào được để xem thử.
    loadBook()
      .catch(() => null)
      .then((saved) => {
        // Để màn hình chờ kịp hiện ra, vì đọc cuốn dài sẽ chiếm máy một lúc.
        requestAnimationFrame(() => {
          setTimeout(() => {
            setBook(saved);
            setScreen(saved ? "book" : "import");
          });
        });
      })
      .catch(console.error);
  }, []);

  const showImport = () => {
    history.replaceState(null, "", location.pathname + location.search);
    setScreen("import");
  };

  if (screen === "loading") return <Loading />;

  if (screen === "import" || (screen === "book" && !book)) {
    return (
      <ImportFlow
        current={book}
        onDone={(saved) => {
          setBook(saved);
          setScreen("book");
        }}
        onDemo={() => {
          setScreen("demo");
        }}
        onCancel={
          book
            ? () => {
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
      onImport={showImport}
      onErase={async () => {
        await clearEverything();
        setBook(null);
        showImport();
      }}
    />
  );
}
