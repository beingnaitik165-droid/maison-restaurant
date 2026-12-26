import { getImageProps } from "next/image";
import { memo } from "react";
import { textures } from "@/lib/photos";
import { TABLES } from "@/lib/reservations/layout";

/* Textures go through the same image optimiser as every photograph. */
const optimised = (src: string) => getImageProps({ src, alt: "", width: 640, height: 420, quality: 75 }).props.src;
const WALNUT = optimised(textures.walnutFloor);
const MARBLE = optimised(textures.blackMarble);

const WALL = "#2a2520";
const BRASS = "#c9a96a";

/** Everything on the plan that cannot be booked: floors, walls, windows, kitchen, bar, plants. */
export const PlanArchitecture = memo(function PlanArchitecture() {
  return (
    <>
      <defs>
        <clipPath id="inside">
          <rect x="40" y="40" width="1520" height="920" />
        </clipPath>
        <pattern id="walnut" width="420" height="262" patternUnits="userSpaceOnUse">
          <rect width="420" height="262" fill="#3a2616" />
          <image href={WALNUT} width="421" height="263" preserveAspectRatio="xMidYMid slice" />
        </pattern>
        <pattern id="marble" width="300" height="400" patternUnits="userSpaceOnUse">
          <rect width="300" height="400" fill="#161412" />
          <image href={MARBLE} width="301" height="401" preserveAspectRatio="xMidYMid slice" opacity="0.8" />
        </pattern>
        <pattern id="tiles" width="34" height="34" patternUnits="userSpaceOnUse">
          <rect width="34" height="34" fill="#26241f" />
          <path d="M34 0H0V34" fill="none" stroke="#151310" strokeWidth="1.5" />
        </pattern>
        <radialGradient id="lamp">
          <stop offset="0" stopColor="#ffdca0" stopOpacity="0.5" />
          <stop offset="0.45" stopColor="#ffc877" stopOpacity="0.17" />
          <stop offset="1" stopColor="#ffb85c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="shadow">
          <stop offset="0.5" stopColor="#000" stopOpacity="0.6" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="linen" cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#fbf6ea" />
          <stop offset="0.7" stopColor="#e6dcc7" />
          <stop offset="1" stopColor="#c6b99f" />
        </radialGradient>
        <linearGradient id="velvet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b2a3a" />
          <stop offset="1" stopColor="#4a121c" />
        </linearGradient>
        <linearGradient id="moonlight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9db7d8" stopOpacity="0.28" />
          <stop offset="1" stopColor="#9db7d8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="counter" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
        <g id="plant">
          <circle r="34" fill="url(#shadow)" cx="5" cy="8" />
          <circle r="15" fill="#3b2a1c" stroke="#6d5233" strokeWidth="3" />
          {Array.from({ length: 11 }, (_, i) => (
            <path
              key={i}
              d="M0 0C9 -9 11 -23 0 -34C-11 -23 -9 -9 0 0Z"
              transform={`rotate(${i * 32.7 + (i % 3) * 5}) scale(${0.78 + (i % 4) * 0.09})`}
              fill={["#3d5a37", "#2d472b", "#4d6b41"][i % 3]}
              stroke="#1d2e1c"
              strokeWidth="0.8"
            />
          ))}
        </g>
      </defs>

      {/* Building shadow and floors */}
      <rect x="18" y="18" width="1564" height="964" rx="4" fill={WALL} />
      <rect x="40" y="40" width="1520" height="920" fill="url(#walnut)" />
      <rect x="40" y="40" width="345" height="290" fill="url(#tiles)" />
      <rect x="40" y="735" width="345" height="225" fill="url(#marble)" />
      <rect x="1180" y="505" width="380" height="455" fill="#3b1119" opacity="0.72" />
      <rect x="1200" y="525" width="340" height="415" fill="none" stroke={BRASS} strokeOpacity="0.45" strokeWidth="2" />

      {/* Rug beneath the main dining room */}
      <rect x="430" y="262" width="700" height="368" rx="3" fill="#431019" opacity="0.8" />
      <rect x="442" y="274" width="676" height="344" fill="none" stroke={BRASS} strokeOpacity="0.5" strokeWidth="2" />
      <rect x="450" y="282" width="660" height="328" fill="none" stroke={BRASS} strokeOpacity="0.22" />

      {/* Evening: the room is dark, then each table is lit from above */}
      <rect x="40" y="40" width="1520" height="920" fill="#0b0a09" opacity="0.46" />
      <g clipPath="url(#inside)">
      {TABLES.map((table) => (
        <circle key={table.id} cx={table.x} cy={table.y} r={Math.max(...table.size) * 0.5 + 105} fill="url(#lamp)" />
      ))}
      <ellipse cx="135" cy="530" rx="170" ry="210" fill="url(#lamp)" />
      <ellipse cx="210" cy="850" rx="190" ry="130" fill="url(#lamp)" />
      <ellipse cx="210" cy="180" rx="210" ry="160" fill="url(#lamp)" opacity="0.7" />
      </g>

      {/* Tall windows along the street */}
      <path d="M420 40H1140L1105 235H455Z" fill="url(#moonlight)" />
      {[430, 610, 790, 970].map((x) => (
        <g key={x}>
          <rect x={x} y="16" width="160" height="26" fill="#0d1622" />
          <rect x={x} y="23" width="160" height="5" fill="#a9c4e4" opacity="0.75" />
          <rect x={x} y="32" width="160" height="3" fill="#a9c4e4" opacity="0.4" />
          <path d={`M${x + 80} 16V42`} stroke={WALL} strokeWidth="4" />
        </g>
      ))}

      {/* Inner walls */}
      <g fill={WALL} stroke="#4a4138" strokeWidth="1.5">
        <rect x="385" y="40" width="16" height="306" />
        <rect x="40" y="330" width="240" height="16" />
        <rect x="350" y="330" width="51" height="16" />
        <rect x="40" y="719" width="361" height="16" />
        <rect x="385" y="719" width="16" height="66" />
        <rect x="385" y="905" width="16" height="55" />
        <rect x="1164" y="489" width="396" height="16" />
        <rect x="1164" y="489" width="16" height="150" />
        <rect x="1164" y="775" width="16" height="185" />
        <rect x="1164" y="40" width="12" height="150" />
        <rect x="1164" y="300" width="12" height="125" />
      </g>
      {/* Screens between the alcoves */}
      <g stroke={BRASS} strokeWidth="4" strokeDasharray="3 6" opacity="0.75">
        <path d="M1377 48V205M1377 285V425" />
      </g>

      {/* Doors */}
      <g fill="none" stroke={BRASS} strokeWidth="2.5" opacity="0.85">
        <path d="M150 971H270" stroke="#0b0a09" strokeWidth="24" />
        <path d="M150 960V900A60 60 0 0 1 210 960M270 960V900A60 60 0 0 0 210 960" />
        <path d="M1172 639H1240A68 68 0 0 1 1172 707M1172 775H1240A68 68 0 0 0 1172 707" />
        <path d="M280 338V270A70 70 0 0 1 350 338" />
      </g>

      {/* Kitchen: ranges, prep island, the pass */}
      <g>
        <rect x="52" y="52" width="320" height="50" fill="#4b4a47" stroke="#6b6963" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${92 + i * 52} 77)`} fill="none" stroke="#1a1917" strokeWidth="3">
            <circle r="17" />
            <circle r="9" />
          </g>
        ))}
        <rect x="296" y="60" width="66" height="34" rx="3" fill="#2b2a28" stroke="#77746d" />
        <rect x="52" y="112" width="44" height="205" fill="#454441" stroke="#6b6963" />
        <rect x="150" y="165" width="180" height="70" rx="2" fill="#5a5854" stroke="#85827a" />
        <rect x="162" y="178" width="52" height="40" rx="2" fill="#7a5533" />
        <circle cx="250" cy="200" r="14" fill="#a9a59b" />
        <circle cx="290" cy="200" r="14" fill="#a9a59b" />
      </g>

      {/* Bar */}
      <g>
        <rect x="44" y="360" width="34" height="345" fill="#2c1c10" stroke="#5a3d22" />
        {Array.from({ length: 24 }, (_, i) => (
          <circle key={i} cx={i % 2 ? 54 : 67} cy={374 + i * 13.8} r="5" fill={["#b9772f", "#31513a", "#d9c08a", "#6d1f2c"][i % 4]} opacity="0.95" />
        ))}
        <rect x="112" y="372" width="74" height="330" rx="6" fill="#000" opacity="0.45" />
        <rect x="106" y="364" width="74" height="330" rx="6" fill="url(#marble)" stroke={BRASS} strokeWidth="2.5" />
        <rect x="106" y="364" width="74" height="330" rx="6" fill="url(#counter)" />
        {Array.from({ length: 6 }, (_, i) => (
          <g key={i} transform={`translate(208 ${392 + i * 55})`}>
            <circle r="19" cx="3" cy="4" fill="url(#shadow)" />
            <circle r="15" fill="url(#velvet)" stroke={BRASS} strokeWidth="2" />
          </g>
        ))}
      </g>

      {/* Reception */}
      <g>
        <rect x="70" y="775" width="140" height="44" rx="22" fill="#000" opacity="0.4" transform="translate(5 7)" />
        <rect x="70" y="775" width="140" height="44" rx="22" fill="#4a2e1a" stroke={BRASS} strokeWidth="2" />
        <circle cx="105" cy="797" r="9" fill="#ffe2ac" />
        <rect x="140" y="786" width="40" height="22" rx="2" fill="#efe6d3" />
      </g>

      {/* Low planters separate the family tables */}
      <g fill="#2f1f12" stroke="#5a3d22" strokeWidth="2">
        <rect x="430" y="668" width="220" height="24" rx="3" />
        <rect x="910" y="668" width="220" height="24" rx="3" />
      </g>
      {[455, 510, 565, 620, 935, 990, 1045, 1100].map((x) => (
        <use key={x} href="#plant" transform={`translate(${x} 680) scale(0.62)`} />
      ))}
      {(
        [
          [430, 230, 0.8], [1130, 232, 0.8], [350, 930, 0.85], [75, 930, 0.9], [1530, 455, 0.8],
          [1205, 455, 0.75], [1525, 925, 0.9], [1215, 925, 0.8], [432, 930, 0.8], [1132, 930, 0.8], [350, 690, 0.7],
        ] as const
      ).map(([x, y, scale]) => (
        <use key={`${x}-${y}`} href="#plant" transform={`translate(${x} ${y}) scale(${scale})`} />
      ))}

      {/* Room names */}
      <g className="plan-label" fill="#f6f1e7">
        <text x="642" y="245">Window side</text>
        <text x="668" y="444">Main dining room</text>
        <text x="1378" y="252">The Alcoves</text>
        <text x="652" y="945">Family tables</text>
        <text x="1378" y="550">Private dining</text>
        <text x="208" y="282">Kitchen</text>
        <text x="300" y="380">The Bar</text>
        <text x="265" y="850">Entrance</text>
      </g>
    </>
  );
});
