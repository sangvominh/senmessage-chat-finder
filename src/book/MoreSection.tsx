import type { CSSProperties } from "react";
import Icon, { type IconName } from "../ui/Icon";

const PLACES: [string, string, IconName, string, string][] = [
  ["dong-thoi-gian", "Mốc", "flag", "#ff7a4f", "#2b0f1d"],
  ["doan", "Đoán", "guess", "#ffdf3d", "#2b0f1d"],
  ["hu", "Hũ", "jar", "#ff8fb0", "#2b0f1d"],
  ["loi-hua", "Lời hứa", "check", "#fff1ec", "#2b0f1d"],
  ["thu", "Thư tương lai", "letter", "#2f3cff", "#fff"],
  ["tim-lai", "Tìm", "search", "#5fe0b7", "#2b0f1d"],
];

export default function MoreSection() {
  return (
    <section>
      <h2>Thêm</h2>
      <nav className="tiles" aria-label="Các phần khác">
        {PLACES.map(([id, label, icon, background, color]) => (
          <a key={id} href={`#${id}`} style={{ background, color } as CSSProperties}>
            <Icon name={icon} />
            {label}
          </a>
        ))}
      </nav>
    </section>
  );
}
