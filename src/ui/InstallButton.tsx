import { useState } from "react";
import Dialog from "./Dialog";
import Icon from "./Icon";
import { isInAppBrowser, isInstalled, isIos, useInstallPrompt } from "./install";

export default function InstallButton() {
  const install = useInstallPrompt();
  const [help, setHelp] = useState(false);

  if (isInAppBrowser) {
    return (
      <p className="soft">
        Hãy mở link này bằng {isIos ? "Safari" : "Chrome"} để lưu được lâu dài.
      </p>
    );
  }
  if (isInstalled || (!install && !isIos)) return null;
  return (
    <>
      <button
        onClick={() => {
          if (install) install();
          else setHelp(true);
        }}
      >
        <Icon name="phone" />
        Thêm vào màn hình chính
      </button>
      {help && (
        <Dialog
          label="Thêm vào màn hình chính"
          className="sheet"
          onClose={() => {
            setHelp(false);
          }}
        >
          <h2>Thêm vào màn hình chính</h2>
          <ol className="steps">
            <li>
              Bấm nút Chia sẻ <Icon name="share" /> của Safari
            </li>
            <li>Chọn “Thêm vào MH chính”</li>
            <li>Mở SenMessage từ màn hình chính rồi nhập tin nhắn ở đó</li>
          </ol>
          <form method="dialog">
            <button className="main">Đã hiểu</button>
          </form>
        </Dialog>
      )}
    </>
  );
}
