/** Người trong cuộc trò chuyện: 0 là người kia, 1 là chủ máy. */
export type Who = 0 | 1;

export type Media = "photo" | "video" | "audio" | "sticker" | "file" | "share";

/** Tin nhắn như được lưu trên máy. */
export interface RawMessage {
  /** Thời điểm gửi, tính bằng mili giây. */
  t: number;
  f: Who;
  s?: string;
  /** Số giây gọi, 0 là cuộc gọi nhỡ. */
  call?: number;
  media?: Media;
}

/** Tin nhắn sau khi đánh số và gắn ngày. */
export interface Message extends RawMessage {
  /** Không đổi khi nhập lại cùng cuộc trò chuyện, nên hũ kỷ niệm vẫn tìm ra tin cũ. */
  id: string;
  /** Ngày theo giờ trên máy, dạng YYYY-MM-DD. */
  k: string;
}

export type SourceFormat = "json" | "html";

export interface Book {
  id: string;
  names: [string, string];
  /** Tên chủ máy ghi trong file, để lần nhập sau không lẫn hai người. Cuốn cũ chưa có. */
  owner?: string;
  format: SourceFormat;
  messages: RawMessage[];
}
