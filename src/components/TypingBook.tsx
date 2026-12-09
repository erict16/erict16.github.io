import { prefersReducedMotion, useInView } from '@/lib/useInView';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface BookSample {
  author: string;
  text: string;
  title: string;
}

const BOOKS: BookSample[] = [
  {
    author: 'F. Scott Fitzgerald',
    text: "In my younger and more vulnerable years my father gave me some advice that I've been turning over in my mind ever since. Whenever you feel like criticizing any one, he told me, just remember that all the people in this world haven't had the advantages that you've had.",
    title: 'The Great Gatsby',
  },
  {
    author: 'Jane Austen',
    text: 'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families.',
    title: 'Pride and Prejudice',
  },
  {
    author: 'Arthur Conan Doyle',
    text: 'To Sherlock Holmes she is always the woman. I have seldom heard him mention her under any other name. In his eyes she eclipses and predominates the whole of her sex. It was not that he felt any emotion akin to love for Irene Adler.',
    title: 'The Adventures of Sherlock Holmes',
  },
];

const START = 18;

// A passage from a classic, set large, typing itself. The line being typed
// stays in place and finished lines slide up and fade, the way the app
// scrolls a page. The whole card is a link, so nothing here is a control.
export default function TypingBook() {
  const ref = useRef<HTMLDivElement>(null);
  const caret = useRef<HTMLSpanElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);

  const [bookIndex, setBookIndex] = useState(0);
  const [typed, setTyped] = useState(START);
  const [leaving, setLeaving] = useState(false);
  const [still, setStill] = useState(false);
  const [shift, setShift] = useState(0);

  const book = BOOKS[bookIndex];
  const full = book.text;

  useEffect(() => {
    if (prefersReducedMotion()) setStill(true);
  }, []);

  useEffect(() => {
    if (!inView || still) return;
    const atEnd = typed >= full.length;
    const next = full[typed];

    if (leaving) {
      const timer = setTimeout(() => {
        setBookIndex((current) => (current + 1) % BOOKS.length);
        setTyped(0);
        setShift(0);
        setLeaving(false);
      }, 700);
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(
      () => (atEnd ? setLeaving(true) : setTyped((value) => value + 1)),
      atEnd
        ? 2200
        : next === ' '
          ? 70 + Math.random() * 60
          : /[,.;]/.test(next)
            ? 170
            : 40 + Math.random() * 50,
    );
    return () => clearTimeout(timer);
  }, [full, inView, leaving, still, typed]);

  const shown = still ? Math.round(full.length * 0.42) : typed;

  // Keep the caret's line about a third of the way down the window.
  useLayoutEffect(() => {
    const node = caret.current;
    const box = view.current;
    if (!node || !box) return;
    const line = Number.parseFloat(
      getComputedStyle(node.parentElement!).lineHeight,
    );
    const above = Math.max(1, Math.round((box.clientHeight * 0.3) / line));
    const next = Math.max(0, node.offsetTop - above * line);
    setShift((current) => (Math.abs(current - next) > 2 ? next : current));
  }, [shown, bookIndex]);

  // The numbers drift the way a real run does.
  const wpm = 92 + Math.round(3 * Math.sin(shown / 11));
  const acc = Math.sin(shown / 17) > 0.86 ? 98 : 99;

  return (
    <div
      aria-label={`${book.title} by ${book.author}, being typed out line by line.`}
      className={leaving ? 'tb leaving' : 'tb'}
      ref={ref}
      role="img"
    >
      <div aria-hidden="true" className="tb-meta">
        <span className="tb-title" key={book.title}>
          {book.title}
        </span>
        <span className="tb-stats">
          <b>{wpm}</b> wpm
          <i />
          <b>{acc}%</b>
        </span>
      </div>

      <div aria-hidden="true" className="tb-window" ref={view}>
        <p
          className="tb-text"
          key={bookIndex}
          style={{ transform: `translateY(${-shift}px)` }}
        >
          <span className="tb-done">{full.slice(0, shown)}</span>
          <span className="tb-caret" ref={caret} />
          <span>{full.slice(shown)}</span>
        </p>
      </div>
    </div>
  );
}
