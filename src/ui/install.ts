import { useSyncExternalStore } from "react";

interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>;
}

const agent = navigator.userAgent;
export const isIos =
  /iPhone|iPad|iPod/.test(agent) || (agent.includes("Mac") && navigator.maxTouchPoints > 1);

/** Trình duyệt bên trong Messenger, Zalo... thường không lưu được lâu và không cài được app. */
export const isInAppBrowser = /FBAN|FBAV|FB_IAB|Instagram|Zalo|Line\//i.test(agent);

export const isInstalled =
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as { standalone?: boolean }).standalone === true;

let prompt: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const change = (next: InstallPrompt | null) => {
  prompt = next;
  listeners.forEach((l) => {
    l();
  });
};

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  change(e as InstallPrompt);
});
window.addEventListener("appinstalled", () => {
  change(null);
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** Hàm mở hộp cài đặt của Android, hoặc null khi trình duyệt không cho phép. */
export function useInstallPrompt(): (() => void) | null {
  const current = useSyncExternalStore(subscribe, () => prompt);
  if (!current) return null;
  return () => {
    void current.prompt();
    change(null);
  };
}
