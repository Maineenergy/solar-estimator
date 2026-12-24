/** Drawings for the "What could change your price" page. All original, all inline SVG. */

import { ReactNode } from 'react';

const NAVY = '#1E3A5F';
const ORANGE = '#F97316';

/** Fixed variation, so a drawing looks natural but is the same on every load */
const vary = (a: number, b: number, count: number) => (a * 7 + b * 13 + ((a * b) % 5)) % count;

/**
 * Card drawings share one 320 x 200 canvas. Cards crop it to 4:3 on phones and 16:9 on
 * bigger screens, so anything that matters stays inside x 30 to 290 and y 22 to 178.
 */
function CardPicture({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} className="block h-full w-full">
      {children}
    </svg>
  );
}

function Pill({ x, width, fill, children }: { x: number; width: number; fill: string; children: string }) {
  return (
    <g>
      <rect x={x} y="25" width={width} height="29" rx="14.5" fill={fill} />
      <text x={x + width / 2} y="45.5" textAnchor="middle" fontSize="19" fontWeight="700" fill="#fff">{children}</text>
    </g>
  );
}

/** One roof from above: a blurry satellite photo on the left, the real thing on the right */
export function SatellitePicture() {
  const cell = 20;
  const pixels = [];
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 8; col++) {
      const onRoof = col >= 3 && row >= 3 && row < 9;
      const shades = onRoof
        ? row < 6 ? ['#8593A3', '#7C8A9B', '#909DAC'] : ['#68788A', '#5F6F82', '#738294']
        : ['#92B982', '#86AE77', '#9DC18E', '#7DA56F'];
      pixels.push(
        <rect key={`${row}-${col}`} x={col * cell} y={row * cell - 10} width={cell + 0.5} height={cell + 0.5} fill={shades[vary(row, col, shades.length)]} />
      );
    }
  }
  return (
    <CardPicture label="The same roof twice: blurry in a satellite photo, and up close with a chimney, a vent and tree shade the photo missed">
      <defs>
        <clipPath id="pc-roof"><rect x="160" y="50" width="104" height="120" /></clipPath>
      </defs>
      <rect width="320" height="200" fill="#86BB72" />
      {pixels}

      {/* The real roof */}
      <rect x="160" y="56" width="110" height="121" fill="#5E9150" />
      <rect x="160" y="50" width="104" height="60" fill="#74879B" />
      <rect x="160" y="110" width="104" height="60" fill="#53667B" />
      <g stroke={NAVY} strokeOpacity="0.22" strokeWidth="1.5">
        {[62, 74, 86, 98, 122, 134, 146, 158].map((y) => <path key={y} d={`M160 ${y}H264`} />)}
      </g>
      <path d="M160 110H264" stroke="#B9C6D3" strokeWidth="3" />

      {/* Tree and the shade it throws on the roof */}
      <g clipPath="url(#pc-roof)" fill="#14263D" opacity="0.5">
        <circle cx="236" cy="158" r="30" /><circle cx="258" cy="134" r="26" /><circle cx="214" cy="172" r="18" />
      </g>
      <g>
        <circle cx="272" cy="170" r="28" fill="#2F6B3C" /><circle cx="292" cy="146" r="25" fill="#3B7F49" />
        <circle cx="306" cy="176" r="28" fill="#2F6B3C" /><circle cx="286" cy="162" r="17" fill="#54A062" />
        <circle cx="300" cy="140" r="9" fill="#6DB878" />
      </g>

      {/* Chimney and vent, circled */}
      <path d="M208 76h20l14 18h-20z" fill="#14263D" opacity="0.4" />
      <rect x="205" y="70" width="22" height="22" fill="#B4532F" /><rect x="210" y="75" width="12" height="12" fill="#4A2013" />
      <ellipse cx="190" cy="142" rx="10" ry="6" fill="#14263D" opacity="0.4" />
      <circle cx="184" cy="138" r="7" fill="#E8EDF2" /><circle cx="184" cy="138" r="3.5" fill="#33424F" />
      <g fill="none" stroke={ORANGE} strokeWidth="4.5">
        <circle cx="217" cy="82" r="21" /><circle cx="184" cy="138" r="15.5" />
      </g>

      {/* Before and after handle */}
      <path d="M160 0V200" stroke="#fff" strokeWidth="4" />
      <circle cx="160" cy="110" r="14" fill="#fff" />
      <path d="M156 104l-6 6 6 6M164 104l6 6-6 6" fill="none" stroke={NAVY} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <Pill x={42} width={100} fill={NAVY}>Satellite</Pill>
      <Pill x={176} width={100} fill={ORANGE}>Real life</Pill>
    </CardPicture>
  );
}

