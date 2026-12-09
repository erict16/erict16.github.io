import { prefersReducedMotion, useInView } from '@/lib/useInView';
import { useEffect, useRef, useState } from 'react';

interface Note {
  anchor: 'middle' | 'start';
  en: string;
  // a point on the part the note belongs to, pinged when it flips
  pin?: [number, number];
  size?: 'lg' | 'sm';
  x: number;
  y: number;
  zh: string;
}

// Each note keeps its place on the sheet; only the words change.
const NOTES: Note[] = [
  {
    anchor: 'start',
    en: '6× MOUNTING HOLE Ø12',
    pin: [150, 84.6],
    x: 210,
    y: 30,
    zh: '6×安装孔 Ø12',
  },
  { anchor: 'middle', en: 'FRONT VIEW', x: 118, y: 268, zh: '主视图' },
  { anchor: 'middle', en: 'OVERALL 480', x: 325, y: 237, zh: '总长 480' },
  { anchor: 'middle', en: 'SECTION A-A', x: 318, y: 268, zh: 'A-A 剖视' },
  {
    anchor: 'start',
    en: 'WELD BEVEL 30°',
    pin: [400, 104],
    x: 432,
    y: 84,
    zh: '焊接坡口 30°',
  },
  { anchor: 'start', en: 'FLANGE', size: 'lg', x: 384, y: 281, zh: '法兰盘' },
  {
    anchor: 'start',
    en: 'SCALE 1:5',
    size: 'sm',
    x: 384,
    y: 303,
    zh: '比例 1:5',
  },
  {
    anchor: 'start',
    en: 'MAT: 304 SS',
    size: 'sm',
    x: 454,
    y: 303,
    zh: '材质 304不锈钢',
  },
];

const FILE = 'flange_A3.dwg';
const NOISE = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';

// One loop, in milliseconds: the Chinese sheet rests, the scan line crosses
// it and each note decodes into English as the line reaches it, the English
// sheet rests, then it fades back.
const SWEEP_FROM = 1400;
const SWEEP = 3200;
const X0 = -12;
const X1 = 572;
const DECODE = 380;
const FLASH = 650;
const RESET = 7800;
const LOOP = 8400;

const CHAR = { lg: 8.4, md: 7.2, sm: 6.6 };

const leftEdge = (note: Note) => {
  const width = note.en.length * CHAR[note.size ?? 'md'];
  return note.anchor === 'middle' ? note.x - width / 2 : note.x;
};

const startOf = (note: Note) =>
  SWEEP_FROM + ((leftEdge(note) - X0) / (X1 - X0)) * SWEEP;

function decode(text: string, shown: number) {
  let out = text.slice(0, shown);
  for (let i = shown; i < text.length; i++) {
    out +=
      text[i] === ' ' ? ' ' : NOISE[Math.floor(Math.random() * NOISE.length)];
  }
  return out;
}

// Six bolt holes on the pitch circle of the front view.
const HOLES = Array.from({ length: 6 }, (_, i) => {
  const angle = (Math.PI / 3) * i - Math.PI / 3;
  return [118 + 64 * Math.cos(angle), 140 + 64 * Math.sin(angle)];
});

