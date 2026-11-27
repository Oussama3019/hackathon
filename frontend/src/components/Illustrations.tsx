/** Hand-made SVG doodles. Rennes is famous for its half-timbered houses (maisons à colombages). */

export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="27" fill="var(--color-sun)" stroke="var(--color-ink)" strokeWidth="4" />
      <path
        d="M14 30c8-6 28-6 36 0M18 43c8 4 20 4 28 0M32 6c-10 12-10 40 0 52M32 6c10 12 10 40 0 52"
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="47" cy="17" r="7" fill="var(--color-tomato)" stroke="var(--color-ink)" strokeWidth="3" />
    </svg>
  );
}

function House({ x, w, h, color, roof }: { x: number; w: number; h: number; color: string; roof: string }) {
  const base = 150;
  const top = base - h;
  const beams = [];
  for (let i = 1; i < 3; i++) {
    const yy = top + (h / 3) * i;
    beams.push(<line key={`h${i}`} x1={x} y1={yy} x2={x + w} y2={yy} />);
  }
  beams.push(<line key="d1" x1={x} y1={top} x2={x + w / 2} y2={top + h / 3} />);
  beams.push(<line key="d2" x1={x + w} y1={top} x2={x + w / 2} y2={top + h / 3} />);
  beams.push(<line key="v" x1={x + w / 2} y1={top + h / 3} x2={x + w / 2} y2={base} />);
  return (
    <g stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">
      <polygon points={`${x - 4},${top} ${x + w / 2},${top - w * 0.55} ${x + w + 4},${top}`} fill={roof} />
      <rect x={x} y={top} width={w} height={h} fill={color} />
      <g strokeWidth="2.5">{beams}</g>
      <rect x={x + w * 0.15} y={top + h / 3 + 8} width={w * 0.22} height={h / 6} fill="#fff" />
      <rect x={x + w * 0.63} y={top + h / 3 + 8} width={w * 0.22} height={h / 6} fill="#fff" />
      <rect x={x + w * 0.38} y={base - h / 4} width={w * 0.24} height={h / 4} fill="var(--color-ink)" />
    </g>
  );
}

export function RennesSkyline({ className = "" }: { className?: string }) {
  const houses = [
    { x: 10, w: 70, h: 92, color: "var(--color-sun-soft)", roof: "var(--color-tomato)" },
    { x: 84, w: 58, h: 110, color: "var(--color-sky-soft)", roof: "var(--color-ink-soft)" },
    { x: 146, w: 76, h: 84, color: "var(--color-pink-soft)", roof: "var(--color-tomato)" },
    { x: 226, w: 62, h: 104, color: "var(--color-mint-soft)", roof: "var(--color-lilac)" },
    { x: 292, w: 72, h: 90, color: "var(--color-lilac-soft)", roof: "var(--color-sun)" },
    { x: 368, w: 60, h: 112, color: "var(--color-sun-soft)", roof: "var(--color-mint)" },
  ];
  return (
    <svg viewBox="0 0 440 160" className={className} aria-hidden>
      <circle cx="400" cy="30" r="18" fill="var(--color-sun)" stroke="var(--color-ink)" strokeWidth="3" />
      <path d="M40 34c6-8 18-8 24 0 6-6 16-4 18 4" fill="none" stroke="var(--color-ink)" strokeWidth="2.5" strokeLinecap="round" />
      {houses.map((h, i) => (
        <House key={i} {...h} />
      ))}
      <line x1="0" y1="151" x2="440" y2="151" stroke="var(--color-ink)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 40" className={className} aria-hidden>
      <path d="M4 30 C 20 8, 48 6, 70 18" fill="none" stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round" />
      <path d="M60 10 L71 18 L59 24" fill="none" stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
