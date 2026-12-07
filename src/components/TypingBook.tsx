import { prefersReducedMotion, useInView } from '@/lib/useInView';
import { useEffect, useRef, useState } from 'react';

interface BookSample {
  author: string;
  chapter: string;
  page: number;
  text: string;
  title: string;
}

const BOOKS: BookSample[] = [
  {
    author: 'F. Scott Fitzgerald',
    chapter: 'Chapter I',
    page: 1,
    text: "In my younger and more vulnerable years my father gave me some advice that I've been turning over in my mind ever since. Whenever you feel like criticizing any one, he told me, just remember that all the people in this world haven't had the advantages that you've had.",
    title: 'The Great Gatsby',
  },
  {
    author: 'Jane Austen',
    chapter: 'Chapter 1',
    page: 3,
    text: 'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families.',
    title: 'Pride and Prejudice',
  },
  {
    author: 'Arthur Conan Doyle',
    chapter: 'A Scandal in Bohemia',
    page: 5,
    text: 'To Sherlock Holmes she is always the woman. I have seldom heard him mention her under any other name. In his eyes she eclipses and predominates the whole of her sex. It was not that he felt any emotion akin to love for Irene Adler.',
    title: 'The Adventures of Sherlock Holmes',
  },
];

const START = 24;

// An open page from a classic that types itself, with WPM and accuracy on
// top. The whole card is a link to TypeBooks, so the page itself is not a
// control.
export default function TypingBook() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);

  const [bookIndex, setBookIndex] = useState(0);
  const [typed, setTyped] = useState(START);
  const [still, setStill] = useState(false);

  const book = BOOKS[bookIndex];
  const full = book.text;

  useEffect(() => {
    if (prefersReducedMotion()) setStill(true);
  }, []);

  useEffect(() => {
    if (!inView || still) return;
    const atEnd = typed >= full.length;
    const next = full[typed];
    const timer = setTimeout(
      () => {
        if (atEnd) {
          setBookIndex((current) => (current + 1) % BOOKS.length);
          setTyped(0);
        } else {
          setTyped((value) => value + 1);
        }
      },
      atEnd
        ? 2400
        : next === ' '
          ? 70 + Math.random() * 60
          : /[,.;]/.test(next)
            ? 160
            : 38 + Math.random() * 52,
    );
    return () => clearTimeout(timer);
  }, [full, inView, still, typed]);

  const shownTyped = still ? Math.round(full.length * 0.45) : typed;
  const pct = Math.min(100, Math.round((shownTyped / full.length) * 100));
  // The demo's numbers drift the way a real run does.
  const wpm = 92 + Math.round(3 * Math.sin(shownTyped / 11));
  const acc = Math.sin(shownTyped / 17) > 0.86 ? 98 : 99;

  return (
    <div
      aria-label={`${book.title} by ${book.author}, being typed out page by page.`}
      className="tb"
      ref={ref}
      role="img"
    >
      <div aria-hidden="true" className="tb-hud">
        <span className="tb-dot" />
        <b>{wpm}</b>
        <span>WPM</span>
        <i>·</i>
        <b>{acc}%</b>
        <span className="tb-hud-end">{pct}%</span>
      </div>

      <div aria-hidden="true" className="tb-book">
        <div className="tb-page">
          <div className="tb-running">
            <span key={book.title}>{book.title}</span>
            <span>{book.chapter}</span>
          </div>

          <p className="book" key={bookIndex}>
            <span className="book-done">{full.slice(0, shownTyped)}</span>
            <span className="caret" />
            <span>{full.slice(shownTyped)}</span>
          </p>

          <div className="tb-folio">
            <i style={{ width: `${pct}%` }} />
            <span>{book.page}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
