import React, { useState, useEffect, useRef, useMemo, useSyncExternalStore } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { POSTS, PROJECTS, SITE_METADATA } from '../data/siteData';
import { DawnSky, HeroMotion } from '../components/HeroMotion';
import { MotionToggle } from '../components/motion';
import { FlowParticles } from '../components/FlowParticles';
import { FLOWS } from '../data/flows';
import { GitHubPulse } from '../components/GitHubPulse';
import { useLang, Language, Localized } from '../i18n';
import { CountUp, holds, MorphLink, useStory } from '../components/story';

type Atmosphere = 'morning' | 'afternoon' | 'night';

const ATMOSPHERES: { id: Atmosphere; label: Localized; title: Localized }[] = [
  { id: 'morning', label: { en: 'DAWN', vi: 'SÁNG' }, title: { en: 'Morning light', vi: 'Ánh sáng ban mai' } },
  { id: 'afternoon', label: { en: 'DAY', vi: 'CHIỀU' }, title: { en: 'Afternoon glow', vi: 'Nắng chiều' } },
  { id: 'night', label: { en: 'NIGHT', vi: 'ĐÊM' }, title: { en: 'After hours', vi: 'Đêm muộn' } }
];

const FEATURED_PROJECTS = ['stock-multitask-transformer', 'vietsign-edge-ai', 'officeslm'].flatMap((slug) =>
  PROJECTS.filter((p) => p.slug === slug)
);

const LATEST_POSTS = 5;

// The home page is one night at the desk: every chapter has its hour, the last one is dawn
const NIGHT_BEGINS = '23:40';
const CHAPTERS = {
  research: { n: '01', time: '00:50', label: { en: 'RESEARCH', vi: 'NGHIÊN CỨU' } },
  built: { n: '02', time: '02:20', label: { en: 'BUILT', vi: 'DỰ ÁN' } },
  notes: { n: '03', time: '03:50', label: { en: 'NOTES', vi: 'BÀI VIẾT' } },
  about: { n: '04', time: '05:10', label: { en: 'ABOUT', vi: 'GIỚI THIỆU' } },
  hello: { n: '05', time: '06:00', label: { en: 'HELLO', vi: 'KẾT NỐI' } }
} satisfies Record<string, { n: string; time: string; label: Localized }>;

interface Stat {
  /** first number of a range, shown as "from–value" */
  from?: number;
  value: number;
  decimals?: number;
  pre?: string;
  post?: string;
  label: Localized;
}

