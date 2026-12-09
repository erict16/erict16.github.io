import { prefersReducedMotion, useInView } from '@/lib/useInView';
import { CheckIcon, SparklesIcon } from '@heroicons/react/20/solid';
import { useEffect, useRef, useState } from 'react';

type Beat = {
  kind: 'agent' | 'draft' | 'sent' | 'step' | 'you';
  // how long to wait after this beat before the next one shows
  pause: number;
  text: string;
  // how long the beat "works" (spinner or typing dots) before it settles
  work: number;
};

// A visitor asks for a reply; the agent finds the mail, saves a checked
// draft, and sends only after a yes.
const BEATS: Beat[] = [
  {
    kind: 'you',
    pause: 450,
    text: 'Reply to Jane: the first batch ships on the 4th.',
    work: 0,
  },
  {
    kind: 'step',
    pause: 220,
    text: 'Found thread with Jane Doe · PO-1234',
    work: 900,
  },
  { kind: 'step', pause: 260, text: 'Draft saved & checked', work: 1000 },
  {
    kind: 'draft',
    pause: 380,
    text: 'Hi Jane,\nConfirming the first batch for PO-1234 ships on the 4th. I will send the tracking number once it leaves the warehouse.\nBest,\nEric',
    work: 0,
  },
  {
    kind: 'agent',
    pause: 900,
    text: 'Draft is ready in Drafts. Shall I send it?',
    work: 700,
  },
  { kind: 'you', pause: 420, text: 'Yes, send it.', work: 0 },
  { kind: 'sent', pause: 0, text: 'Sent to Jane Doe', work: 800 },
];

const LAST = BEATS.length;

type At = { fading: boolean; settled: boolean; shown: number };

function Tick() {
  return (
    <span aria-hidden="true" className="chat-tick">
      <CheckIcon />
    </span>
  );
}

export default function AgentChat() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const [at, setAt] = useState<At>({
    fading: false,
    settled: true,
    shown: 0,
  });

  useEffect(() => {
    if (prefersReducedMotion()) {
      if (at.shown < LAST || !at.settled) {
        setAt({ fading: false, settled: true, shown: LAST });
      }
      return;
    }
    if (!inView) return;
    let wait: number;
    let next: At;
    if (at.fading) {
      wait = 520;
      next = { fading: false, settled: true, shown: 0 };
    } else if (!at.settled) {
      wait = BEATS[at.shown - 1].work;
      next = { ...at, settled: true };
    } else if (at.shown < LAST) {
      wait = at.shown === 0 ? 500 : BEATS[at.shown - 1].pause;
      next = {
        fading: false,
        settled: BEATS[at.shown].work === 0,
        shown: at.shown + 1,
      };
    } else {
      wait = 5200;
      next = { ...at, fading: true };
    }
    const timer = setTimeout(() => setAt(next), wait);
    return () => clearTimeout(timer);
  }, [at, inView]);

  return (
    <div className="chat" ref={ref}>
      <div aria-hidden="true" className="chat-bar">
        <span className="chat-mark">
          <SparklesIcon />
        </span>
        <span>Glintmail agent</span>
        <i className="chat-live" />
      </div>
      <ol
        aria-label="You ask an AI agent to reply to Jane. It finds the mail, saves a checked draft, and sends it only after you say yes."
        className={at.fading ? 'chat-body fading' : 'chat-body'}
        role="img"
      >
        {BEATS.map((beat, index) => {
          const on = index < at.shown;
          const busy = on && index === at.shown - 1 && !at.settled;
          const state = `${on ? ' on' : ''}${busy ? ' busy' : ''}`;
          if (beat.kind === 'you') {
            return (
              <li className={`chat-you${state}`} key={index}>
                <span>{beat.text}</span>
              </li>
            );
          }
          if (beat.kind === 'step') {
            return (
              <li className={`chat-step${state}`} key={index}>
                {busy ? <span className="chat-spin" /> : <Tick />}
                {beat.text}
              </li>
            );
          }
          if (beat.kind === 'draft') {
            return (
              <li className={`chat-draft${state}`} key={index}>
                <div className="chat-draft-head">
                  <span>
                    To: <b>Jane Doe</b> · Re: Quote for PO-1234
                  </span>
                  <em>
                    <CheckIcon aria-hidden="true" />
                    Checked
                  </em>
                </div>
                <p>{beat.text}</p>
              </li>
            );
          }
          if (beat.kind === 'sent') {
            return (
              <li className={`chat-sent${state}`} key={index}>
                {busy ? <span className="chat-spin" /> : <Tick />}
                {busy ? 'Sending…' : beat.text}
              </li>
            );
          }
          return (
            <li className={`chat-agent${state}`} key={index}>
              <span>{beat.text}</span>
              {busy && (
                <i aria-hidden="true" className="chat-dots">
                  <b />
                  <b />
                  <b />
                </i>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