function Panel({ x, frame, cells }: { x: number; frame: string; cells: string[] }) {
  return (
    <g transform={`translate(${x} 38)`}>
      <rect x="4" y="5" width="86" height="106" rx="5" fill={NAVY} opacity="0.12" />
      <rect width="86" height="106" rx="5" fill={frame} />
      {Array.from({ length: 24 }, (_, i) => (
        <rect key={i} x={5 + (i % 4) * 19.3} y={5 + Math.floor(i / 4) * 16.2} width="18" height="15" rx="1.5" fill={cells[vary(Math.floor(i / 4), i % 4, cells.length)]} />
      ))}
      <path d="M5 60L48 5H64L5 81Z" fill="#fff" opacity="0.14" />
    </g>
  );
}

/** A US-made panel and an imported one, with a price feel under each */
export function PanelsPicture() {
  return (
    <CardPicture label="Two solar panels side by side. The US-made one costs more than the imported one">
      <defs>
        <clipPath id="pc-flag"><circle r="19" /></clipPath>
      </defs>
      <rect width="320" height="200" fill="#E4F0FD" />
      <Panel x={56} frame="#0F1B2B" cells={['#1B3354', '#1E3A5F', '#234570']} />
      <Panel x={182} frame="#C3CDD8" cells={['#2E6FB5', '#2A66A8', '#3679C2']} />

      <g transform="translate(140 46)">
        <circle r="23" fill="#fff" />
        <g clipPath="url(#pc-flag)">
          <rect x="-19" y="-19" width="38" height="38" fill="#fff" />
          {[-19, -7, 5, 17].map((y) => <rect key={y} x="-19" y={y} width="38" height="6" fill="#D6403B" />)}
          <rect x="-19" y="-19" width="20" height="18" fill="#24497A" />
          <path d="M-7 -15l1.9 4.1 4.5.5-3.4 3 1 4.4-4-2.3-4 2.3 1-4.4-3.4-3 4.5-.5z" fill="#fff" />
        </g>
      </g>
      <g transform="translate(266 46)">
        <circle r="23" fill="#fff" /><circle r="19" fill="#5AA9E6" />
        <path d="M-14 -10q7 -8 13 -5q3 5 -3 8q-2 7 -7 5q-2 -5 -3 -8zM3 2q8 -4 12 1q-2 9 -8 12q-5 -5 -4 -13z" fill="#6DB878" />
        <path d="M-19 0H19M0 -19q-15 19 0 38M0 -19q15 19 0 38" fill="none" stroke="#fff" strokeWidth="1.6" opacity="0.75" />
      </g>

      <g fontSize="27" fontWeight="800" textAnchor="middle">
        <text x="99" y="173" fill="#15803D">$$$</text>
        <text x="225" y="173" fill="#15803D">$$<tspan fill="#B9CBDD">$</tspan></text>
      </g>
    </CardPicture>
  );
}

/** A credit score dial */
export function CreditPicture() {
  const cx = 160;
  const cy = 142;
  const at = (radius: number, degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    return `${(cx - radius * Math.cos(angle)).toFixed(1)} ${(cy - radius * Math.sin(angle)).toFixed(1)}`;
  };
  const colors = ['#E5484D', '#F47230', '#F7B32B', '#8CC63F', '#16A34A'];
  const pointer = 137;
  return (
    <CardPicture label="A credit score dial pointing toward the high end">
      <rect width="320" height="200" fill="#FFF3E6" />
      <g fill="none" strokeWidth="27">
        {colors.map((color, i) => (
          <path key={color} d={`M${at(98, i * 36 + 1.3)}A98 98 0 0 1 ${at(98, (i + 1) * 36 - 1.3)}`} stroke={color} />
        ))}
      </g>
      <path d={`M${at(79, pointer)}L${at(62, pointer - 7)}L${at(62, pointer + 7)}Z`} fill={NAVY} stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
      <text x={cx} y="144" textAnchor="middle" fontSize="44" fontWeight="800" fill={NAVY} letterSpacing="-1">720</text>
      <text x={cx} y="168" textAnchor="middle" fontSize="18" fontWeight="600" fill="#6B5A4A">Credit score</text>
    </CardPicture>
  );
}