/** slug = the project page, and the diagram in data/flows.ts */
const PAPERS: { slug: string; badge: Localized; green?: boolean; role: Localized; title: string; text: Localized; stats: Stat[]; links: { to: string; label: Localized; primary?: boolean; file?: boolean }[] }[] = [
  {
    slug: 'conflict-aware-rag-routing',
    badge: { en: "PUBLISHED IN IEEE XPLORE · IEEE IS'26", vi: "ĐÃ XUẤT BẢN TRÊN IEEE XPLORE · IEEE IS'26" },
    role: { en: "IEEE IS'26 · FIRST AUTHOR · CONFLICT-AWARE RAG ROUTING", vi: "IEEE IS'26 · TÁC GIẢ CHÍNH · CONFLICT-AWARE RAG ROUTING" },
    title: 'Conflict-Aware RAG Routing: Balancing Cost and Accuracy via Context Contradiction',
    text: {
      en: 'First-author paper presented at IEEE IS\'26 (The 13th IEEE International Conference on Intelligent Systems) and published in IEEE Xplore. Evaluated across 3,000 multi-hop questions (MuSiQue, HotpotQA, 2Wiki), the hybrid router saves ~35% of API calls while retaining 83.2%–92.2% of Always-LLM F1, and, in an exploratory high-RRF/high-conflict subgroup, gains +14.35 F1 over RRF on HotpotQA.',
      vi: 'Bài báo khoa học (tác giả chính) trình bày tại IEEE IS\'26 (The 13th IEEE International Conference on Intelligent Systems) và đã xuất bản trên IEEE Xplore. Đánh giá trên 3,000 câu hỏi multi-hop (MuSiQue, HotpotQA, 2Wiki), bộ định tuyến hybrid tiết kiệm ~35% chi phí gọi API trong khi giữ lại 83.2%–92.2% F1 của Always-LLM, và trong phân tích khám phá ở nhóm con RRF cao nhưng mâu thuẫn cao, tăng +14.35 F1 so với RRF trên HotpotQA.'
    },
    stats: [
      { value: 3000, label: { en: 'multi-hop questions', vi: 'câu hỏi multi-hop' } },
      { pre: '~', value: 35, post: '%', label: { en: 'fewer API calls', vi: 'ít lượt gọi API hơn' } },
      { from: 83.2, value: 92.2, decimals: 1, post: '%', label: { en: 'of Always-LLM F1 kept', vi: 'F1 của Always-LLM được giữ lại' } }
    ],
    links: [{ to: '/projects/conflict-aware-rag-routing', label: { en: "VIEW FULL IEEE IS'26 RESEARCH CASE STUDY →", vi: "XEM CHI TIẾT CÔNG BỐ KHOA HỌC IEEE IS'26 →" }, primary: true }]
  },
  {
    slug: 'finstar-data',
    badge: { en: 'IEEE COMNETSAT 2026 ACCEPTED', vi: 'IEEE COMNETSAT 2026 · ĐÃ CHẤP NHẬN' },
    role: { en: 'CO-FIRST AUTHOR · FINSTAR GRADUATION CAPSTONE', vi: 'ĐỒNG TÁC GIẢ CHÍNH · ĐỒ ÁN TỐT NGHIỆP FINSTAR' },
    title: 'FinSTAR-Data: An Auditable, Leakage-Resistant Multimodal Data Engineering Pipeline for Quantitative Finance in Emerging Markets',
    text: {
      en: 'Co-first-author paper accepted at IEEE COMNETSAT 2026, written for our FinSTAR graduation capstone: the data pipeline behind FinSTAR’s stock forecasts and verified Vietnamese explanations. It covers 48 Vietnamese equities (2020–2026), reconciles 80,832 OHLCV rows with point-in-time prices, extracts 1,226 scanned quarterly filings with a 3-node VLM cluster, and turns 78,006 news articles into 28,321 train-ready samples.',
      vi: 'Bài báo (đồng tác giả chính) được chấp nhận tại IEEE COMNETSAT 2026, phục vụ đồ án tốt nghiệp FinSTAR: pipeline dữ liệu đứng sau phần dự báo cổ phiếu và giải thích tiếng Việt có kiểm chứng của FinSTAR. Dữ liệu gồm 48 cổ phiếu Việt Nam (2020–2026), 80.832 dòng OHLCV đối soát kèm giá point-in-time, 1.226 báo cáo quý dạng scan trích xuất bằng cụm VLM 3 node, và 78.006 bài báo biến thành 28.321 mẫu sẵn sàng huấn luyện.'
    },
    stats: [
      { value: 80832, label: { en: 'OHLCV rows reconciled', vi: 'dòng OHLCV đối soát' } },
      { value: 1226, label: { en: 'scanned filings extracted', vi: 'báo cáo quý scan trích xuất' } },
      { value: 28321, label: { en: 'train-ready samples', vi: 'mẫu sẵn sàng huấn luyện' } }
    ],
    links: [
      { to: '/projects/finstar-data', label: { en: 'CASE STUDY →', vi: 'XEM CASE STUDY →' }, primary: true },
      { to: '/projects/stock-multitask-transformer', label: { en: 'FINSTAR CAPSTONE →', vi: 'ĐỒ ÁN FINSTAR →' } },
      { to: '/comnetsat_2026_finstar_data.pdf', label: { en: 'PDF ↓', vi: 'PDF ↓' }, file: true }
    ]
  },
  {
    slug: 'probabilistic-stock-breakout-vietnam',
    badge: { en: 'ICITDA 2026 ACCEPTED', vi: 'ICITDA 2026 · ĐÃ CHẤP NHẬN' },
    green: true,
    role: { en: 'CO-AUTHOR · QUANTITATIVE ML & FINANCE (ARCHIVE MANUSCRIPT)', vi: 'ĐỒNG TÁC GIẢ · ML ĐỊNH LƯỢNG & TÀI CHÍNH (BẢN LƯU TRỮ)' },
    title: 'Probabilistic Modeling of Stock Breakout Success in the Vietnamese Equity Market',
    text: {
      en: 'Co-authored research paper accepted at ICITDA 2026. Modeling consolidation breakouts with LightGBM and Minervini SEPA / VCP features on 255 liquid equities (HOSE/HNX, 2010–2026) under strict causal constraints. Achieved Precision@10 = 90.0% and 72.5% win rate at P > 0.8 on out-of-sample test data.',
      vi: 'Bài báo khoa học (đồng tác giả) được chấp nhận tại ICITDA 2026. Ứng dụng LightGBM kết hợp bộ đặc trưng SEPA / VCP nén biến động trên 255 cổ phiếu vốn hóa lớn VNINDEX (2010–2026), đạt Precision@10 = 90.0% và Win Rate 72.5% tại ngưỡng xác suất P > 0.8 trên tập out-of-sample.'
    },
    stats: [
      { value: 90, decimals: 1, post: '%', label: { en: 'Precision@10', vi: 'Precision@10' } },
      { value: 72.5, decimals: 1, post: '%', label: { en: 'win rate at P > 0.8', vi: 'win rate tại P > 0.8' } },
      { value: 255, label: { en: 'equities, 2010–2026', vi: 'cổ phiếu, 2010–2026' } }
    ],
    links: [
      { to: '/projects/probabilistic-stock-breakout-vietnam', label: { en: 'CASE STUDY →', vi: 'XEM CASE STUDY →' }, primary: true },
      { to: '/blog/probabilistic-stock-breakout-vietnam', label: { en: 'READ NOTE →', vi: 'ĐỌC BÀI VIẾT →' } },
      { to: '/icitda_2026_stock_breakout.pdf', label: { en: 'PDF ↓', vi: 'PDF ↓' }, file: true }
    ]
  }
];