// A flange drawn as a CAD sheet. A scan line crosses it and every Chinese
// note turns into English in the same spot, the way Tuyi writes the
// translation back into a new drawing.
export default function TuyiDrawing() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const elapsed = useRef(0);
  const [time, setTime] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setStill(true);
      return;
    }
    if (!inView) return;
    let frame = 0;
    let last = 0;
    const begin = performance.now() - elapsed.current;
    const tick = (now: number) => {
      if (now - last > 30) {
        last = now;
        elapsed.current = Math.max(0, now - begin);
        setTime(elapsed.current);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView]);

  // Without motion, show the finished English sheet.
  const t = still ? RESET - 1 : time % LOOP;
  const x = X0 + (X1 - X0) * Math.min(1, Math.max(0, (t - SWEEP_FROM) / SWEEP));
  const sweeping = !still && t > SWEEP_FROM && t < SWEEP_FROM + SWEEP;
  const starts = NOTES.map(startOf);
  const resetting = !still && t >= RESET;
  const done = !resetting && starts.every((start) => t >= start + DECODE);

  return (
    <div
      className={[
        'tuyi',
        (inView || still) && 'on',
        done && 'done',
        resetting && 'reset',
      ]
        .filter(Boolean)
        .join(' ')}
      ref={ref}
    >
      <div className="tuyi-hud">
        <p className="tuyi-file">
          <span aria-hidden="true" className="tuyi-file-tag">
            DWG
          </span>
          <span>
            {done && (
              <span className="tuyi-prefix" key="en">
                en_
              </span>
            )}
            {FILE}
          </span>
        </p>
        <p className="tuyi-badge">
          DWG → DWG
          <i aria-hidden="true" />
          No AutoCAD
        </p>
      </div>

      <div className="tuyi-sheet">
        <svg
          aria-label="A flange drawing whose Chinese notes Tuyi rewrites in English in the same places: front view, section A-A, mounting holes, overall length, scale and material."
          role="img"
          viewBox="0 0 560 320"
        >
          <defs>
            <linearGradient id="tuyi-trail" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#6cbdb5" stopOpacity="0" />
              <stop offset="1" stopColor="#6cbdb5" stopOpacity="0.22" />
            </linearGradient>
            <linearGradient id="tuyi-beam" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#6cbdb5" stopOpacity="0" />
              <stop offset="0.15" stopColor="#dbe8ff" />
              <stop offset="0.85" stopColor="#dbe8ff" />
              <stop offset="1" stopColor="#6cbdb5" stopOpacity="0" />
            </linearGradient>
            <pattern
              height="6"
              id="tuyi-hatch"
              patternTransform="rotate(45)"
              patternUnits="userSpaceOnUse"
              width="6"
            >
              <line className="tuyi-hatch" x1="0" x2="0" y1="0" y2="6" />
            </pattern>
            <marker
              id="tuyi-arrow"
              markerHeight="6"
              markerWidth="8"
              orient="auto-start-reverse"
              refX="7.5"
              refY="3"
            >
              <path className="tuyi-arrowhead" d="M0 0L8 3L0 6z" />
            </marker>
          </defs>

          {/* sheet frame and corner marks */}
          <rect className="tuyi-frame" height="312" width="552" x="4" y="4" />
          <g aria-hidden="true" className="tuyi-ticks">
            <path d="M4 22V4h18" />
            <path d="M538 4h18v18" />
            <path d="M556 298v18h-18" />
            <path d="M22 316H4v-18" />
          </g>

          {/* centre lines */}
          <g className="tuyi-center">
            <line x1="22" x2="214" y1="140" y2="140" />
            <line x1="118" x2="118" y1="44" y2="236" />
            <circle cx="118" cy="140" r="64" />
            <line x1="238" x2="412" y1="140" y2="140" />
          </g>

          <g className="tuyi-lines">
            {/* front view: flange, raised face, bore, bolt holes */}
            <circle
              className="tuyi-body"
              cx="118"
              cy="140"
              pathLength="1"
              r="84"
            />
            <circle cx="118" cy="140" pathLength="1" r="44" />
            <circle cx="118" cy="140" pathLength="1" r="30" />
            {HOLES.map(([cx, cy]) => (
              <circle cx={cx} cy={cy} key={`${cx}`} pathLength="1" r="7.5" />
            ))}

            {/* section A-A: plate and pipe neck, cut faces hatched */}
            <rect
              className="tuyi-cut"
              height="168"
              pathLength="1"
              width="18"
              x="250"
              y="56"
            />
            <rect
              className="tuyi-cut"
              height="12"
              pathLength="1"
              width="132"
              x="268"
              y="104"
            />
            <rect
              className="tuyi-cut"
              height="12"
              pathLength="1"
              width="132"
              x="268"
              y="164"
            />
            <line pathLength="1" x1="250" x2="400" y1="116" y2="116" />
            <line pathLength="1" x1="250" x2="400" y1="164" y2="164" />
            {/* weld bevel at the pipe end */}
            <line pathLength="1" x1="400" x2="394" y1="104" y2="116" />
            <line pathLength="1" x1="400" x2="394" y1="176" y2="164" />
          </g>

          {/* bolt holes seen in the section */}
          <g className="tuyi-hidden">
            <line x1="250" x2="268" y1="68.5" y2="68.5" />
            <line x1="250" x2="268" y1="83.5" y2="83.5" />
            <line x1="250" x2="268" y1="196.5" y2="196.5" />
            <line x1="250" x2="268" y1="211.5" y2="211.5" />
          </g>

          {/* dimensions */}
          <g className="tuyi-dims">
            <line x1="34" x2="34" y1="134" y2="36" />
            <line x1="202" x2="202" y1="134" y2="36" />
            <line
              markerEnd="url(#tuyi-arrow)"
              markerStart="url(#tuyi-arrow)"
              x1="34"
              x2="202"
              y1="42"
              y2="42"
            />
            <line x1="250" x2="250" y1="228" y2="250" />
            <line x1="400" x2="400" y1="182" y2="250" />
            <line
              markerEnd="url(#tuyi-arrow)"
              markerStart="url(#tuyi-arrow)"
              x1="250"
              x2="400"
              y1="244"
              y2="244"
            />
          </g>
          <text className="tuyi-num" textAnchor="middle" x="118" y="36">
            Ø420
          </text>

          {/* leaders */}
          <g className="tuyi-leaders">
            <polyline points="150,84.6 200,26 206,26" />
            <polyline points="400,104 426,80 430,80" />
          </g>

          {/* title block */}
          <g className="tuyi-block">
            <rect height="56" width="176" x="376" y="256" />
            <line x1="376" x2="552" y1="288" y2="288" />
            <line x1="446" x2="446" y1="288" y2="312" />
          </g>
          <text className="tuyi-dwgno" textAnchor="end" x="544" y="280">
            TY-0412
          </text>

          {sweeping && (
            <g className="tuyi-beam" transform={`translate(${x} 0)`}>
              <rect
                fill="url(#tuyi-trail)"
                height="320"
                width="96"
                x="-96"
                y="0"
              />
              <rect
                className="tuyi-scan"
                fill="url(#tuyi-beam)"
                height="320"
                width="1.6"
                x="-0.8"
                y="0"
              />
            </g>
          )}

          {NOTES.map((note, index) => {
            const start = starts[index];
            const typed = Math.floor(((t - start) / DECODE) * note.en.length);
            const english = still || (!resetting && t >= start + DECODE);
            const live = !still && !resetting && t >= start && !english;
            const flash = !still && english && t < start + DECODE + FLASH;
            const text = english
              ? note.en
              : live
                ? decode(note.en, Math.max(0, typed))
                : note.zh;
            return (
              <g
                className={[
                  'tuyi-note',
                  note.size && `tuyi-${note.size}`,
                  english && 'en',
                  live && 'live',
                  flash && 'flash',
                ]
                  .filter(Boolean)
                  .join(' ')}
                key={note.en}
              >
                {note.pin && flash && (
                  <circle
                    className="tuyi-ping"
                    cx={note.pin[0]}
                    cy={note.pin[1]}
                    r="10"
                  />
                )}
                <text textAnchor={note.anchor} x={note.x} y={note.y}>
                  {text}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