/** The utility's pole and transformer, a house with panels, and a stop sign on the line between them */
export function UtilityPicture() {
  return (
    <CardPicture label="A utility pole with a transformer, wired to a house with solar panels, with a stop sign on the wire">
      <rect width="320" height="200" fill="#D9EBFA" />
      <g fill="#fff" opacity="0.8">
        <path d="M228 50a11 11 0 0 1 20-6a13 13 0 0 1 25 5a8 8 0 0 1 0 16h-42a8 8 0 0 1-3-15z" />
      </g>
      <path d="M0 158Q90 148 170 157T320 154V200H0Z" fill="#8DC07A" />
      <path d="M0 172Q120 162 320 174V200H0Z" fill="#79B067" />

      {/* Wires: off to the next pole, and down to the house */}
      <g fill="none" stroke="#3B4754" strokeWidth="2.5">
        <path d="M0 30Q30 46 46 44M0 40Q50 56 104 44" />
        <path d="M104 44Q170 98 222 100" />
      </g>

      {/* Pole */}
      <rect x="71" y="24" width="10" height="146" rx="2" fill="#8A5A3A" /><rect x="71" y="24" width="4" height="146" rx="2" fill="#A87350" />
      <rect x="38" y="48" width="76" height="8" rx="2" fill="#70462B" />
      <g fill="#E8EDF2" stroke="#8A97A5" strokeWidth="1"><rect x="42" y="38" width="8" height="11" rx="3" /><rect x="100" y="38" width="8" height="11" rx="3" /></g>

      {/* Transformer */}
      <path d="M92 56V72M106 56V72" stroke="#3B4754" strokeWidth="2.5" />
      <rect x="80" y="84" width="10" height="5" fill="#5A6672" /><rect x="80" y="108" width="10" height="5" fill="#5A6672" />
      <rect x="84" y="74" width="32" height="50" rx="5" fill="#8B98A6" /><rect x="88" y="74" width="8" height="50" fill="#B4BFCA" />
      <rect x="82" y="70" width="36" height="9" rx="4" fill="#6B7886" />
      <path d="M103 88l-8 13h7l-3 11 10-15h-7l4-9z" fill="#FFD23F" />

      {/* House */}
      <rect x="210" y="120" width="72" height="48" fill="#fff" /><path d="M210 120H282V127H210Z" fill="#CBD6E2" />
      <path d="M200 122L214 84H278L292 122Z" fill="#46566B" />
      <path d="M218 90H272L281 115H210Z" fill="#2A66A8" />
      <path d="M236 90L233 115M254 90L257 115M214 102H277" stroke="#BBD5EE" strokeWidth="1.8" fill="none" />
      <rect x="219" y="134" width="16" height="15" fill="#FFD98A" stroke="#CBD6E2" strokeWidth="2" /><rect x="259" y="134" width="16" height="15" fill="#FFD98A" stroke="#CBD6E2" strokeWidth="2" />
      <rect x="240" y="137" width="14" height="31" rx="1" fill="#B4532F" />

      {/* Stop sign on the line */}
      <g transform="translate(160 86)">
        <g transform="rotate(22.5)">
          <polygon points={octagon(33)} fill="#fff" /><polygon points={octagon(29)} fill="#D6312E" />
        </g>
        <text y="6.3" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff" letterSpacing="0.3">STOP</text>
      </g>
    </CardPicture>
  );
}

