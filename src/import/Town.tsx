interface TownProps {
  mail: readonly [number, number];
  messenger?: boolean;
}

/** Thị trấn lúc hoàng hôn. Lá thư bay từ điện thoại về nhà theo từng bước nhập. */
export default function Town({ mail: [x, y], messenger }: TownProps) {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <g fill="#ffe28a">
        <circle cx="40" cy="-30" r="1.4" />
        <circle cx="150" cy="-62" r="1.7" />
        <circle cx="270" cy="-34" r="1.2" />
        <circle cx="370" cy="-70" r="1.5" />
        <circle cx="-90" cy="40" r="1.6" />
        <circle cx="-210" cy="90" r="1.3" />
        <circle cx="500" cy="60" r="1.6" />
        <circle cx="620" cy="24" r="1.3" />
        <circle cx="60" cy="50" r="1.6" />
        <circle cx="118" cy="26" r="1.2" />
        <circle cx="176" cy="58" r="1.4" />
        <circle cx="238" cy="22" r="1.8" />
        <circle cx="292" cy="52" r="1.2" />
        <circle cx="352" cy="30" r="1.6" />
        <circle cx="328" cy="88" r="1.1" />
        <circle cx="84" cy="94" r="1.1" />
      </g>
      <g id="town">
        <path
          fill="#b64c60"
          d="M0 232h26v-22h28v30h22v-42h24v30h34v-20h26v34h34v-14h38v18h30v-30h28v16h34v-34h24v32h52v80H0z"
        />
        <path fill="#7d2c47" d="M0 252h44v-24h30v18h44v-10h26v20h160v-16h34v-20h30v26h32v60H0z" />
      </g>
      <use href="#town" x="-400" />
      <use href="#town" x="400" />
      <use href="#town" x="-800" />
      <use href="#town" x="800" />
      <path
        d="M62 196Q130 60 212 108T338 214"
        fill="none"
        stroke="#fff1ec"
        strokeWidth="2.5"
        strokeDasharray="1 9"
        strokeLinecap="round"
        opacity=".75"
      />
      <path fill="#2b0f1d" d="M-2000 280h4400v60H-2000z" />
      <g>
        <rect x="36" y="194" width="52" height="92" rx="10" fill="#2b0f1d" />
        <rect x="41" y="203" width="42" height="72" rx="4" fill="#ff9dae" />
        {messenger ? (
          <path
            d="M62 224c-7 0-12 5-12 11 0 4 2 7 5 9v5l5-3h2c7 0 12-5 12-11s-5-11-12-11z"
            fill="none"
            stroke="#2b0f1d"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ) : (
          <>
            <rect
              x="51"
              y="225"
              width="22"
              height="22"
              rx="7"
              fill="none"
              stroke="#2b0f1d"
              strokeWidth="3"
            />
            <circle cx="62" cy="236" r="5" fill="none" stroke="#2b0f1d" strokeWidth="3" />
            <circle cx="68.500" cy="229.500" r="1.600" fill="#2b0f1d" />
          </>
        )}
      </g>
      <g>
        <path fill="#2b0f1d" d="M300 284v-44l38-32 38 32v44z" />
        <path fill="#431a2d" d="M338 208l38 32v40h-38z" />
        <path fill="#ffe28a" d="M314 246h16v16h-16zM346 246h16v16h-16z" />
        <path d="M322 246v16M314 254h16M354 246v16M346 254h16" stroke="#2b0f1d" strokeWidth="2" />
      </g>
      <g className="mail" style={{ transform: `translate(${x}px, ${y}px)` }}>
        <g transform="rotate(-8)">
          <rect x="-30" y="-20" width="60" height="41" rx="5" fill="#fff1ec" />
          <path d="M-30 17L-6 0M30 17L6 0" stroke="#e2b6bd" strokeWidth="2" />
          <path d="M-29-17L0 6 29-17Q28-20 25-20H-25Q-28-20-29-17z" fill="#ffd3d0" />
          <path d="M0 11q-11-7-8-13 4-5 8 0 4-5 8 0 3 6-8 13z" fill="#e2495f" />
        </g>
      </g>
    </svg>
  );
}
