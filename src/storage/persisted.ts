import { useCallback, useState } from "react";

export function readSetting<T>(key: string, fallback: T): T {
  try {
    const text = localStorage.getItem(`sen-${key}`);
    return text === null ? fallback : (JSON.parse(text) as T);
  } catch {
    return fallback;
  }
}

export function writeSetting(key: string, value: unknown): void {
  try {
    localStorage.setItem(`sen-${key}`, JSON.stringify(value));
  } catch {
    // Trình duyệt chặn lưu trữ: app vẫn chạy, chỉ không nhớ được lần sau.
  }
}

export function usePersisted<T>(key: string, fallback: T): [T, (value: T) => void] {
  const [value, setValue] = useState(() => readSetting(key, fallback));
  const update = useCallback(
    (next: T) => {
      setValue(next);
      writeSetting(key, next);
    },
    [key],
  );
  return [value, update];
}
