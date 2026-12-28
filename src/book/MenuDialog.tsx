import { useState } from "react";
import Dialog from "../ui/Dialog";
import InstallButton from "../ui/InstallButton";
import { dailyReminder } from "../ui/reminder";
import { shareBackup } from "../storage/backup";

interface MenuDialogProps {
  hidden: number;
  onUnhide: () => void;
  onImport: () => void;
  onErase: () => Promise<void>;
  onClose: () => void;
}

export default function MenuDialog({
  hidden,
  onUnhide,
  onImport,
  onErase,
  onClose,
}: MenuDialogProps) {
  const [sure, setSure] = useState(false);
  const [backup, setBackup] = useState<"no" | "busy" | "failed">("no");
  return (
    <Dialog label="Tùy chọn" className="sheet" onClose={onClose}>
      <button className="main" onClick={onImport}>
        Nhập tin nhắn mới
      </button>
      <a className="btn" href={dailyReminder()} target="_blank" rel="noreferrer">
        Nhắc mình 8 giờ tối mỗi ngày
      </a>
      <button
        disabled={backup === "busy"}
        onClick={() => {
          setBackup("busy");
          shareBackup().then(
            () => {
              setBackup("no");
            },
            () => {
              setBackup("failed");
            },
          );
        }}
      >
        {backup === "busy" ? "Đang gói lại" : "Lưu bản dự phòng"}
      </button>
      {backup === "failed" && <p role="alert">Chưa lưu được. Hãy dọn bớt bộ nhớ rồi thử lại.</p>}
      {hidden > 0 && <button onClick={onUnhide}>Hiện lại {hidden} lá đã ẩn</button>}
      <InstallButton />
      <button
        className={sure ? "danger" : ""}
        onClick={() => {
          if (sure) void onErase();
          else setSure(true);
        }}
      >
        {sure ? "Chạm lần nữa để xoá hết" : "Xoá hết khỏi máy này"}
      </button>
      <form method="dialog">
        <button className="bare">Đóng</button>
      </form>
    </Dialog>
  );
}
