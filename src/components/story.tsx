import React, { RefObject, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { Link, LinkProps, useNavigate } from 'react-router-dom';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
// Same condition as the "hero hold" block in v2.css
export const holds = window.matchMedia('(min-width: 900px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)');

const clamp = (n: number) => Math.max(0, Math.min(n, 1));
// !important: these elements carry entrance animations and !important rules from midnight.css
const put = (el: HTMLElement | null, prop: string, value: string) => el?.style.setProperty(prop, value, 'important');

/** "23:40" -> minutes; times after midnight count on, so the night only moves forward */
const minutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return (h < 12 ? h + 24 : h) * 60 + m;
};

/**
 * The home page's scroll story, all from one scroll listener:
 * the hero is pinned while the picture pushes in and the text leaves, the next chapter slides over it,
 * the sky behind the chapters goes from night to dawn and the clock in the margin follows the chapters.
 * Chapters are the elements with a `data-time`.
 */
export const useStory = (root: RefObject<HTMLElement>) => {
  useEffect(() => {
    const main = root.current;
    if (!main) return;
    const one = (selector: string) => main.querySelector<HTMLElement>(selector);
    const hold = one('.hero-hold');
    const hero = one('.hero');
    const story = one('.story');
    if (!hold || !hero || !story) return;
    const copy = one('.hero-copy');
    const fading = [copy, one('.cafe-moods'), one('.hero-scroll')];
    const veil = one('.hero-veil');
    const night = one('.story-night');
    const violet = one('.story-violet');
    const rose = one('.story-dawn-glow');
    const built = one('.built-hold');
    const track = one('.built-track');
    const sunrise = one('.dawn-hold');
    const scene = one('.story-dawn');
    const risen = ['.story-dawn-image.dawn', '.dawn-sky', '.story-dawn-sun', '.hero-motion.flies'].map(one);
    const words = one('.story-dawn-copy');
    const clock = one('.story-clock');
    const marks = Array.from(main.querySelectorAll<HTMLElement>('.story-rail li'));
    const start = minutes(hold.dataset.time!);

    let queued = 0;
    let scale = 1;
    let chapter = -1;
    const frame = () => {
      queued = 0;
      const vh = window.innerHeight;
      // The row of projects is as long as it is: the pinned stretch gets that length. Before any measuring below.
      const travel = holds.matches && built && track ? Math.max(0, track.scrollWidth - track.clientWidth) : 0;
      const height = travel ? `${vh + travel}px` : '';
      if (built && built.style.height !== height) built.style.height = height;
      const top = hold.getBoundingClientRect();
      const span = top.height - 2 * vh; // the pinned stretch before the next chapter starts to cover the hero
      const push = holds.matches && span > 0 ? clamp(-top.top / span) : 0;
      const cover = holds.matches && span > 0 ? clamp((-top.top - span) / vh) : 0;

      const next = 1 + 0.12 * push + 0.05 * cover;
      if (next !== scale) {
        scale = next;
        // the picture and its canvas have the same box, so the same transform keeps the rain on the window
        hero.querySelectorAll<HTMLElement>('.hero-photo-image, .hero-motion').forEach((el) => {
          put(el, 'transition', 'filter 0.7s'); // midnight.css eases the picture's transform over 2.2 s: it would lag behind the canvas
          put(el, 'transform', `scale(${scale})`);
        });
        const gone = clamp((push - 0.08) / 0.5);
        fading.forEach((el) => {
          put(el, 'opacity', String(1 - gone));
          put(el, 'visibility', gone === 1 ? 'hidden' : 'visible');
        });
        put(copy, 'transform', `translateY(${-56 * push}px)`);
        hero.style.setProperty('--shade', String(1 - 0.6 * push));
        put(veil, 'opacity', String(0.72 * cover));
      }

      const rect = story.getBoundingClientRect();
      const told = clamp((vh - rect.top) / rect.height);
      put(night, 'opacity', String(1 - clamp(told / 0.6))); // the stars go out first
      put(violet, 'opacity', String(clamp((told - 0.12) / 0.4)));
      put(rose, 'opacity', String(clamp((told - 0.55) / 0.4)));

      if (built && track) put(track, 'transform', travel ? `translateX(${-travel * clamp(-built.getBoundingClientRect().top / travel)}px)` : 'none');

      // Sunrise: rain and night give way to the dawn sky and the fireflies, then the words arrive
      if (sunrise && scene && holds.matches) {
        const box = sunrise.getBoundingClientRect();
        const up = clamp(-box.top / (box.height - vh));
        risen.forEach((el) => put(el, 'opacity', String(up)));
        put(scene.querySelector<HTMLElement>('.hero-motion.rain'), 'opacity', String(1 - up));
        const said = clamp((up - 0.45) / 0.35);
        scene.style.setProperty('--shade', String(said));
        put(words, 'opacity', String(said));
        put(words, 'transform', `translateY(${24 * (1 - said)}px)`);
        put(words, 'visibility', said ? 'visible' : 'hidden');
      }

      // The clock reads each chapter's time when its heading is at 40% of the screen, and runs evenly in between
      const points = [{ y: top.top, m: start }];
      main.querySelectorAll<HTMLElement>('.story [data-time]').forEach((el) => points.push({ y: el.getBoundingClientRect().top, m: minutes(el.dataset.time!) }));
      const eye = vh * 0.4;
      let i = points.length - 1;
      while (i > 0 && points[i].y > eye) i--;
      const after = points[i + 1];
      const now = after ? points[i].m + (after.m - points[i].m) * clamp((eye - points[i].y) / (after.y - points[i].y)) : points[i].m;
      const text = `${String(Math.floor(now / 60) % 24).padStart(2, '0')}:${String(Math.floor(now % 60)).padStart(2, '0')}`;
      if (clock && clock.textContent !== text) clock.textContent = text;
      if (i !== chapter) {
        chapter = i;
        marks.forEach((li, n) => li.classList.toggle('on', n === i - 1));
      }
    };
    const onScroll = () => {
      queued ||= requestAnimationFrame(frame);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    frame();
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [root]);
};

/** A number that counts up once, when it scrolls into view. Screen readers get the final value. */
export const CountUp: React.FC<{ value: number; decimals?: number; locale: string }> = ({ value, decimals = 0, locale }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const format = (n: number) => n.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const final = format(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced.matches) return;
    let frame = 0;
    // starts at the first visible pixel, so nobody reads the zero it counts from
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        const began = performance.now();
        const tick = (now: number) => {
          const k = Math.min((now - began) / 900, 1);
          el.textContent = format(value * (1 - (1 - k) ** 4));
          if (k < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      }
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [final]);

  return (
    <>
      <span className="count-final">{final}</span>
      <span ref={ref} aria-hidden="true">
        {reduced.matches ? final : format(0)}
      </span>
    </>
  );
};

/**
 * A link to a project page where the clicked card's picture (or the paper card's diagram) grows into the
 * page's diagram frame. Browsers without view transitions, and reduced motion, navigate as a plain Link.
 */
export const MorphLink: React.FC<LinkProps> = ({ onClick, ...props }) => {
  const navigate = useNavigate();
  return (
    <Link
      {...props}
      onClick={(e) => {
        onClick?.(e);
        if (!document.startViewTransition || reduced.matches || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        // a project card's picture, or the pinned diagram when it shows this paper
        const card = e.currentTarget.closest('.project-card, .paper-card.on');
        (card?.closest('.research') ?? card)?.querySelector<HTMLElement>('.project-image, .research-art')?.style.setProperty('view-transition-name', 'case-art');
        document.startViewTransition(() => flushSync(() => navigate(props.to)));
      }}
    />
  );
};
