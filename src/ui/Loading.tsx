import Envelope from "../book/Envelope";

export default function Loading() {
  return (
    <main className="waiting-screen" role="status">
      <Envelope look="sealed" />
      <p>Đang mở cuốn kỷ niệm</p>
    </main>
  );
}
