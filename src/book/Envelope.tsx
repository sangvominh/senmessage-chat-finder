interface EnvelopeProps {
  /** sealed: còn niêm phong. opening: đang bung ra. open: đã mở. */
  look: "sealed" | "opening" | "open";
}

/** Lá thư mỗi ngày. Chuyển động nằm trong letter.css. */
export default function Envelope({ look }: EnvelopeProps) {
  return (
    <svg className={`envelope ${look}`} viewBox="0 -96 240 264" aria-hidden="true">
      <rect width="240" height="164" rx="14" fill="#d9626a" />
      <g className="flap-up">
        <path d="M4 6Q0 0 8 0H232Q240 0 236 6L132 -84q-12 -10 -24 0z" fill="#c24d60" />
      </g>
      <g className="paper">
        <rect x="18" y="10" width="204" height="142" rx="8" fill="#fff1ec" />
        <path
          d="M40 40h96M40 62h150M40 84h120"
          stroke="#f2b9b4"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
      <path d="M0 14 120 104 240 14V150Q240 164 226 164H14Q0 164 0 150z" fill="#ff9dae" />
      <path d="M4 159 96 84M236 159 144 84" stroke="#f0808f" strokeWidth="3" />
      <g className="flap-down">
        <path d="M0 14Q0 0 14 0H226Q240 0 240 14L132 100q-12 9 -24 0z" fill="#ffc2cc" />
      </g>
      <g className="seal">
        <circle cx="120" cy="96" r="25" fill="#b3273f" />
        <path d="M120 111q-22-15-12-24 8-4 12 5 4-9 12-5 10 9-12 24z" fill="#ffc2cc" />
      </g>
    </svg>
  );
}
