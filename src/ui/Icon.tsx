const PATHS = {
  today: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  flag: "M6 3v18M6 5h12l-3 4 3 4H6",
  recap: "M5 20v-7M12 20V4M19 20V9",
  guess: "M9 9a3 3 0 1 1 4 3q-1 .6-1 2M12 18v.1M12 2a10 10 0 1 0 .1 0",
  jar: "M8 3h8v3H8zM8 6q-3 2-3 5v8q0 2 2 2h10q2 0 2-2v-8q0-3-3-5",
  check: "M4 12l5 5L20 6",
  letter: "M3 6h18v13H3zM3 7l9 7 9-7",
  search: "M11 4a7 7 0 1 0 .1 0M16 16l5 5",
  chat: "M4 5h16v11H10l-5 4v-4H4z",
  clock: "M12 3a9 9 0 1 0 .1 0M12 7v5l3 2",
  file: "M6 3h8l4 4v14H6zM14 3v5h4",
  out: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
  bell: "M6 17V11a6 6 0 0 1 12 0v6l2 1H4zM10 21h4",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  album: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  more: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
  menu: "M5 12h.1M12 12h.1M19 12h.1",
  share: "M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2",
  phone: "M7 2h10v20H7zM11 18h2",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
