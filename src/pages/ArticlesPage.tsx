import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  ArrowLeft,
  Bookmark,
  Share2,
  Check,
  BookOpen,
  ArrowRight,
  Type
} from 'lucide-react';
import { ThemeConfig, ArticleCategory, ArticleSourceType, NewsArticle } from '../types';
import { ARTICLE_CATEGORIES, ARTICLE_SOURCE_TYPES } from '../data/categories';
import { getArticles, getArticleBySlug } from '../data/api';

interface ArticlesPageProps {
  config: ThemeConfig;
}

const BOOKMARKS_KEY = 'rauth_saved_articles';

export const ArticlesPage: React.FC<ArticlesPageProps> = ({ config }) => {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const isDark = config.themeMode === 'dark';

  const [selectedCategory, setSelectedCategory] = useState<ArticleCategory>('All');
  const [selectedSource, setSelectedSource] = useState<ArticleSourceType>('All Sources');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [activeArticle, setActiveArticle] = useState<NewsArticle | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARKS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Reader settings & scroll progress
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [readProgress, setReadProgress] = useState(0);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    if (slug) {
      Promise.all([getArticleBySlug(slug), getArticles({ page: 1, pageSize: 20 })])
        .then(([single, list]) => {
          if (!active) return;
          setArticles(list);
          setActiveArticle(single || list.find((a) => a.slug === slug || a.id === slug));
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    } else {
      setActiveArticle(undefined);
      getArticles({ page: 1, pageSize: 40 })
        .then((list) => {
          if (active) setArticles(list);
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(savedIds));
  }, [savedIds]);

  useEffect(() => {
    if (activeArticle) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setReadProgress(0);
    }
  }, [activeArticle?.id]);

  useEffect(() => {
    if (!activeArticle) return;
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        setReadProgress(Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100))));
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeArticle]);

  const toggleSave = (articleId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSavedIds((prev) =>
      prev.includes(articleId) ? prev.filter((id) => id !== articleId) : [...prev, articleId]
    );
  };

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((article) => {
      if (showSavedOnly && !savedIds.includes(article.id)) return false;
      if (selectedCategory !== 'All' && article.category !== selectedCategory) return false;
      if (selectedSource !== 'All Sources' && article.sourceType !== selectedSource) return false;
      if (q) {
        const haystack = `${article.title} ${article.deck} ${article.publication} ${article.author} ${article.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [articles, selectedCategory, selectedSource, searchQuery, showSavedOnly, savedIds]);

  const openArticle = (article: NewsArticle) => {
    navigate(`/articles/${article.slug}`);
  };

  const handleShareArticle = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2200);
  };

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedSource('All Sources');
    setSearchQuery('');
    setShowSavedOnly(false);
  };

  if (slug && isLoading) {
    return (
      <div
        className={`min-h-screen pb-24 transition-colors ${
          isDark ? 'bg-[#0f0f0f] text-stone-100' : 'bg-[#FBF9F5] text-stone-900'
        }`}
      >
        <div className="max-w-[1160px] mx-auto px-4 sm:px-8 pt-10 space-y-6 animate-pulse">
          <div className={`h-4 w-28 rounded ${isDark ? 'bg-[#1f1f1f]' : 'bg-stone-200'}`} />
          <div className={`h-10 w-3/4 rounded ${isDark ? 'bg-[#1f1f1f]' : 'bg-stone-200'}`} />
          <div className={`h-6 w-2/3 rounded ${isDark ? 'bg-[#1f1f1f]' : 'bg-stone-200'}`} />
          <div className={`aspect-video max-w-2xl rounded-xl ${isDark ? 'bg-[#181818]' : 'bg-stone-200'}`} />
        </div>
      </div>
    );
  }

  if (slug && !isLoading && !activeArticle) {
    return (
      <div
        className={`min-h-screen pb-24 transition-colors ${
          isDark ? 'bg-[#0f0f0f] text-stone-100' : 'bg-[#FBF9F5] text-stone-900'
        }`}
      >
        <div className="max-w-2xl mx-auto px-4 pt-20 text-center space-y-4">
          <BookOpen className="w-10 h-10 text-stone-500 mx-auto" />
          <h1 style={{ fontFamily: "'Fraunces', Georgia, serif" }} className="text-2xl font-bold">
            Article not found
          </h1>
          <p className={`text-sm ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
            This dispatch may have been archived or removed.
          </p>
          <button
            type="button"
            onClick={() => navigate('/articles')}
            className="px-5 py-2.5 rounded-lg bg-[#FF6A39] hover:bg-[#ff7d54] text-white text-xs font-semibold cursor-pointer"
          >
            Back to Articles
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: DEDICATED LONG-FORM READER CANVAS
  // =========================================================================
  if (activeArticle) {
    const isSaved = savedIds.includes(activeArticle.id);
    const relatedArticles = articles.filter(
      (a) => a.id !== activeArticle.id && (a.category === activeArticle.category || a.sourceType === activeArticle.sourceType)
    ).slice(0, 4);

    const proseSizeClass =
      fontSize === 'sm'
        ? 'text-[15px] leading-relaxed'
        : fontSize === 'lg'
        ? 'text-[19px] leading-loose'
        : 'text-[17px] leading-[1.8]';

    return (
      <div
        className={`min-h-screen pb-24 transition-colors ${
          isDark ? 'bg-[#0f0f0f] text-stone-100' : 'bg-[#FBF9F5] text-stone-900'
        }`}
      >
        {/* Reading Progress Bar */}
        <div className="fixed top-14 left-0 right-0 h-[2px] z-40 bg-transparent pointer-events-none">
          <div
            className="h-full bg-[#FF6A39] transition-all duration-150"
            style={{ width: `${readProgress}%` }}
          />
        </div>

        <div className="max-w-[1160px] mx-auto px-4 sm:px-8 pt-6">
          {/* Reader Utility Bar */}
          <div
            className={`flex flex-wrap items-center justify-between gap-4 pb-5 mb-8 border-b ${
              isDark ? 'border-[#272727]' : 'border-stone-200'
            }`}
          >
            <button
              type="button"
              onClick={() => navigate('/articles')}
              className={`inline-flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                isDark ? 'text-stone-300 hover:text-white' : 'text-stone-600 hover:text-stone-950'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Articles</span>
            </button>

            <div className="flex items-center gap-3">
              {/* Font Size Control */}
              <div
                className={`flex items-center gap-1 p-1 rounded-lg border ${
                  isDark ? 'bg-[#171717] border-[#2a2a2a]' : 'bg-stone-100 border-stone-200'
                }`}
                aria-label="Reading text size"
              >
                <Type className="w-3.5 h-3.5 mx-1.5 text-stone-400" />
                {(['sm', 'md', 'lg'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontSize(sz)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold uppercase transition-colors cursor-pointer ${
                      fontSize === sz
                        ? isDark
                          ? 'bg-[#2a2a2a] text-white'
                          : 'bg-white text-stone-900 shadow-xs'
                        : isDark
                        ? 'text-stone-400 hover:text-stone-200'
                        : 'text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={(e) => toggleSave(activeArticle.id, e)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isSaved
                    ? 'border-[#FF6A39] text-[#FF6A39] bg-[#FF6A39]/10'
                    : isDark
                    ? 'border-[#2a2a2a] text-stone-300 hover:text-white hover:bg-[#1a1a1a]'
                    : 'border-stone-300 text-stone-700 hover:bg-stone-100'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handleShareArticle}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isDark
                    ? 'border-[#2a2a2a] text-stone-300 hover:text-white hover:bg-[#1a1a1a]'
                    : 'border-stone-300 text-stone-700 hover:bg-stone-100'
                }`}
              >
                {copiedShare ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" />
                )}
                <span>{copiedShare ? 'Link copied' : 'Share'}</span>
              </button>
            </div>
          </div>

          {/* Two-Column Asymmetric Reading Canvas (70% Body / 30% Margin Notes) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Main Editorial Column */}
            <article className="lg:col-span-8 max-w-2xl">
              {/* Quiet Metadata Line (Zero-Pill) */}
              <div
                className={`flex flex-wrap items-center gap-2 text-xs uppercase tracking-widest mb-4 ${
                  isDark ? 'text-stone-400' : 'text-stone-500'
                }`}
              >
                <span className="font-semibold text-[#FF6A39]">{activeArticle.publication}</span>
                <span aria-hidden="true">·</span>
                <span>{activeArticle.category}</span>
                <span aria-hidden="true">·</span>
                <span>{activeArticle.publishedDate}</span>
                <span aria-hidden="true">·</span>
                <span>{activeArticle.readTime}</span>
              </div>

              <h1
                style={{ fontFamily: "'Fraunces', Georgia, serif", textWrap: 'balance' }}
                className={`text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.15] tracking-tight mb-4 ${
                  isDark ? 'text-white' : 'text-stone-950'
                }`}
              >
                {activeArticle.title}
              </h1>

              <p
                style={{ fontFamily: "'Lora', Georgia, serif" }}
                className={`text-lg sm:text-xl leading-relaxed mb-6 ${
                  isDark ? 'text-stone-300' : 'text-stone-700'
                }`}
              >
                {activeArticle.deck}
              </p>

              {/* Author Byline */}
              <div
                className={`flex items-center justify-between py-4 mb-8 border-y ${
                  isDark ? 'border-[#272727]' : 'border-stone-200'
                }`}
              >
                <div>
                  <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                    By {activeArticle.author}
                  </p>
                  <p className={`text-xs ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                    {activeArticle.authorRole} · {activeArticle.sourceType}
                  </p>
                </div>
                <span className={`text-xs font-mono tabular-nums ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                  {readProgress}% read
                </span>
              </div>

              {/* Cover Figure */}
              {activeArticle.coverImage && (
                <figure className="mb-9">
                  <div
                    className={`rounded-xl overflow-hidden border ${
                      isDark ? 'border-[#2a2a2a] bg-[#161616]' : 'border-stone-200 bg-stone-100'
                    }`}
                  >
                    <img
                      src={activeArticle.coverImage}
                      alt={activeArticle.title}
                      referrerPolicy="no-referrer"
                      className="w-full aspect-video object-cover"
                    />
                  </div>
                  {activeArticle.figureCaption && (
                    <figcaption
                      style={{ fontFamily: "'Lora', Georgia, serif" }}
                      className={`mt-2.5 text-xs italic ${
                        isDark ? 'text-stone-400' : 'text-stone-500'
                      }`}
                    >
                      {activeArticle.figureCaption}
                    </figcaption>
                  )}
                </figure>
              )}

              {/* Article Body Paragraphs */}
              <div
                style={{ fontFamily: "'Lora', Georgia, serif" }}
                className={`space-y-6 ${proseSizeClass} ${isDark ? 'text-stone-200' : 'text-stone-800'}`}
              >
                {activeArticle.paragraphs.map((para, index) => (
                  <React.Fragment key={index}>
                    <p
                      className={
                        index === 0
                          ? 'first-letter:text-5xl first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none first-letter:text-[#FF6A39]'
                          : ''
                      }
                    >
                      {para}
                    </p>

                    {/* Pull Quote inserted naturally after paragraph 2 */}
                    {index === 1 && (
                      <blockquote
                        style={{ fontFamily: "'Fraunces', Georgia, serif" }}
                        className={`my-8 py-6 px-2 text-center border-y text-xl sm:text-2xl italic leading-snug ${
                          isDark
                            ? 'border-[#2a2a2a] text-stone-100'
                            : 'border-stone-300 text-stone-900'
                        }`}
                      >
                        &ldquo;{activeArticle.pullQuote}&rdquo;
                      </blockquote>
                    )}
                  </React.Fragment>
                ))}
              </div>

              {/* Footnotes */}
              {activeArticle.footnotes && activeArticle.footnotes.length > 0 && (
                <div
                  className={`mt-12 pt-6 border-t space-y-1.5 text-xs ${
                    isDark ? 'border-[#272727] text-stone-400' : 'border-stone-200 text-stone-500'
                  }`}
                >
                  <p className="font-semibold uppercase tracking-widest mb-2">Sources &amp; Notes</p>
                  {activeArticle.footnotes.map((note, idx) => (
                    <p key={idx}>{note}</p>
                  ))}
                </div>
              )}
            </article>

            {/* Right Margin Rail (30% Marginalia & Related Dispatches) */}
            <aside className="lg:col-span-4 space-y-8 lg:sticky lg:top-20">
              {/* Key Takeaways Box */}
              <div
                className={`p-5 rounded-xl border space-y-3 ${
                  isDark ? 'bg-[#151515] border-[#262626]' : 'bg-white border-stone-200'
                }`}
              >
                <p
                  className={`text-xs font-semibold uppercase tracking-widest ${
                    isDark ? 'text-stone-400' : 'text-stone-500'
                  }`}
                >
                  Dispatch Summary
                </p>
                <ul className={`space-y-3 text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                  {activeArticle.keyTakeaways.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs text-[#FF6A39] mt-0.5 tabular-nums">
                        0{idx + 1}.
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Related Stories */}
              <div
                className={`pt-6 border-t space-y-4 ${
                  isDark ? 'border-[#262626]' : 'border-stone-200'
                }`}
              >
                <p
                  className={`text-xs font-semibold uppercase tracking-widest ${
                    isDark ? 'text-stone-400' : 'text-stone-500'
                  }`}
                >
                  More in {activeArticle.category} &amp; {activeArticle.sourceType}
                </p>

                <div className="divide-y divide-[#262626]/60">
                  {relatedArticles.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => openArticle(rel)}
                      className="w-full py-3.5 text-left group cursor-pointer block"
                    >
                      <p
                        className={`text-[11px] uppercase tracking-wider mb-1 ${
                          isDark ? 'text-stone-400' : 'text-stone-500'
                        }`}
                      >
                        {rel.publication} · {rel.readTime}
                      </p>
                      <h4
                        style={{ fontFamily: "'Fraunces', Georgia, serif" }}
                        className={`text-sm font-semibold leading-snug group-hover:text-[#FF6A39] transition-colors ${
                          isDark ? 'text-stone-100' : 'text-stone-900'
                        }`}
                      >
                        {rel.title}
                      </h4>
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: NEWSSTAND & INDEPENDENT PRESS FRONT PAGE
  // =========================================================================
  const isDefaultView =
    selectedCategory === 'All' &&
    selectedSource === 'All Sources' &&
    !searchQuery.trim() &&
    !showSavedOnly;

  const leadStory = isDefaultView ? filteredArticles[0] : null;
  const secondaryPhotoStories = isDefaultView
    ? filteredArticles.slice(1, 4)
    : filteredArticles.filter((a) => Boolean(a.coverImage));
  const archiveStories = isDefaultView
    ? filteredArticles.slice(4)
    : filteredArticles.filter((a) => !a.coverImage);

  return (
    <div
      className={`min-h-screen pb-24 transition-colors ${
        isDark ? 'bg-[#0f0f0f] text-stone-100' : 'bg-[#FBF9F5] text-stone-900'
      }`}
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-8 pt-6 space-y-8">
        {/* Masthead Header & Search Controls */}
        <header
          className={`pb-6 border-b space-y-5 ${
            isDark ? 'border-[#272727]' : 'border-stone-200'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div
                className={`flex items-center gap-2 text-xs uppercase tracking-widest ${
                  isDark ? 'text-stone-400' : 'text-stone-500'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 text-[#FF6A39]" />
                <span>Rauth Press &amp; Independent Media</span>
                <span aria-hidden="true">·</span>
                <span>Daily Edition</span>
              </div>
              <h1
                style={{ fontFamily: "'Fraunces', Georgia, serif", textWrap: 'balance' }}
                className={`text-3xl sm:text-4xl font-bold tracking-tight ${
                  isDark ? 'text-white' : 'text-stone-950'
                }`}
              >
                Articles &amp; Long-Form Dispatches
              </h1>
              <p className={`text-sm max-w-2xl ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
                Independent journalism, investigative reports, global wire coverage, and deep-dive essays—organized by beat and publication.
              </p>
            </div>

            {/* Search Input, Source Type Filter & Saved Filter */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border w-full sm:w-72 transition-colors ${
                  isDark
                    ? 'bg-[#161616] border-[#2e2e2e] focus-within:border-[#FF6A39]'
                    : 'bg-white border-stone-300 focus-within:border-[#FF6A39]'
                }`}
              >
                <Search className="w-4 h-4 text-stone-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search articles, outlets, authors..."
                  className="flex-1 bg-transparent text-xs outline-none placeholder:text-stone-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="text-stone-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={selectedSource}
                onChange={(e) => setSelectedSource(e.target.value as ArticleSourceType)}
                aria-label="Filter by publication source type"
                className={`px-3 py-2 rounded-lg border text-xs font-medium outline-none cursor-pointer ${
                  isDark
                    ? 'bg-[#161616] border-[#2e2e2e] text-stone-200 focus:border-[#FF6A39]'
                    : 'bg-white border-stone-300 text-stone-800 focus:border-[#FF6A39]'
                }`}
              >
                {ARTICLE_SOURCE_TYPES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowSavedOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  showSavedOnly
                    ? 'bg-[#FF6A39] border-[#FF6A39] text-white'
                    : isDark
                    ? 'bg-[#161616] border-[#2e2e2e] text-stone-300 hover:text-white'
                    : 'bg-white border-stone-300 text-stone-700 hover:bg-stone-100'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${showSavedOnly ? 'fill-current' : ''}`} />
                <span>Saved ({savedIds.length})</span>
              </button>
            </div>
          </div>

          {/* Interactive Category Filter Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {ARTICLE_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FF6A39] text-white'
                      : isDark
                      ? 'bg-[#181818] text-stone-300 hover:bg-[#242424] hover:text-white'
                      : 'bg-stone-200/70 text-stone-700 hover:bg-stone-200 hover:text-stone-950'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </header>

        {/* Loading Skeleton or Empty State */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7 animate-pulse">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="space-y-3">
                <div className={`aspect-[4/3] rounded-xl ${isDark ? 'bg-[#181818]' : 'bg-stone-200'}`} />
                <div className={`h-4 w-4/5 rounded ${isDark ? 'bg-[#1c1c1c]' : 'bg-stone-200'}`} />
                <div className={`h-3 w-2/3 rounded ${isDark ? 'bg-[#1c1c1c]' : 'bg-stone-200'}`} />
              </div>
            ))}
          </div>
        ) : filteredArticles.length === 0 ? (
          <div
            className={`py-20 px-6 rounded-2xl border text-center space-y-3 ${
              isDark ? 'bg-[#151515] border-[#262626]' : 'bg-white border-stone-200'
            }`}
          >
            <BookOpen className="w-10 h-10 text-stone-500 mx-auto" />
            <h2
              style={{ fontFamily: "'Fraunces', Georgia, serif" }}
              className="text-xl font-bold"
            >
              No matching dispatches found
            </h2>
            <p className={`text-sm max-w-md mx-auto ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
              Try clearing your search terms or switching to another news category or source desk.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 px-4 py-2 rounded-lg bg-[#FF6A39] hover:bg-[#ff7d54] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="space-y-12">
            {/* TIER 1: LEAD STORY SPLIT */}
            {leadStory && (
              <section
                onClick={() => openArticle(leadStory)}
                className={`grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pb-10 border-b cursor-pointer group ${
                  isDark ? 'border-[#272727]' : 'border-stone-200'
                }`}
              >
                <div className="lg:col-span-7 overflow-hidden rounded-xl border border-black/10 dark:border-white/10">
                  {leadStory.coverImage && (
                    <img
                      src={leadStory.coverImage}
                      alt={leadStory.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full min-h-[260px] max-h-[420px] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  )}
                </div>

                <div className="lg:col-span-5 flex flex-col justify-between py-1 space-y-5">
                  <div className="space-y-3">
                    <div
                      className={`flex flex-wrap items-center gap-2 text-xs uppercase tracking-widest ${
                        isDark ? 'text-stone-400' : 'text-stone-500'
                      }`}
                    >
                      <span className="font-semibold text-[#FF6A39]">{leadStory.publication}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadStory.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadStory.readTime}</span>
                    </div>

                    <h2
                      style={{ fontFamily: "'Fraunces', Georgia, serif", textWrap: 'balance' }}
                      className={`text-2xl sm:text-3xl font-bold leading-tight group-hover:text-[#FF6A39] transition-colors ${
                        isDark ? 'text-white' : 'text-stone-950'
                      }`}
                    >
                      {leadStory.title}
                    </h2>

                    <p
                      style={{ fontFamily: "'Lora', Georgia, serif" }}
                      className={`text-sm sm:text-base leading-relaxed ${
                        isDark ? 'text-stone-300' : 'text-stone-700'
                      }`}
                    >
                      {leadStory.deck}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-white/10">
                    <div className={`text-xs ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
                      <span className="font-semibold">{leadStory.author}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{leadStory.publishedDate}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={(e) => toggleSave(leadStory.id, e)}
                        aria-label="Bookmark article"
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          savedIds.includes(leadStory.id)
                            ? 'text-[#FF6A39]'
                            : 'text-stone-400 hover:text-white'
                        }`}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${savedIds.includes(leadStory.id) ? 'fill-current' : ''}`}
                        />
                      </button>

                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF6A39]">
                        <span>Read dispatch</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* TIER 2: PHOTOGRAPHIC FEATURE CARDS */}
            {secondaryPhotoStories.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2
                    className={`text-xs font-semibold uppercase tracking-widest ${
                      isDark ? 'text-stone-400' : 'text-stone-500'
                    }`}
                  >
                    {isDefaultView ? 'Featured Journalism & Science' : `Matching Features (${filteredArticles.length})`}
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                  {secondaryPhotoStories.map((article) => {
                    const isSaved = savedIds.includes(article.id);
                    return (
                      <article
                        key={article.id}
                        onClick={() => openArticle(article)}
                        className="flex flex-col justify-between space-y-3.5 cursor-pointer group"
                      >
                        <div className="space-y-3">
                          {article.coverImage && (
                            <div
                              className={`aspect-[4/3] rounded-xl overflow-hidden border ${
                                isDark ? 'border-[#272727] bg-[#161616]' : 'border-stone-200 bg-stone-100'
                              }`}
                            >
                              <img
                                src={article.coverImage}
                                alt={article.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                              />
                            </div>
                          )}

                          <div
                            className={`flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-wider ${
                              isDark ? 'text-stone-400' : 'text-stone-500'
                            }`}
                          >
                            <span className="font-semibold text-[#FF6A39]">{article.publication}</span>
                            <span aria-hidden="true">·</span>
                            <span>{article.category}</span>
                          </div>

                          <h3
                            style={{ fontFamily: "'Fraunces', Georgia, serif", textWrap: 'balance' }}
                            className={`text-lg font-bold leading-snug group-hover:text-[#FF6A39] transition-colors ${
                              isDark ? 'text-white' : 'text-stone-950'
                            }`}
                          >
                            {article.title}
                          </h3>

                          <p
                            className={`text-xs leading-relaxed line-clamp-3 ${
                              isDark ? 'text-stone-400' : 'text-stone-600'
                            }`}
                          >
                            {article.deck}
                          </p>
                        </div>

                        <div
                          className={`pt-2 flex items-center justify-between text-[11px] ${
                            isDark ? 'text-stone-400' : 'text-stone-500'
                          }`}
                        >
                          <span>
                            {article.author} · {article.readTime}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => toggleSave(article.id, e)}
                            aria-label="Save article"
                            className={`p-1 rounded transition-colors cursor-pointer ${
                              isSaved ? 'text-[#FF6A39]' : 'hover:text-white'
                            }`}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* TIER 3: TEXT-LED WIRE & INDEPENDENT MEDIA DISPATCHES */}
            {archiveStories.length > 0 && (
              <section
                className={`pt-8 border-t space-y-5 ${
                  isDark ? 'border-[#272727]' : 'border-stone-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h2
                    className={`text-xs font-semibold uppercase tracking-widest ${
                      isDark ? 'text-stone-400' : 'text-stone-500'
                    }`}
                  >
                    Independent Wire, Investigations &amp; Essays
                  </h2>
                </div>

                <div
                  className={`grid grid-cols-1 md:grid-cols-2 gap-x-10 divide-y ${
                    isDark ? 'divide-[#242424]' : 'divide-stone-200'
                  }`}
                >
                  {archiveStories.map((article) => {
                    const isSaved = savedIds.includes(article.id);
                    return (
                      <article
                        key={article.id}
                        onClick={() => openArticle(article)}
                        className="py-5 flex flex-col justify-between gap-3 cursor-pointer group"
                      >
                        <div className="space-y-2">
                          <div
                            className={`flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-wider ${
                              isDark ? 'text-stone-400' : 'text-stone-500'
                            }`}
                          >
                            <span className="font-semibold text-[#FF6A39]">{article.publication}</span>
                            <span aria-hidden="true">·</span>
                            <span>{article.sourceType}</span>
                            <span aria-hidden="true">·</span>
                            <span>{article.category}</span>
                          </div>

                          <h3
                            style={{ fontFamily: "'Fraunces', Georgia, serif", textWrap: 'balance' }}
                            className={`text-lg font-bold leading-snug group-hover:text-[#FF6A39] transition-colors ${
                              isDark ? 'text-white' : 'text-stone-950'
                            }`}
                          >
                            {article.title}
                          </h3>

                          <p
                            className={`text-xs leading-relaxed line-clamp-2 ${
                              isDark ? 'text-stone-400' : 'text-stone-600'
                            }`}
                          >
                            {article.deck}
                          </p>
                        </div>

                        <div
                          className={`flex items-center justify-between text-[11px] ${
                            isDark ? 'text-stone-400' : 'text-stone-500'
                          }`}
                        >
                          <span>
                            {article.author} · {article.publishedDate} · {article.readTime}
                          </span>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={(e) => toggleSave(article.id, e)}
                              aria-label="Save article"
                              className={`p-1 rounded transition-colors cursor-pointer ${
                                isSaved ? 'text-[#FF6A39]' : 'hover:text-white'
                              }`}
                            >
                              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                            </button>
                            <span className="font-semibold text-[#FF6A39] inline-flex items-center gap-1">
                              <span>Read</span>
                              <ArrowRight className="w-3 h-3" />
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
