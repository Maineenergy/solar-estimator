/** Small drawings of each roof material, seen straight on. */

const W = 120;
const H = 80;

/** Fixed variation, so the drawing looks natural but is the same on every load */
const vary = (a: number, b: number, count: number) => (a * 7 + b * 13 + ((a * b) % 5)) % count;

/** Standing seam: wide flat panels with raised ribs */
function Metal() {
  return (
    <>
      <rect width={W} height={H} fill="#5B7083" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(${i * 24 + 12} 0)`}>
          <rect x="-10" width="8" height={H} fill="#6C8296" />
          <rect x="-2" width="2" height={H} fill="#A9BBCB" />
          <rect x="0" width="2" height={H} fill="#3D4E5D" />
        </g>
      ))}
    </>
  );
}

/** Asphalt: thin overlapping courses with uneven tabs and a shadow under each course */
function AsphaltShingles() {
  const shades = ['#4A4F55', '#565C63', '#3F444A', '#626870', '#50555B'];
  const rows = 8;
  const rowHeight = H / rows;
  return (
    <>
      <rect width={W} height={H} fill="#4A4F55" />
      {Array.from({ length: rows }).map((_, row) => {
        const tabs = [];
        let x = -vary(row, 3, 9);
        for (let i = 0; x < W; i++) {
          const width = 9 + vary(row, i, 8);
          tabs.push(
            <rect
              key={i}
              x={x}
              y={row * rowHeight}
              width={width}
              height={rowHeight - (vary(i, row, 3) === 0 ? 2.6 : 1.2)}
              fill={shades[vary(row, i, shades.length)]}
            />
          );
          x += width;
        }
        return (
          <g key={row}>
            <rect y={row * rowHeight} width={W} height={rowHeight} fill="#24272B" />
            {tabs}
          </g>
        );
      })}
    </>
  );
}

/** Concrete: large, flat, light gray tiles with a rounded front edge */
function ConcreteTiles() {
  return (
    <>
      <rect width={W} height={H} fill="#8E9498" />
      {[3, 2, 1, 0].map((row) =>
        [-1, 0, 1, 2, 3].map((col) => {
          const x = col * 30 + (row % 2 ? 15 : 0);
          return (
            <g key={`${row}-${col}`}>
              <rect x={x} y={row * 20 - 6} width="29" height="27.5" rx="2.5" fill="#6F7579" />
              <rect x={x} y={row * 20 - 6} width="29" height="25.5" rx="2.5" fill={vary(row, col + 1, 2) ? '#B9BEC1' : '#C6CACC'} />
              <rect x={x + 1.5} y={row * 20 + 15.5} width="26" height="2" rx="1" fill="#DDE0E1" />
            </g>
          );
        })
      )}
    </>
  );
}

/** Clay: rounded barrel tiles in overlapping rows */
function ClayTiles() {
  return (
    <>
      <rect width={W} height={H} fill="#7A3219" />
      {[3, 2, 1, 0].map((row) =>
        [0, 1, 2, 3, 4, 5, 6, 7].map((col) => {
          const x = col * 15;
          const bottom = row * 20 + 18;
          return (
            <g key={`${row}-${col}`}>
              <path
                d={`M${x + 1} ${bottom - 28} V${bottom - 3} Q${x + 7} ${bottom + 6} ${x + 13} ${bottom - 3} V${bottom - 28} Z`}
                fill={['#C8592F', '#D4683B', '#BC4F28'][vary(row, col, 3)]}
              />
              <rect x={x + 4} y={bottom - 28} width="2.5" height="26" fill="#E98E63" />
              <rect x={x + 10.5} y={bottom - 28} width="2.5" height="25" fill="#A34321" />
            </g>
          );
        })
      )}
    </>
  );
}

/** Tilted panels on posts, standing on grass */
function GroundMount() {
  return (
    <>
      <rect width={W} height={H} fill="#D6ECFA" />
      <rect y="58" width={W} height="22" fill="#7DB36B" />
      <path d="M36 44 V66 M84 44 V66" stroke="#6B7280" strokeWidth="3" />
      <path d="M30 18 H102 L90 52 H18 Z" fill="#1E3A5F" stroke="#C9D3DC" strokeWidth="1.5" />
      <path d="M48 18 L36 52 M66 18 L54 52 M84 18 L72 52 M24 35 H96" stroke="#7FA3C7" strokeWidth="1" />
    </>
  );
}

const PICTURES: Record<string, () => JSX.Element> = {
  Metal,
  Shingles: AsphaltShingles,
  'Concrete tiles': ConcreteTiles,
  'Clay or terracotta': ClayTiles,
  'Ground mount': GroundMount,
};

export default function RoofPicture({ roofType }: { roofType: string }) {
  const Picture = PICTURES[roofType];
  if (!Picture) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <span className="text-4xl font-black text-blue-500">?</span>
      </div>
    );
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="w-full h-full block" aria-hidden="true">
      <Picture />
    </svg>
  );
}
