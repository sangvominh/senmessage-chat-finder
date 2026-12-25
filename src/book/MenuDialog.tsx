import { useState } from "react";
import Dialog from "../ui/Dialog";
import InstallButton from "../ui/InstallButton";

interface MenuDialogProps {
  onImport: () => void;
  onErase: () => Promise<void>;
  onClose: () => void;
}

export default function MenuDialog({ onImport, onErase, onClose }: MenuDialogProps) {
  const [sure, setSure] = useState(false);
  return (
    <Dialog label="Tùy chọn" className="sheet" onClose={onClose}>
      <button className="main" onClick={onImport}>
        Nhập tin nhắn mới
      </button>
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