function octagon(radius: number) {
  return Array.from({ length: 8 }, (_, i) => {
    const angle = (i * Math.PI) / 4;
    return `${(radius * Math.cos(angle)).toFixed(1)},${(radius * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');
}

/** A small solar panel for the "Which panels would you want?" choices */
export function PanelChoicePicture({ kind }: { kind: 'US-made' | 'Standard' | 'Not sure' }) {
  const sure = kind !== 'Not sure';
  const dark = kind === 'US-made';
  return (
    <svg viewBox="0 0 72 56" aria-hidden="true" className="block h-14 w-[4.5rem]">
      <path
        d="M16 6H56L66 46H6Z" strokeWidth="3" strokeLinejoin="round"
        fill={sure ? (dark ? NAVY : '#2E6FB5') : '#F1F5F9'} stroke={sure ? (dark ? '#0F1B2B' : '#B4C2D0') : '#94A3B8'} strokeDasharray={sure ? undefined : '6 5'}
      />
      {sure && <path d="M29 7L25 45M43 7L47 45M12.5 20H59.5M9.5 33H62.5" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.6" />}
      {!sure && <text x="36" y="37" textAnchor="middle" fontSize="29" fontWeight="800" fill="#475569">?</text>}
      {dark && (
        <g>
          <circle cx="58" cy="13" r="12" fill="#fff" /><circle cx="58" cy="13" r="10" fill="#D6403B" />
          <path d="M58 6.4l1.9 4.2 4.6.5-3.4 3.1.9 4.5-4-2.3-4 2.3.9-4.5-3.4-3.1 4.6-.5z" fill="#fff" />
        </g>
      )}
    </svg>
  );
}

function Pine({ x, base, height, fill }: { x: number; base: number; height: number; fill: string }) {
  const tier = (top: number, bottom: number, half: number) =>
    `M${x} ${base - height * top}L${x + height * half} ${base - height * bottom}H${x - height * half}Z`;
  return (
    <g fill={fill}>
      <rect x={x - height * 0.03} y={base - height * 0.12} width={height * 0.06} height={height * 0.14} />
      <path d={`${tier(1, 0.62, 0.13)}${tier(0.8, 0.36, 0.19)}${tier(0.56, 0.09, 0.25)}`} />
    </g>
  );
}

const DRONE_MOTION = `
@media (prefers-reduced-motion: no-preference) {
  .pc-drone { animation: pc-hover 5s ease-in-out infinite; }
  .pc-prop { animation: pc-spin .16s linear infinite alternate; transform-box: fill-box; transform-origin: center; }
  .pc-scan { animation: pc-scan 5s ease-in-out infinite; }
}
@keyframes pc-hover { 0%, 100% { transform: translate(-5px, 3px); } 50% { transform: translate(5px, -5px); } }
@keyframes pc-spin { from { transform: scaleX(1); } to { transform: scaleX(.72); } }
@keyframes pc-scan { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(74px); } }
`;

/**
 * The hero: a drone measuring the roof of a Maine farmhouse at sunrise. The sky starts at the
 * same navy as the panel above it. Phones crop the sides, so the story sits in x 225 to 735.
 */
export function DronePicture() {
  return (
    <svg
      viewBox="0 0 960 440" preserveAspectRatio="xMidYMax slice" role="img" className="block h-full w-full"
      aria-label="Someone local on the lawn flying a drone that scans the roof of a Maine farmhouse"
    >
      <style>{DRONE_MOTION}</style>
      <defs>
        <linearGradient id="pc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={NAVY} /><stop offset="0.38" stopColor="#4B648C" />
          <stop offset="0.62" stopColor="#D99A86" /><stop offset="0.8" stopColor="#FFCE94" />
        </linearGradient>
        <linearGradient id="pc-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF4D6" stopOpacity="0.75" /><stop offset="1" stopColor="#FFF4D6" stopOpacity="0.12" />
        </linearGradient>
        <clipPath id="pc-hero-roof"><path d="M300 292L334 206H586L620 292Z" /></clipPath>
      </defs>

      <rect width="960" height="440" fill="url(#pc-sky)" />
      <g fill="#fff">
        {[[60, 40, 1.6], [150, 86, 1.2], [235, 30, 1.5], [330, 62, 1.1], [610, 28, 1.4], [690, 74, 1.7], [790, 36, 1.2], [880, 84, 1.5], [270, 104, 1], [725, 118, 1]].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} opacity="0.75" />
        ))}
      </g>

      {/* Sun, far hills, water and a lighthouse */}
      <circle cx="800" cy="292" r="42" fill="#FFF0C9" /><circle cx="800" cy="292" r="72" fill="#FFF0C9" opacity="0.28" />
      <path d="M0 282Q90 228 190 262T380 246T560 270T700 288V330H0Z" fill="#8E7C98" opacity="0.75" />
      <rect y="298" width="960" height="60" fill="#6F86A8" />
      <path d="M744 306H856M764 314H836M752 322H824" stroke="#FFE3AF" strokeWidth="3" strokeLinecap="round" />
      <path d="M856 326Q880 300 960 296V346H846Z" fill="#33475F" />
      <path d="M892 300L897 236H913L918 300Z" fill="#F6F2EC" /><path d="M894.6 268L896 250H914L915.4 268Z" fill="#D6403B" />
      <rect x="893" y="231" width="24" height="5" rx="1" fill="#22344B" /><rect x="898" y="217" width="14" height="14" fill="#FFE08A" /><path d="M895 217L905 206L915 217Z" fill="#22344B" />

      {/* Woods behind the house */}
      {[[18, 170], [62, 210], [108, 176], [150, 228], [196, 188], [238, 214], [282, 176], [640, 186], [684, 158], [726, 132]].map(([x, height]) => (
        <Pine key={x} x={x} base={352} height={height} fill="#2C4A55" />
      ))}
      <path d="M0 340Q220 318 480 332T960 330V440H0Z" fill="#4E7F56" />
      <path d="M0 392Q260 362 520 384T960 374V440H0Z" fill="#3F6D49" />

      {/* Barn on the side */}
      <path d="M612 366V300L659 262L706 300V366Z" fill="#A8432F" />
      <path d="M602 306L659 258L716 306L709 313L659 271L609 313Z" fill="#3A4A5E" />
      <rect x="638" y="318" width="42" height="48" fill="#8A3423" /><path d="M638 318H680V366H638ZM638 318L680 366M680 318L638 366" fill="none" stroke="#F1E3DA" strokeWidth="3" />
      <rect x="651" y="287" width="16" height="15" fill="#FFD98A" stroke="#F1E3DA" strokeWidth="2.5" />

      {/* House */}
      <rect x="314" y="290" width="292" height="80" fill="#F4F1EC" />
      <g stroke="#D8D5D3" strokeWidth="1.5">{[304, 314, 324, 334, 344, 354, 364].map((y) => <path key={y} d={`M314 ${y}H606`} />)}</g>
      <rect x="314" y="290" width="292" height="9" fill="#C9C6CB" />
      {[336, 390, 506, 560].map((x) => (
        <g key={x}>
          <rect x={x - 8} y="312" width="42" height="36" fill="#2F4E63" />
          <rect x={x} y="312" width="26" height="36" fill="#FFD98A" stroke="#fff" strokeWidth="3" />
          <path d={`M${x + 13} 312V348M${x} 330H${x + 26}`} stroke="#fff" strokeWidth="2.2" />
        </g>
      ))}
      <rect x="442" y="306" width="36" height="64" fill="#fff" /><rect x="447" y="312" width="26" height="58" fill="#C2410C" />
      <rect x="452" y="318" width="16" height="13" fill="#FFD98A" /><circle cx="469" cy="345" r="2" fill="#FFE8B8" />
      <rect x="438" y="368" width="44" height="6" fill="#A9A6AB" />

      {/* Roof with chimney, vent and the scan */}
      <rect x="532" y="176" width="30" height="46" fill="#A24A30" /><rect x="528" y="172" width="38" height="8" fill="#7E3622" />
      <path d="M300 292L334 206H586L620 292Z" fill="#46586E" />
      <g clipPath="url(#pc-hero-roof)">
        <g stroke="#33445A" strokeWidth="2">{[217, 229, 241, 253, 265, 277, 289].map((y) => <path key={y} d={`M296 ${y}H624`} />)}</g>
        <path d="M296 300V262Q318 250 330 262T360 268T372 300Z" fill="#22334A" opacity="0.6" />
      </g>
      <path d="M296 292H624V298H296Z" fill="#fff" />
      <rect x="372" y="212" width="8" height="22" rx="2" fill="#D9E0E8" /><ellipse cx="376" cy="212" rx="6" ry="2.5" fill="#8C9AAA" />

      <path d="M454 122L346 292H574L466 122Z" fill="url(#pc-beam)" />
      <g clipPath="url(#pc-hero-roof)">
        <path d="M346 292L401 206H519L574 292Z" fill="#FFE9B8" opacity="0.26" />
        <g className="pc-scan"><path d="M296 212H624" stroke="#FFE08A" strokeWidth="4" /></g>
      </g>
      <g fill="none" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M341 224L348 206H368M552 206H572L579 224M306 272L300 290H322M598 290H620L613 272" />
      </g>

      {/* Tree that shades the roof */}
      <path d="M266 372L272 300L280 300L286 372Z" fill="#5A3B2B" />
      <g fill="#B85A2B"><circle cx="258" cy="276" r="32" /><circle cx="294" cy="270" r="30" /><circle cx="274" cy="242" r="32" /></g>
      <g fill="#E07F35"><circle cx="262" cy="254" r="19" /><circle cx="290" cy="248" r="15" /><circle cx="246" cy="276" r="12" /></g>

      {/* Front pines frame the wide version */}
      <Pine x={60} base={410} height={196} fill="#1B3340" /><Pine x={128} base={400} height={148} fill="#22404A" />
      <Pine x={872} base={404} height={132} fill="#22404A" /><Pine x={922} base={416} height={182} fill="#1B3340" />

      {/* Someone local, flying it */}
      <g transform="translate(692 330)">
        <ellipse cx="2" cy="94" rx="30" ry="6" fill="#1F3F2C" opacity="0.6" />
        <path d="M-9 50L-10 92M9 50L10 92" stroke="#22344B" strokeWidth="13" strokeLinecap="round" />
        <path d="M-17 22Q-17 10 0 10T17 22V56H-17Z" fill={ORANGE} />
        <path d="M-14 22L-23 40L-7 42M14 22L4 41" fill="none" stroke="#D95F0B" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="-19" y="35" width="25" height="12" rx="4" fill="#14263D" /><path d="M-15 35L-20 24" stroke="#14263D" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="-1" cy="-3" r="13" fill="#E3AE86" />
        <path d="M-14 -5Q-13 -18 0 -18T13 -4L-13 -4Z" fill={NAVY} /><path d="M-13 -8L-25 -7Q-26 -4 -23 -4H-8Z" fill={NAVY} />
      </g>

      {/* The drone */}
      <g className="pc-drone">
        <g stroke="#94A3B5" strokeWidth="7" strokeLinecap="round"><path d="M430 86L396 70M490 86L524 70" /></g>
        <path d="M424 94L370 82M496 94L550 82" stroke="#DCE4EC" strokeWidth="10" strokeLinecap="round" />
        <g fill="#8494A6"><rect x="391" y="58" width="10" height="13" rx="3" /><rect x="519" y="58" width="10" height="13" rx="3" /></g>
        <g fill={ORANGE}><rect x="362" y="66" width="15" height="21" rx="4" /><rect x="543" y="66" width="15" height="21" rx="4" /></g>
        <g fill="#fff">
          <ellipse className="pc-prop" cx="396" cy="57" rx="30" ry="3.5" opacity="0.4" /><ellipse className="pc-prop" cx="524" cy="57" rx="30" ry="3.5" opacity="0.4" />
          <ellipse className="pc-prop" cx="369.5" cy="64" rx="44" ry="5" opacity="0.8" /><ellipse className="pc-prop" cx="550.5" cy="64" rx="44" ry="5" opacity="0.8" />
        </g>
        <path d="M432 108L422 128M488 108L498 128" stroke="#94A3B5" strokeWidth="5" strokeLinecap="round" />
        <path d="M418 92Q422 72 446 70H474Q498 72 502 92Q500 112 478 113H442Q420 112 418 92Z" fill="#fff" />
        <path d="M418 92Q460 102 502 92Q500 112 478 113H442Q420 112 418 92Z" fill="#CBD6E2" />
        <circle cx="436" cy="87" r="3.5" fill="#22C55E" /><circle cx="484" cy="87" r="3.5" fill="#22C55E" />
        <rect x="446" y="106" width="28" height="22" rx="7" fill="#14263D" /><circle cx="460" cy="118" r="7.5" fill="#5AA9E6" /><circle cx="462.5" cy="115.5" r="2.4" fill="#fff" />
      </g>
    </svg>
  );
}
