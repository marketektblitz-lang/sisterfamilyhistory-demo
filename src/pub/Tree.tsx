export const TreeArt = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 420 360" className={className} role="img" aria-label="A family tree illustration">
    <g stroke="#f07800" strokeWidth="3" fill="none" strokeLinecap="round"><path d="M210 330V220M210 220C210 190 130 190 130 150M210 220C210 190 290 190 290 150M130 150C130 120 80 120 80 90M130 150C130 120 180 120 180 90M290 150C290 120 240 120 240 90M290 150C290 120 340 120 340 90" /></g>
    <g fill="#fff" stroke="#24190f" strokeWidth="2.5">{[[210, 330], [130, 150], [290, 150], [80, 90], [180, 90], [240, 90], [340, 90]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 0 ? 24 : 20} />)}</g>
    <g fill="#f07800">{[[210, 330], [130, 150], [290, 150]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" />)}</g>
    <g fill="#ffd9a8" stroke="#24190f" strokeWidth="2">{[[40, 40], [120, 38], [210, 36], [300, 38], [380, 40]].map(([x, y], i) => <rect key={i} x={x - 22} y={y - 14} width="44" height="28" rx="6" />)}</g>
  </svg>
)
