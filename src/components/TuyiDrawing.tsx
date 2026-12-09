import { prefersReducedMotion, useInView } from '@/lib/useInView';
import { type CSSProperties, useEffect, useRef, useState } from 'react';

interface Note {
  anchor: 'end' | 'middle' | 'start';
  en: string;
  x: number;
  y: number;
  zh: string;
}

const W = 496;
const H = 292;

// Each note keeps its place on the sheet; only the words change.
const NOTES: Note[] = [
  {
    anchor: 'start',
    en: '6× MOUNTING HOLE Ø12',
    x: 230,
    y: 38,
    zh: '6× 安装孔 Ø12',
  },
  { anchor: 'end', en: 'WELD BEVEL 30°', x: 432, y: 96, zh: '焊接坡口 30°' },
  { anchor: 'middle', en: 'OVERALL 480', x: 369, y: 240, zh: '总长 480' },
  { anchor: 'middle', en: 'FRONT VIEW', x: 130, y: 280, zh: '主视图' },
  { anchor: 'middle', en: 'SECTION A-A', x: 369, y: 280, zh: 'A-A 剖视' },
];

// One loop: the Chinese sheet rests, a thin line crosses it and each note
// turns English as the line reaches it, the English sheet rests, then the
// Chinese comes back all at once.
const REST_ZH = 1800;
const SWEEP = 2600;
const REST_EN = 3400;

const CHAR = 6.6;
const delayOf = (note: Note) => {
  const width = note.en.length * CHAR;
  const left =
    note.anchor === 'middle'
      ? note.x - width / 2
      : note.anchor === 'end'
        ? note.x - width
        : note.x;
  return Math.round((Math.max(0, left) / W) * SWEEP);
};

const CX = 130;
const CY = 150;

// Six bolt holes on the pitch circle of the front view.
const HOLES = Array.from({ length: 6 }, (_, i) => {
  const angle = (Math.PI / 3) * i - Math.PI / 3;
  return [CX + 66 * Math.cos(angle), CY + 66 * Math.sin(angle)];
});

// A flange drawing in thin lines. Its Chinese notes turn into English in the
// same places, the way Tuyi writes the translation back into a new drawing.
export default function TuyiDrawing() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const [english, setEnglish] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setStill(true);
      setEnglish(true);
    }
  }, []);

  useEffect(() => {
    if (!inView || still) return;
    const timer = setTimeout(
      () => setEnglish((value) => !value),
      english ? SWEEP + REST_EN : REST_ZH,
    );
    return () => clearTimeout(timer);
  }, [english, inView, still]);

  return (
    <div className={english ? 'tuyi en' : 'tuyi'} ref={ref}>
      <div aria-hidden="true" className="tuyi-meta">
        <span className="tuyi-file">
          <span className="tuyi-prefix">en_</span>flange_A3.dwg
        </span>
        <span className="tuyi-lang">
          <span className="zh">中文</span>
          <i />
          <span className="en">EN</span>
        </span>
      </div>

      <div className="tuyi-sheet">
        <svg
          aria-label="A flange drawing whose Chinese notes Tuyi rewrites in English in the same places: mounting holes, weld bevel, overall length, front view and section A-A."
          role="img"
          viewBox={`0 0 ${W} ${H}`}
        >
          <defs>
            <pattern
              height="5"
              id="tuyi-hatch"
              patternTransform="rotate(45)"
              patternUnits="userSpaceOnUse"
              width="5"
            >
              <line className="tuyi-hatch" x1="0" x2="0" y1="0" y2="5" />
            </pattern>
            <marker
              id="tuyi-arrow"
              markerHeight="6"
              markerWidth="7"
              orient="auto-start-reverse"
              refX="6.5"
              refY="3"
            >
              <path className="tuyi-arrowhead" d="M0 0.6L7 3L0 5.4z" />
            </marker>
          </defs>

          <g className="tuyi-center">
            <line x1="28" x2="232" y1={CY} y2={CY} />
            <line x1={CX} x2={CX} y1="54" y2="246" />
            <circle cx={CX} cy={CY} r="66" />
            <line x1="270" x2="468" y1={CY} y2={CY} />
          </g>

          <g className="tuyi-lines">
            <circle cx={CX} cy={CY} r="86" />
            <circle cx={CX} cy={CY} r="46" />
            <circle cx={CX} cy={CY} r="30" />
            {HOLES.map(([cx, cy]) => (
              <circle cx={cx} cy={cy} key={`${cx}-${cy}`} r="7.5" />
            ))}

            <rect className="tuyi-cut" height="172" width="18" x="290" y="64" />
            <rect
              className="tuyi-cut"
              height="12"
              width="140"
              x="308"
              y="120"
            />
            <rect
              className="tuyi-cut"
              height="12"
              width="140"
              x="308"
              y="168"
            />
            <line x1="448" x2="442" y1="120" y2="132" />
            <line x1="448" x2="442" y1="180" y2="168" />
          </g>

          <g className="tuyi-hidden">
            <line x1="290" x2="308" y1="76.5" y2="76.5" />
            <line x1="290" x2="308" y1="91.5" y2="91.5" />
            <line x1="290" x2="308" y1="208.5" y2="208.5" />
            <line x1="290" x2="308" y1="223.5" y2="223.5" />
          </g>

          <g className="tuyi-dims">
            <line x1="44" x2="44" y1="142" y2="42" />
            <line x1="216" x2="216" y1="142" y2="42" />
            <line
              markerEnd="url(#tuyi-arrow)"
              markerStart="url(#tuyi-arrow)"
              x1="44"
              x2="216"
              y1="48"
              y2="48"
            />
            <line x1="290" x2="290" y1="240" y2="256" />
            <line x1="448" x2="448" y1="186" y2="256" />
            <line
              markerEnd="url(#tuyi-arrow)"
              markerStart="url(#tuyi-arrow)"
              x1="290"
              x2="448"
              y1="250"
              y2="250"
            />
            <polyline points="168,87 220,34 226,34" />
            <polyline points="446,124 440,92 436,92" />
          </g>

          <text className="tuyi-num" textAnchor="middle" x={CX} y="40">
            Ø420
          </text>

          {NOTES.map((note) => (
            <g
              className="tuyi-note"
              key={note.en}
              style={{ '--t': `${delayOf(note)}ms` } as CSSProperties}
              textAnchor={note.anchor}
            >
              <text className="zh" x={note.x} y={note.y}>
                {note.zh}
              </text>
              <text className="en" x={note.x} y={note.y}>
                {note.en}
              </text>
            </g>
          ))}
        </svg>
        <span aria-hidden="true" className="tuyi-beam" />
      </div>
    </div>
  );
}