const Stats: React.FC<{ stats: Stat[] }> = ({ stats }) => {
  const { lang, t } = useLang();
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  return (
    <dl className="paper-stats">
      {stats.map((s) => (
        <div key={s.label.en}>
          <dt>{t(s.label)}</dt>
          <dd>
            {s.pre}
            {s.from !== undefined && `${s.from.toLocaleString(locale, { minimumFractionDigits: s.decimals })}–`}
            <CountUp value={s.value} decimals={s.decimals} locale={locale} />
            {s.post}
          </dd>
        </div>
      ))}
    </dl>
  );
};

// Same width as the "Narrow screens" block in v2.css
const narrow = window.matchMedia('(max-width: 899px)');
const onNarrow = (listener: () => void) => {
  narrow.addEventListener('change', listener);
  return () => narrow.removeEventListener('change', listener);
};

/**
 * The three papers scroll by on the right; the diagram of the one in the middle of the screen stays pinned on the left.
 * Narrow screens pin nothing: each paper carries its own diagram.
 */
const Research: React.FC = () => {
  const { t } = useLang();
  const [active, setActive] = useState(0);
  const isNarrow = useSyncExternalStore(onNarrow, () => narrow.matches);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.paper))),
      { rootMargin: '-50% 0px -50% 0px' } // only the line across the middle of the screen counts
    );
    list.current?.querySelectorAll('article').forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);
  const art = (slug: string) => (
    <div className="research-art">
      <FlowParticles key={slug} flow={FLOWS[slug]} timed />
      <MotionToggle />
    </div>
  );

  return (
    <section className="research" aria-label={t({ en: 'Accepted papers', vi: 'Các bài báo được chấp nhận' })}>
      {!isNarrow && (
        <figure className="case-flow research-stage">
          {art(PAPERS[active].slug)}
          <figcaption>
            <b>
              {t({ en: 'HOW IT WORKS', vi: 'CÁCH HOẠT ĐỘNG' })} · {active + 1} / {PAPERS.length}
            </b>
            {t(FLOWS[PAPERS[active].slug].caption)}
          </figcaption>
        </figure>
      )}
      <div className="research-papers" ref={list}>
        {PAPERS.map((paper, i) => (
          <article key={paper.slug} data-paper={i} className={`paper-card${i === active ? ' on' : ''}`}>
            {isNarrow && art(paper.slug)}
            <p className="paper-meta">
              <span className={`paper-badge${paper.green ? ' green' : ''}`}>{t(paper.badge)}</span>
              {t(paper.role)}
            </p>
            <h3>{paper.title}</h3>
            <Stats stats={paper.stats} />
            <p>{t(paper.text)}</p>
            <div className="project-actions">
              {paper.links.map((link) =>
                link.file ? (
                  <a key={link.to} href={link.to} target="_blank" rel="noopener noreferrer" className="project-action-btn secondary">
                    {t(link.label)}
                  </a>
                ) : (
                  <MorphLink key={link.to} to={link.to} className={`project-action-btn ${link.primary ? 'primary' : 'secondary'}`}>
                    {t(link.label)}
                  </MorphLink>
                )
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

const ChapterHead: React.FC<{ chapter: keyof typeof CHAPTERS; note?: React.ReactNode; children: React.ReactNode }> = ({ chapter, note, children }) => {
  const { t } = useLang();
  const { n, time, label } = CHAPTERS[chapter];
  return (
    <header id={chapter} className="collections-head chapter-head" data-time={time}>
      <span>
        {n} / {t(label)}
        <time>{time}</time>
      </span>
      <h2>{children}</h2>
      {note && <p>{note}</p>}
    </header>
  );
};

export const HomePage: React.FC = () => {
  const [atmosphere, setAtmosphere] = useState<Atmosphere>('night');
  const { lang, t } = useLang();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('all');
  const cafeLightRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [isRevealed, setIsRevealed] = useState(false);
  const [showAllPosts, setShowAllPosts] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  useStory(mainRef);

  // Controlled game-style entrance reveal
  useEffect(() => {
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('boot-finished') ||
      window.sessionStorage.getItem('zafkiel-portfolio-booted')
    ) {
      const timer = setTimeout(() => setIsRevealed(true), 60);
      return () => clearTimeout(timer);
    }

    const onBootDone = () => setIsRevealed(true);
    window.addEventListener('boot-sequence-finished', onBootDone);
    const fallback = setTimeout(() => setIsRevealed(true), 1500);

    return () => {
      window.removeEventListener('boot-sequence-finished', onBootDone);
      clearTimeout(fallback);
    };
  }, []);

  // Open at the blog section for /#blog links and tag links from PostDetailPage
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tagParam = params.get('tag');
    if (tagParam) {
      setSelectedTag(tagParam);
    }
    if (tagParam || location.hash === '#blog') {
      const timer = setTimeout(() => {
        document.getElementById('blog')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [location]);

  // Load atmosphere from local storage
  useEffect(() => {
    const saved = localStorage.getItem('cafe-mood') as Atmosphere;
    const initial = saved && ['morning', 'afternoon', 'night'].includes(saved) ? saved : 'night';
    setAtmosphere(initial);
    document.documentElement.setAttribute('data-atmosphere', initial);
  }, []);

  // Atmospheric cursor light follow & hero boundary detection
  useEffect(() => {
    const el = cafeLightRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let animFrame: number;
    const heroEl = el.closest('.hero') as HTMLElement | null;

    const updateLight = (e?: PointerEvent) => {
      cancelAnimationFrame(animFrame);
      animFrame = requestAnimationFrame(() => {
        if (!heroEl) return;
        const rect = heroEl.getBoundingClientRect();

        // If hero is scrolled completely off the screen, hide hero light
        if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
          el.style.setProperty('--light-opacity', '0');
          document.body.classList.remove('in-hero');
          return;
        }

        if (e) {
          const isInside =
            e.clientX >= rect.left &&
            e.clientX <= rect.right &&
            e.clientY >= rect.top &&
            e.clientY <= rect.bottom;

          if (isInside) {
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            el.style.setProperty('--light-x', `${x.toFixed(1)}%`);
            el.style.setProperty('--light-y', `${y.toFixed(1)}%`);
            el.style.setProperty('--light-opacity', '1');
            document.body.classList.add('in-hero');
          } else {
            // Pointer is OUTSIDE the hero (e.g. scrolled down to articles or hovering nav)
            el.style.setProperty('--light-opacity', '0');
            document.body.classList.remove('in-hero');
          }
        } else {
          // Triggered on scroll
          if (rect.bottom <= 60) {
            el.style.setProperty('--light-opacity', '0');
            document.body.classList.remove('in-hero');
          }
        }
      });
    };

    const handlePointerMove = (e: PointerEvent) => updateLight(e);
    const handleScroll = () => updateLight();
    const handleMouseLeave = () => {
      el.style.setProperty('--light-opacity', '0');
      document.body.classList.remove('in-hero');
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      cancelAnimationFrame(animFrame);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.body.classList.remove('in-hero');
    };
  }, []);

  const changeAtmosphere = (mood: Atmosphere) => {
    setAtmosphere(mood);
    localStorage.setItem('cafe-mood', mood);
    document.documentElement.setAttribute('data-atmosphere', mood);
  };

  // Tags list
  const allTags = useMemo(() => {
    return Array.from(new Set(POSTS.flatMap((p) => p.tags || [])));
  }, []);

  // Filtered posts
  const filteredPosts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return POSTS.filter((p) => {
      const matchTag = selectedTag === 'all' || p.tags.includes(selectedTag);
      const text = `${t(p.title)} ${t(p.summary)} ${p.tags.join(' ')}`.toLowerCase();
      const matchQuery = !q || text.includes(q);
      return matchTag && matchQuery;
    });
  }, [searchQuery, selectedTag, t]);

  // A search or a tag shows every match, the plain page only the latest notes
  const isShortened = !showAllPosts && !searchQuery && selectedTag === 'all' && filteredPosts.length > LATEST_POSTS;

  // Group by year
  const postsByYear = useMemo(() => {
    return (isShortened ? filteredPosts.slice(0, LATEST_POSTS) : filteredPosts).reduce((acc, post) => {
      const year = new Date(post.date).getFullYear().toString();
      if (!acc[year]) acc[year] = [];
      acc[year].push(post);
      return acc;
    }, {} as Record<string, typeof POSTS>);
  }, [filteredPosts, isShortened]);

  const handleSurpriseMe = () => {
    const randomIndex = Math.floor(Math.random() * POSTS.length);
    navigate(`/blog/${POSTS[randomIndex].slug}`);
  };

  const totalReadingMinutes = POSTS.reduce((acc, p) => acc + p.readingTime, 0);

  return (
    <main id="index" ref={mainRef}>
      {/* HERO SECTION: pinned while the picture pushes in, then the first chapter slides over it (v2.css) */}
      <div className="hero-hold" data-time={NIGHT_BEGINS}>
      <section className={`hero hero-photo mood-${atmosphere}`} data-atmosphere={atmosphere}>
        <img
          alt={t({ en: 'Young woman writing in a cafe by a stained-glass window at night', vi: 'Cô gái ngồi viết trong quán cà phê bên cửa kính màu ban đêm' })}
          className="hero-photo-image"
          style={{
            position: 'absolute',
            height: '100%',
            width: '100%',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0
          }}
          src="/images/hero-home.webp"
        />
        {isRevealed && <HeroMotion key={atmosphere} scene={`home-${atmosphere}`} />}

        <div
          ref={cafeLightRef}
          className={`cafe-light mood-${atmosphere}`}
          aria-hidden="true"
        />

        <div className={`cafe-moods ${isRevealed ? 'hero-game-revealed' : 'hero-game-hidden'}`} aria-label={t({ en: 'Atmosphere', vi: 'Không khí' })}>
          <span>{t({ en: 'ATMOSPHERE', vi: 'KHÔNG KHÍ' })}</span>
          <div>
            {ATMOSPHERES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={atmosphere === item.id ? 'active' : ''}
                onClick={() => changeAtmosphere(item.id)}
                title={t(item.title)}
                aria-pressed={atmosphere === item.id}
              >
                {t(item.label)}
              </button>
            ))}
          </div>
        </div>

        <a
          className={`hero-scroll ${isRevealed ? 'hero-game-revealed' : 'hero-game-hidden'}`}
          href="#research"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('research')?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          <span>{t({ en: 'SCROLL TO EXPLORE', vi: 'CUỘN ĐỂ KHÁM PHÁ' })}</span>
          <i aria-hidden="true" />
        </a>

        <div className={`hero-copy ${isRevealed ? 'hero-game-revealed' : 'hero-game-hidden'}`}>
          <p className="eyebrow">
            <i /> {SITE_METADATA.eyebrow}
          </p>

          {/* Both languages share one grid cell so the hero height never changes on toggle */}
          <div className="localized-stack">
            {(['en', 'vi'] as Language[]).map((l) => (
              <div
                key={l}
                className="localized-copy"
                lang={l}
                aria-hidden={l !== lang}
              >
                <h1 className="localized-title">
                  {l === 'en' ? (
                    <>
                      LLMs, agents<br />
                      &amp; research at<br />
                      <em>FPT University.</em>
                    </>
                  ) : (
                    <>
                      Trí tuệ nhân tạo,<br />
                      hệ thống &amp; nghiên cứu<br />
                      tại <em>Đại học FPT.</em>
                    </>
                  )}
                </h1>

                <div className="intro">
                  <p>
                    {l === 'en' ? (
                      <>
                        Hello, I’m <strong>Đặng Phương Nam</strong> — known online as <strong>Zafkiel</strong>. I’m an <strong>Artificial Intelligence</strong> student at <strong>FPT University</strong> and <strong>first author of an IEEE IS'26 paper</strong> on cost-aware RAG routing. My thesis is defended; the degree is expected in Mar 2027.
                      </>
                    ) : (
                      <>
                        Xin chào, tôi là <strong>Đặng Phương Nam</strong> — biệt danh <strong>Zafkiel</strong>. Tôi là sinh viên ngành <strong>Trí tuệ Nhân tạo</strong> tại <strong>Đại học FPT</strong> và là <strong>tác giả chính của bài báo tại IEEE IS'26</strong> về định tuyến RAG tối ưu chi phí. Tôi đã bảo vệ khóa luận, dự kiến nhận bằng 3/2027.
                      </>
                    )}
                  </p>
                  <p>
                    {l === 'en' ? (
                      <>
                        I work on <strong>LLMs &amp; AI agents</strong>, and I’m also drawn to <strong>edge devices &amp; Green AI</strong>. I’m curious by nature and like building new ideas, especially when nobody is sure they will work. I’m open to <strong>AI engineering &amp; research roles</strong>.
                      </>
                    ) : (
                      <>
                        Tôi tập trung vào <strong>LLM &amp; AI agent</strong>, và cũng hứng thú với <strong>thiết bị biên &amp; Green AI</strong>. Tôi hay tò mò và thích dựng thử những ý tưởng mới, nhất là khi chưa ai chắc chúng sẽ thành công. Tôi đang tìm cơ hội ở vị trí <strong>AI Engineer &amp; nghiên cứu</strong>.
                      </>
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="hero-actions">
            <Link
              to="/projects"
              className="random-note"
              style={{
                textDecoration: 'none',
                color: 'var(--text)'
              }}
            >
              <i>✦</i> {lang === 'en' ? 'EXPLORE PROJECTS' : 'KHÁM PHÁ DỰ ÁN'} <span>→</span>
            </Link>
            <a
              href="/cv.pdf"
              target="_blank"
              download="Dang_Phuong_Nam_CV.pdf"
              className="random-note"
              style={{
                textDecoration: 'none',
                background: 'rgba(230, 155, 75, 0.16)',
                borderColor: 'var(--accent)',
                color: 'var(--text)'
              }}
              title="Download Curriculum Vitae (PDF)"
            >
              <i>📄</i> {lang === 'en' ? 'DOWNLOAD CV / RESUME' : 'TẢI CV / RESUME'} <span>↓</span>
            </a>
          </div>
        </div>
        <div className="hero-veil" aria-hidden="true" />
      </section>
      </div>

      <div className="story">
      <div className="story-sky" aria-hidden="true">
        <div className="story-view">
        <div className="story-night" />
        <div className="story-violet" />
        <div className="story-dawn-glow" />
        <div className="story-rail">
          <time className="story-clock">{NIGHT_BEGINS}</time>
          <ol>
            {Object.values(CHAPTERS).map((c) => (
              <li key={c.n}>{t(c.label)}</li>
            ))}
          </ol>
        </div>
        </div>
      </div>

      <ChapterHead
        chapter="research"
        note={t({
          en: "IEEE IS'26 as first author, IEEE COMNETSAT 2026 as co-first author, ICITDA 2026 as co-author.",
          vi: "IEEE IS'26 (tác giả chính), IEEE COMNETSAT 2026 (đồng tác giả chính), ICITDA 2026 (đồng tác giả)."
        })}
      >
        {t({ en: 'Three papers ', vi: 'Ba bài báo ' })}
        <em>{t({ en: 'accepted.', vi: 'được chấp nhận.' })}</em>
      </ChapterHead>

      <Research />

      {/* FEATURED PROJECTS: cards one under the other; pinned, the next card slides over the one before (v2.css) */}
      <section className="built" aria-label={t({ en: 'Selected projects', vi: 'Dự án nổi bật' })}>
        <ChapterHead chapter="built">
          {t({ en: 'Things made with ', vi: 'Những sản phẩm làm bằng ' })}
          <em>{t({ en: 'intention.', vi: 'cả tâm huyết.' })}</em>
        </ChapterHead>
        <div className="built-list">
          {FEATURED_PROJECTS.map((p, i) => (
            <MorphLink key={p.slug} to={`/projects/${p.slug}`} className="project-card built-card">
              <div className="project-image">
                <img src={p.image} alt="" loading="lazy" decoding="async" />
              </div>
              <div>
                <span>
                  0{i + 1} / 0{FEATURED_PROJECTS.length}
                </span>
                <h3>{t(p.name)}</h3>
                <p>{t(p.type)}</p>
              </div>
            </MorphLink>
          ))}
        </div>
        {/* outside the list: inside it, this row would pass under the last pinned card */}
        <Link to="/projects" className="built-all">
          <b>{PROJECTS.length}</b>
          <span>{t({ en: 'ALL PROJECTS →', vi: 'TẤT CẢ DỰ ÁN →' })}</span>
        </Link>
      </section>

      {/* GITHUB ACTIVITY & RESEARCH PULSE */}
      <GitHubPulse
        postsCount={POSTS.length}
        topicsCount={allTags.length}
        lang={lang}
      />

      <ChapterHead chapter="notes">
        {t({ en: 'What I ', vi: 'Những điều ' })}
        <em>{t({ en: 'learned.', vi: 'học được.' })}</em>
      </ChapterHead>

      {/* ARTICLES SHELF */}
      <section id="blog" className="articles reading-index">
        <div className="label">
          <span>{t({ en: 'SELECTED NOTES', vi: 'BÀI VIẾT CHỌN LỌC' })}</span>
          <span>({String(filteredPosts.length).padStart(2, '0')})</span>
        </div>

        <div className="index-tools">
          <label>
            <span>{t({ en: 'SEARCH THE SHELF', vi: 'TÌM TRÊN KỆ' })}</span>
            <input
              placeholder={t({ en: 'Title, model, idea, or topic…', vi: 'Tiêu đề, mô hình, ý tưởng hoặc chủ đề…' })}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedTag('all');
            }}
          >
            {t({ en: 'RESET', vi: 'ĐẶT LẠI' })}
          </button>
        </div>

        <div className="topic-bar" aria-label={t({ en: 'Filter articles', vi: 'Lọc bài viết' })}>
          <button
            type="button"
            className={selectedTag === 'all' ? 'active' : ''}
            onClick={() => setSelectedTag('all')}
          >
            {t({ en: 'ALL', vi: 'TẤT CẢ' })}
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={selectedTag === tag ? 'active' : ''}
              onClick={() => setSelectedTag(tag)}
            >
              #{tag}
            </button>
          ))}
        </div>

        {Object.keys(postsByYear)
          .sort((a, b) => Number(b) - Number(a))
          .map((year) => (
            <div key={year} className="year">
              <b>{year}</b>
              <div>
                {postsByYear[year].map((post) => {
                  const dateStr = new Date(post.date).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
                    month: 'short',
                    day: '2-digit'
                  }).toUpperCase();

                  return (
                    <Link key={post.slug} className="post" to={`/blog/${post.slug}`}>
                      <span>
                        <span>{t(post.title)}</span>
                        <small>{t(post.summary)}</small>
                      </span>
                      <time>
                        {dateStr}
                        <em>{post.readingTime} {t({ en: 'MIN', vi: 'PHÚT' })}</em>
                      </time>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        {isShortened && (
          <button type="button" className="random-note show-all-posts" onClick={() => setShowAllPosts(true)}>
            {t({ en: 'SHOW ALL NOTES', vi: 'XEM TẤT CẢ BÀI VIẾT' })} ({filteredPosts.length})
          </button>
        )}
      </section>

      {/* COLLECTIONS */}
      <section className="collections" aria-labelledby="collections-title">
        <div className="collections-head">
          <span>{t({ en: 'EXPLORE THE ARCHIVE', vi: 'KHÁM PHÁ KHO LƯU TRỮ' })}</span>
          <h2 id="collections-title">
            {t({ en: 'More than', vi: 'Không chỉ là' })} <em>{t({ en: 'notes.', vi: 'ghi chép.' })}</em>
          </h2>
          <p>{t({ en: 'Ideas become engineering projects, research findings, and collaborations.', vi: 'Ý tưởng trở thành dự án kỹ thuật, kết quả nghiên cứu và những lần hợp tác.' })}</p>
        </div>

        <div className="collections-list">
          <Link className="collection-card projects" to="/projects">
            <img
              alt={t({ en: 'Projects showcase', vi: 'Giới thiệu dự án' })}
              loading="lazy"
              decoding="async"
              style={{
                position: 'absolute',
                height: '100%',
                width: '100%',
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
                objectPosition: '52% center'
              }}
              src="/images/hero-projects.webp"
            />
            <div>
              <span>{t({ en: '01 / PROJECTS', vi: '01 / DỰ ÁN' })}</span>
              <h3>{t({ en: 'Things made with intention.', vi: 'Những sản phẩm làm bằng cả tâm huyết.' })}</h3>
              <p>{t({ en: 'Adaptive RAG routing, quantitative equity breakouts, multimodal SLMs, and Edge AI.', vi: 'Định tuyến RAG thích ứng, breakout cổ phiếu định lượng, SLM đa phương thức và Edge AI.' })}</p>
              <b>{t({ en: 'EXPLORE PROJECTS →', vi: 'XEM DỰ ÁN →' })}</b>
            </div>
          </Link>

          <Link className="collection-card photos" to="/education">
            <img
              alt={t({ en: 'Education and research credentials', vi: 'Học vấn và thành tích nghiên cứu' })}
              loading="lazy"
              decoding="async"
              style={{
                position: 'absolute',
                height: '100%',
                width: '100%',
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
                objectPosition: '63% center'
              }}
              src="/images/hero-photos.webp"
            />
            <div>
              <span>{t({ en: '02 / EDUCATION & CERTS', vi: '02 / HỌC VẤN & CHỨNG CHỈ' })}</span>
              <h3>{t({ en: 'Formal study & publications.', vi: 'Học tập & công bố khoa học.' })}</h3>
              <p>{t({ en: "FPT University AI major, IEEE IS'26 (first author), IEEE COMNETSAT 2026 (co-first author) & ICITDA 2026 conference research, and verified credentials.", vi: "Ngành AI tại Đại học FPT, bài báo IEEE IS'26 (tác giả chính), IEEE COMNETSAT 2026 (đồng tác giả chính) & ICITDA 2026, cùng các chứng chỉ đã xác minh." })}</p>
              <b>{t({ en: 'VIEW ACADEMIC RECORD →', vi: 'XEM HỒ SƠ HỌC TẬP →' })}</b>
            </div>
          </Link>

          <Link className="collection-card partners" to="/skills">
            <img
              alt={t({ en: 'Technical stack and infrastructure', vi: 'Công nghệ và hạ tầng' })}
              loading="lazy"
              decoding="async"
              style={{
                position: 'absolute',
                height: '100%',
                width: '100%',
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
                objectPosition: '50% center'
              }}
              src="/images/hero-partners.webp"
            />
            <div>
              <span>{t({ en: '03 / TECHNICAL STACK', vi: '03 / CÔNG NGHỆ' })}</span>
              <h3>{t({ en: 'Algorithms, models & hardware.', vi: 'Thuật toán, mô hình & phần cứng.' })}</h3>
              <p>{t({ en: 'PyTorch, LLM routing pipelines, cross-encoders, and GPU/edge compute runtimes.', vi: 'PyTorch, pipeline định tuyến LLM, cross-encoder và môi trường tính toán GPU/edge.' })}</p>
              <b>{t({ en: 'EXPLORE TECH STACK →', vi: 'XEM CÔNG NGHỆ →' })}</b>
            </div>
          </Link>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="about" data-time={CHAPTERS.about.time}>
        <span>
          {CHAPTERS.about.n} / {t(CHAPTERS.about.label)}
          <time>{CHAPTERS.about.time}</time>
        </span>
        <div>
          <h2>
            {lang === 'en' ? (
              <>
                A quiet corner for <em>AI engineering, research notes, systems</em> and the ideas I build with intention.
              </>
            ) : (
              <>
                Một góc nhỏ dành cho <em>kỹ thuật AI, ghi chép nghiên cứu, hệ thống</em> và những ý tưởng tôi dồn tâm huyết xây dựng.
              </>
            )}
          </h2>
          <p className="about-note">
            {lang === 'en' ? (
              <>
                Away from the terminal, I’m an avid anime fan and gamer, and I hit the gym regularly to stay disciplined —
                an honest way to “touch grass” after long stretches in front of the screen. This site is where I archive
                prototypes, research notes and things I’ve learned.
              </>
            ) : (
              <>
                Rời khỏi màn hình máy tính, tôi thích xem anime, chơi game và duy trì tập gym đều đặn để rèn tính kỷ luật —
                một cách “chạm cỏ” sau những giờ dài làm việc với code và dữ liệu. Đây là nơi tôi lưu trữ các thử nghiệm,
                ghi chép nghiên cứu và những điều mình học được.
              </>
            )}
          </p>
          <dl className="about-favourites">
            <div>
              <dt>{t({ en: 'MUSIC I LOVE', vi: 'NHẠC TÔI THÍCH' })}</dt>
              <dd>{t({ en: 'Classical piano', vi: 'Piano cổ điển' })}</dd>
              <dd>{t({ en: 'Studio Ghibli soundtracks', vi: 'Nhạc phim Ghibli' })}</dd>
              <dd>RADWIMPS</dd>
            </div>
            <div>
              <dt>{t({ en: 'ANIME I’M A DIE-HARD FAN OF', vi: 'ANIME TÔI LÀ FAN CỨNG' })}</dt>
              <dd>Steins;Gate</dd>
              <dd>Sword Art Online</dd>
              <dd>Attack on Titan</dd>
            </div>
          </dl>
          <p>
            <Link to="/education">{t({ en: 'ACADEMIC RECORD ↗', vi: 'HỒ SƠ HỌC TẬP ↗' })}</Link>
            <Link to="/skills">{t({ en: 'TECH STACK ↗', vi: 'CÔNG NGHỆ ↗' })}</Link>
            <Link to="/contact">{t({ en: 'LET’S CONNECT ↗', vi: 'KẾT NỐI ↗' })}</Link>
          </p>
        </div>
      </section>
      {/* CAMPFIRE RESEARCH & COLLABORATION SPOTLIGHT */}
      {/* LAST CHAPTER: the same window, pinned while the scroll turns the night into dawn (v2.css, useStory) */}
      <div className="dawn-hold">
      <i className="dawn-mark" data-time={CHAPTERS.hello.time} />
      <section className="story-dawn">
        <img className="story-dawn-image night" src="/images/hero-home.webp" alt="" loading="lazy" decoding="async" />
        <img className="story-dawn-image dawn" src="/images/hero-home.webp" alt="" loading="lazy" decoding="async" />
        <DawnSky />
        <div className="story-dawn-sun" />
        {holds.matches && <HeroMotion scene="home-night" className="rain" />}
        <HeroMotion scene="home-morning" className="flies" />
        <div className="story-dawn-copy">
          <p className="chapter-stamp">
            {CHAPTERS.hello.n} / {t(CHAPTERS.hello.label)}
            <time>{CHAPTERS.hello.time}</time>
          </p>
      <div className="partner-intro" aria-label={t({ en: 'Collaboration and research partnerships', vi: 'Hợp tác và nghiên cứu' })}>
        <div className="partner-intro-aside">
          <span>{lang === 'en' ? 'OPEN TO SELECT COLLABORATIONS' : 'MỞ RỘNG HỢP TÁC & NGHIÊN CỨU'}</span>
          <div className="fire-gif-frame">
            <img
              src="/images/collaboration-fire.gif"
              alt={t({ en: 'Animated pixel-art fireplace Calcifer', vi: 'Ảnh động lò lửa Calcifer phong cách pixel' })}
              width={180}
              height={180}
              loading="lazy"
            />
            <span className="fire-glow" aria-hidden="true" />
          </div>
        </div>
        <div className="partner-intro-copy">
          <p className="eyebrow">
            <i /> {lang === 'en' ? 'COLLABORATION & OPEN IDEAS' : 'HỢP TÁC & Ý TƯỞNG CỞI MỞ'}
          </p>
          <h2>
            {lang === 'en' ? (
              <>
                For research labs &amp; engineering teams with <em>problems worth solving.</em>
              </>
            ) : (
              <>
                Dành cho các phòng lab &amp; đội ngũ kỹ thuật cùng <em>giải những bài toán đáng giá.</em>
              </>
            )}
          </h2>
          <p>
            {lang === 'en'
              ? 'From multimodal deep learning architectures and adaptive RAG routing to Edge AI deployment and interactive AI systems—I am open to research collaborations, internships, and full-time AI engineering roles.'
              : 'Từ kiến trúc Deep Learning đa phương thức, định tuyến RAG thích ứng đến tối ưu hóa Edge AI và hệ thống AI tương tác—tôi sẵn sàng cho các cơ hội hợp tác nghiên cứu, thực tập và vị trí AI Engineer toàn thời gian.'}
          </p>
          <div className="partner-actions">
            <Link to="/contact" className="partner-btn primary">
              {lang === 'en' ? 'START A CONVERSATION →' : 'KẾT NỐI NGAY →'}
            </Link>
            <a
              href="mailto:dphuongthuy7@gmail.com"
              className="partner-btn secondary"
            >
              dphuongthuy7@gmail.com ↗
            </a>
            <a
              href="/cv.pdf"
              target="_blank"
              download="Dang_Phuong_Nam_CV.pdf"
              className="partner-btn secondary"
            >
              {lang === 'en' ? 'DOWNLOAD CV ↓' : 'TẢI CV (PDF) ↓'}
            </a>
          </div>
        </div>
      </div>
        </div>
      </section>
      </div>

      </div>
    </main>
  );
};
