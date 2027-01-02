'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  FolderKanban,
  Heart,
  LogIn,
  LogOut,
  MessagesSquare,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Terminal,
  User,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  CUSTOM_TEMPLATE_CATEGORIES,
} from '@/data/categories';
import VerifiedBadge, {
  getVerifiedBadgeVariant,
} from '@/components/common/VerifiedBadge';
import { QUICK_SEARCH_TOPICS, searchCatalog } from '@/lib/catalogService';
import { useDebounce } from '@/hooks/useDebounce';

export default function Navbar({
  activePage,
  isTransparentNav,
  isHeroGlass,
  mobileMenuOpen,
  setMobileMenuOpen,
  accountMenuOpen,
  setAccountMenuOpen,
  accountMenuRef,
  currentUser,
  totalItems,
  goHome,
  openLoginPage,
  openManageAccountPage,
  openWishlistPage,
  openMyProductPage,
  openMyProjectsPage,
  openFreelancersChatPage,
  openDevPortalPage,
  openAmbassadorPortalPage,
  openCoDeveloperPortalPage,
  openManagerPortalPage,
  openAboutPage,
  openCategoryPage,
  openCustomTemplatePage,
  openFreelancerDetailsPage,
  openProductPage,
  products = [],
  heroQuery = '',
  setHeroQuery,
  categoryCounts = {},
  customCategoryCounts = {},
  freelancers = [],
  wishlistCount = 0,
  purchasedCount = 0,
  myProjectsCount = 0,
  freelancerRequestCount = 0,
  handleLogout,
  setBagOpen,
}) {
  const resolveNavKeyFromPage = (page) => {
    if (page === 'about') return 'about';
    if (page === 'shop' || page === 'category' || page === 'custom-template') {
      return 'services';
    }
    return 'home';
  };

  const [hoveredNav, setHoveredNav] = useState(null);
  const [pinnedNav, setPinnedNav] = useState(null);
  const [selectedNavKey, setSelectedNavKey] = useState(() =>
    resolveNavKeyFromPage(activePage)
  );
  const [pillRect, setPillRect] = useState({ left: 0, width: 0, ready: false });
  const [mobileSection, setMobileSection] = useState(null);
  const [isPastHero, setIsPastHero] = useState(false);
  const [navSearchOpen, setNavSearchOpen] = useState(false);

  const closeTimerRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const desktopSearchInputRef = useRef(null);
  const searchAreaRef = useRef(null);
  const navRef = useRef(null);
  const navBtnRefs = useRef({});

  const openNavKey = pinnedNav || hoveredNav;

  useEffect(() => {
    setSelectedNavKey(resolveNavKeyFromPage(activePage));
  }, [activePage]);

  const measureActivePill = () => {
    const navEl = navRef.current;
    const btnEl = navBtnRefs.current[selectedNavKey];
    if (!navEl || !btnEl || navSearchOpen) return;
    const navBox = navEl.getBoundingClientRect();
    const btnBox = btnEl.getBoundingClientRect();
    if (btnBox.width <= 0) return;
    setPillRect({
      left: btnBox.left - navBox.left,
      width: btnBox.width,
      ready: true,
    });
  };

  useLayoutEffect(() => {
    measureActivePill();
    // Re-measure after fonts settle so pill width matches text perfectly
    const t = setTimeout(measureActivePill, 180);
    window.addEventListener('resize', measureActivePill);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', measureActivePill);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNavKey, navSearchOpen, isTransparentNav]);

  const focusActiveSearchInput = () => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(min-width: 768px)').matches) {
      desktopSearchInputRef.current?.focus({ preventScroll: true });
    } else {
      mobileSearchInputRef.current?.focus({ preventScroll: true });
    }
  };

  const cancelCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openHoverNav = (key) => {
    if (navSearchOpen) return;
    cancelCloseTimer();
    setAccountMenuOpen(false);
    setHoveredNav(key);
  };

  const scheduleCloseHoverNav = () => {
    cancelCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setHoveredNav(null);
    }, 240);
  };

  const handleTopNavClick = (key) => {
    cancelCloseTimer();
    setAccountMenuOpen(false);
    setNavSearchOpen(false);
    setSelectedNavKey(key);
    setPinnedNav((prev) => {
      if (prev === key) {
        setHoveredNav(null);
        return null;
      }
      setHoveredNav(key);
      return key;
    });
  };

  const openNavSearch = () => {
    cancelCloseTimer();
    setHoveredNav(null);
    setPinnedNav(null);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    setNavSearchOpen(true);
    setTimeout(() => {
      focusActiveSearchInput();
    }, 160);
  };

  const closeNavSearch = () => {
    setNavSearchOpen(false);
  };

  const runNavAction = (fn, navKey = null) => {
    cancelCloseTimer();
    setHoveredNav(null);
    setPinnedNav(null);
    if (navKey) setSelectedNavKey(navKey);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    setNavSearchOpen(false);
    fn?.();
  };

  // Detect scroll past the hero search bar (smoothly glides FYVORA left & reveals compact Search)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const checkScroll = () => {
      const threshold = Math.max(260, Math.round(window.innerHeight * 0.62));
      const past = window.scrollY > threshold;
      setIsPastHero(past);
      if (!past) {
        setNavSearchOpen(false);
      }
    };
    checkScroll();
    window.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, []);

  // Escape & outside-click dismiss for hover/pinned dropdowns and expanded navbar search
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        cancelCloseTimer();
        setHoveredNav(null);
        setPinnedNav(null);
        setNavSearchOpen(false);
      }
    };
    const onPointerDown = (e) => {
      if (
        navSearchOpen &&
        searchAreaRef.current &&
        !searchAreaRef.current.contains(e.target)
      ) {
        setNavSearchOpen(false);
      }
      if (
        (pinnedNav || hoveredNav) &&
        navRef.current &&
        !navRef.current.contains(e.target)
      ) {
        cancelCloseTimer();
        setPinnedNav(null);
        setHoveredNav(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      cancelCloseTimer();
    };
  }, [navSearchOpen, pinnedNav, hoveredNav]);

  useEffect(() => {
    if (!mobileMenuOpen) setMobileSection(null);
  }, [mobileMenuOpen]);

  const hasLiveFreelancers = Array.isArray(freelancers) && freelancers.length > 0;
  const debouncedHeroQuery = useDebounce(heroQuery, 220);
  const searchResults = useMemo(
    () => searchCatalog(debouncedHeroQuery, { products, freelancers }),
    [debouncedHeroQuery, products, freelancers]
  );
  const trimmedQuery = String(heroQuery || '').trim();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!trimmedQuery) {
      focusActiveSearchInput();
      return;
    }
    if (searchResults.products[0]) {
      runNavAction(() => openProductPage?.(searchResults.products[0]));
      return;
    }
    if (searchResults.categories[0]) {
      runNavAction(() => openCategoryPage?.(searchResults.categories[0].id));
      return;
    }
    if (searchResults.customServices[0]) {
      runNavAction(() =>
        openCustomTemplatePage?.(searchResults.customServices[0].id)
      );
      return;
    }
    if (searchResults.freelancers[0]) {
      runNavAction(() =>
        openFreelancerDetailsPage?.(searchResults.freelancers[0])
      );
    }
  };

  const homeSections = [
    { id: 'hero', label: 'Hero & Search', action: () => goHome() },
    {
      id: 'services',
      label: 'Digital Store',
      action: () => goHome('services-section'),
    },
    {
      id: 'custom',
      label: 'Custom Projects',
      action: () => goHome('custom-template-section'),
    },
    ...(hasLiveFreelancers
      ? [
          {
            id: 'freelancers',
            label: 'Know Our Freelancers',
            action: () => goHome('freelancers-section'),
          },
        ]
      : []),
    {
      id: 'why',
      label: 'Why Choose Fyvora',
      action: () => goHome('about-fyvora-section'),
    },
    { id: 'faq', label: 'FAQ', action: () => goHome('faq-section') },
  ];

  const aboutItems = [
    { id: 'about-page', label: 'About Fyvora', action: () => openAboutPage() },
    {
      id: 'why-fyvora',
      label: 'Why Choose Fyvora',
      action: () => goHome('about-fyvora-section'),
    },
    { id: 'faq', label: 'FAQ', action: () => goHome('faq-section') },
    {
      id: 'account',
      label: currentUser ? 'Manage Your Account' : 'Sign In',
      action: () =>
        currentUser ? openManageAccountPage() : openLoginPage('login'),
    },
  ];

  const navItems = [
    {
      key: 'home',
      label: 'Home',
    },
    {
      key: 'services',
      label: 'Our Services',
    },
    {
      key: 'freelancers',
      label: 'Know Our Freelancers',
    },
    {
      key: 'about',
      label: 'About Fyvora',
    },
  ];

  const isGlassOnHero = isHeroGlass ?? isTransparentNav;
  const menuItemClass = isGlassOnHero
    ? 'w-full flex items-center justify-between gap-3 px-3.5 py-2 text-[13px] font-semibold text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d] transition-colors text-left cursor-pointer'
    : 'w-full flex items-center justify-between gap-3 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572] transition-colors text-left cursor-pointer';
  const dropdownHeadingClass = isGlassOnHero
    ? 'px-3.5 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-800/80'
    : 'px-3.5 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400';
  const dropdownDividerClass = isGlassOnHero
    ? 'my-1.5 border-t border-white/35'
    : 'my-1.5 border-t border-slate-100';

  const renderDropdownContent = (key) => {
    if (key === 'home') {
      return (
        <div className="py-1.5">
          {homeSections.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => runNavAction(sec.action, 'home')}
              className={menuItemClass}
            >
              <span>{sec.label}</span>
            </button>
          ))}
        </div>
      );
    }

    if (key === 'services') {
      return (
        <div className="py-1.5 max-h-[70vh] overflow-y-auto thin-scrollbar">
          <p className={dropdownHeadingClass}>
            Digital Store
          </p>
          {CATEGORIES.map((cat) => {
            const cnt = categoryCounts[cat.id] || 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  runNavAction(() => openCategoryPage?.(cat.id), 'services')
                }
                className={menuItemClass}
              >
                <span className="truncate">{cat.name}</span>
                {cnt > 0 && (
                  <span className="text-[11px] font-semibold text-[#2f7572] tabular-nums shrink-0">
                    {cnt}
                  </span>
                )}
              </button>
            );
          })}

          <div className={dropdownDividerClass} />

          <p className={dropdownHeadingClass}>
            Custom Services
          </p>
          {CUSTOM_TEMPLATE_CATEGORIES.map((cat) => {
            const cnt = customCategoryCounts[cat.id] || 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  runNavAction(() => openCustomTemplatePage?.(cat.id), key)
                }
                className={menuItemClass}
              >
                <span className="truncate">{cat.name}</span>
                {cnt > 0 && (
                  <span className="text-[11px] font-semibold text-[#2f7572] tabular-nums shrink-0">
                    {cnt}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      );
    }

    if (key === 'freelancers') {
      const previewFreelancers = hasLiveFreelancers
        ? freelancers.slice(0, 4)
        : [];
      return (
        <div className="py-1.5 max-h-[70vh] overflow-y-auto thin-scrollbar">
          <p className={dropdownHeadingClass}>
            Browse by Domain
          </p>
          {CUSTOM_TEMPLATE_CATEGORIES.map((cat) => {
            const cnt = customCategoryCounts[cat.id] || 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  runNavAction(() => openCustomTemplatePage?.(cat.id), key)
                }
                className={menuItemClass}
              >
                <span className="truncate">{cat.name}</span>
                {cnt > 0 && (
                  <span className="text-[11px] font-semibold text-[#2f7572] tabular-nums shrink-0">
                    {cnt}
                  </span>
                )}
              </button>
            );
          })}

          {previewFreelancers.length > 0 && (
            <>
              <div className={dropdownDividerClass} />
              <p className={dropdownHeadingClass}>
                Active Freelancers
              </p>
              {previewFreelancers.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() =>
                    runNavAction(() => openFreelancerDetailsPage?.(f), 'freelancers')
                  }
                  className={menuItemClass}
                >
                  <span className="truncate">{f.name}</span>
                  <span
                    className={`text-[11px] truncate max-w-[90px] shrink-0 ${
                      isGlassOnHero ? 'text-slate-700' : 'text-slate-400'
                    }`}
                  >
                    {f.role}
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  runNavAction(() => goHome('freelancers-section'), 'freelancers')
                }
                className={`w-full px-3.5 py-2 mt-0.5 text-[12px] font-semibold transition-colors text-left border-t cursor-pointer ${
                  isGlassOnHero
                    ? 'text-[#1f4f4d] hover:bg-white/35 border-white/35'
                    : 'text-[#2f7572] hover:bg-[#f4fbfa] border-slate-100'
                }`}
              >
                View All ({freelancers.length})
              </button>
            </>
          )}
        </div>
      );
    }

    if (key === 'about') {
      return (
        <div className="py-1.5">
          {aboutItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => runNavAction(item.action, 'about')}
              className={menuItemClass}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      );
    }

    return null;
  };

  const renderSearchResultsPanel = () => {
    if (!navSearchOpen) return null;

    if (!trimmedQuery) {
      return (
        <div className="p-3.5 space-y-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Quick Search
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SEARCH_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => {
                  setHeroQuery?.(topic);
                  focusActiveSearchInput();
                }}
                className="px-3 py-1 rounded-full bg-[#f4f9f8] hover:bg-[#ebf6f5] border border-[#dceae8] text-xs font-medium text-[#2f7572] transition-colors cursor-pointer"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (searchResults.totalCount === 0) {
      return (
        <div className="px-4 py-6 text-center text-xs text-slate-500">
          No matches found for &ldquo;{trimmedQuery}&rdquo;
        </div>
      );
    }

    return (
      <div className="py-1.5 max-h-[60vh] overflow-y-auto thin-scrollbar">
        {searchResults.products.length > 0 && (
          <div>
            <p className="px-3.5 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Templates & Notes
            </p>
            {searchResults.products.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => runNavAction(() => openProductPage?.(p))}
                className={menuItemClass}
              >
                <span className="truncate">{p.title}</span>
                <span className="text-[11px] font-semibold text-[#2f7572] shrink-0">
                  {Number(p.price) === 0 ? 'Free' : `₹${p.price}`}
                </span>
              </button>
            ))}
          </div>
        )}

        {(searchResults.categories.length > 0 ||
          searchResults.customServices.length > 0) && (
          <div className={searchResults.products.length > 0 ? 'mt-1 pt-1 border-t border-slate-100' : ''}>
            <p className="px-3.5 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Categories & Services
            </p>
            {searchResults.categories.map((cat) => (
              <button
                key={`c-${cat.id}`}
                type="button"
                onClick={() =>
                  runNavAction(() => openCategoryPage?.(cat.id), 'services')
                }
                className={menuItemClass}
              >
                <span className="truncate">{cat.name}</span>
                <span className="text-[10px] text-slate-400 shrink-0">Store</span>
              </button>
            ))}
            {searchResults.customServices.map((svc) => (
              <button
                key={`s-${svc.id}`}
                type="button"
                onClick={() =>
                  runNavAction(() => openCustomTemplatePage?.(svc.id))
                }
                className={menuItemClass}
              >
                <span className="truncate">{svc.name}</span>
                <span className="text-[10px] text-slate-400 shrink-0">Custom</span>
              </button>
            ))}
          </div>
        )}

        {searchResults.freelancers.length > 0 && (
          <div className="mt-1 pt-1 border-t border-slate-100">
            <p className="px-3.5 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Freelancers
            </p>
            {searchResults.freelancers.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() =>
                  runNavAction(() => openFreelancerDetailsPage?.(f))
                }
                className={menuItemClass}
              >
                <span className="truncate">{f.name}</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#2f7572] shrink-0">
                  <Star className="w-3 h-3 fill-[#2f7572] text-[#2f7572]" />
                  <span>{Number(f.rating ?? 5).toFixed(1)}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-200 ${
          mobileMenuOpen
            ? isGlassOnHero
              ? 'bg-transparent backdrop-blur-[2px] border-b border-white/30'
              : 'bg-white border-b border-[#e5eeee]'
            : isTransparentNav
              ? 'bg-transparent border-b border-transparent'
              : 'bg-white/95 backdrop-blur-md border-b border-[#e5eeee]'
        }`}
      >
        <div
          ref={searchAreaRef}
          className="relative max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2"
        >
          {/* Left: Mobile Sidebar Trigger + Sliding Mobile FYVORA Wordmark + Desktop Wordmark */}
          <div className="flex items-center min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAccountMenuOpen(false);
                setNavSearchOpen(false);
                setMobileMenuOpen((v) => !v);
              }}
              aria-label="Toggle sidebar menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden -ml-1 p-1.5 text-[#2f7572] hover:opacity-75 transition-opacity inline-flex items-center justify-center focus:outline-none shrink-0"
            >
              <span className="relative w-5 h-[15px]" aria-hidden="true">
                <span
                  className={`absolute left-0 h-[2px] rounded-full bg-current transition-all duration-200 ${
                    mobileMenuOpen ? 'top-[6.5px] w-5 rotate-45' : 'top-0 w-5'
                  }`}
                />
                <span
                  className={`absolute left-0 top-[6.5px] h-[2px] rounded-full bg-current transition-all duration-200 ${
                    mobileMenuOpen ? 'w-0 opacity-0' : 'w-3 opacity-100'
                  }`}
                />
                <span
                  className={`absolute left-0 h-[2px] rounded-full bg-current transition-all duration-200 ${
                    mobileMenuOpen ? 'top-[6.5px] w-5 -rotate-45' : 'top-[13px] w-4'
                  }`}
                />
              </span>
            </button>

            {/* Mobile: FYVORA + Icon glides right-to-left next to menu when scrolled past hero (hides smoothly when Search expands) */}
            <button
              type="button"
              onClick={() => runNavAction(() => goHome())}
              aria-hidden={!isPastHero || navSearchOpen}
              tabIndex={isPastHero && !navSearchOpen ? 0 : -1}
              className={`md:hidden flex items-center gap-1 overflow-hidden whitespace-nowrap transition-all duration-300 ease-out focus:outline-none ${
                isPastHero && !navSearchOpen
                  ? 'max-w-[144px] opacity-100 translate-x-0 ml-1.5'
                  : 'max-w-0 opacity-0 translate-x-12 pointer-events-none ml-0'
              }`}
            >
              <img
                src="/images/brand/fyvora-logo-transparent.png"
                alt=""
                draggable={false}
                className="h-5 w-auto object-contain shrink-0 select-none"
              />
              <span className="text-[16px] font-bold uppercase tracking-wider text-[#2f7572]">
                FYVORA
              </span>
            </button>

            {/* Desktop Wordmark + Icon */}
            <button
              type="button"
              onClick={() => runNavAction(() => goHome())}
              className="hidden md:flex items-center gap-1.5 focus:outline-none group cursor-pointer"
            >
              <img
                src="/images/brand/fyvora-logo-transparent.png"
                alt=""
                draggable={false}
                className="h-7 sm:h-8 w-auto object-contain shrink-0 select-none group-hover:opacity-90 transition-opacity"
              />
              <span className="text-xl sm:text-2xl font-bold uppercase tracking-wider text-[#2f7572] group-hover:opacity-85 transition-opacity">
                FYVORA
              </span>
            </button>
          </div>

          {/* Mobile Center Wordmark + Icon (visible at top of Hero; smoothly glides right-to-left & fades when scrolled) */}
          <button
            type="button"
            onClick={() => runNavAction(() => goHome())}
            aria-hidden={isPastHero}
            tabIndex={isPastHero ? -1 : 0}
            className={`md:hidden absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 whitespace-nowrap transition-all duration-300 ease-out focus:outline-none ${
              isPastHero
                ? 'opacity-0 -translate-x-[calc(50%+64px)] scale-90 pointer-events-none'
                : 'opacity-100 -translate-x-1/2 scale-100'
            }`}
          >
            <img
              src="/images/brand/fyvora-logo-transparent.png"
              alt=""
              draggable={false}
              className="h-6 w-auto object-contain shrink-0 select-none"
            />
            <span className="text-xl font-bold uppercase tracking-wider text-[#2f7572]">
              FYVORA
            </span>
          </button>

          {/* Mobile Scroll-Activated Expanding Search Bar */}
          <div
            className={`md:hidden flex-1 min-w-0 flex justify-end transition-all duration-300 ease-out ${
              isPastHero && !mobileMenuOpen
                ? 'opacity-100 translate-x-0 scale-100'
                : 'opacity-0 translate-x-4 scale-95 pointer-events-none'
            }`}
          >
            {navSearchOpen ? (
              <form
                onSubmit={handleSearchSubmit}
                className="w-full h-8 rounded-full bg-white border border-[#2f7572] ring-2 ring-[#2f7572]/10 pl-2.5 pr-1 flex items-center gap-1.5 transition-all duration-300 ease-out"
              >
                <Search className="w-3.5 h-3.5 text-[#2f7572] shrink-0" />
                <input
                  ref={mobileSearchInputRef}
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery?.(e.target.value)}
                  placeholder="Search templates, notes..."
                  aria-label="Search Fyvora"
                  className="w-full min-w-0 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (heroQuery) {
                      setHeroQuery?.('');
                      focusActiveSearchInput();
                    } else {
                      closeNavSearch();
                    }
                  }}
                  aria-label={heroQuery ? 'Clear search' : 'Close search'}
                  className="w-6 h-6 rounded-full text-slate-500 hover:bg-slate-100 inline-flex items-center justify-center shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={openNavSearch}
                aria-label="Search Fyvora"
                className="h-8 w-full max-w-[144px] rounded-full bg-[#f4f9f8] border border-[#dceae8] hover:border-[#5cbdb9] px-2.5 flex items-center gap-1.5 text-left text-xs font-medium text-slate-500 transition-all duration-300 ease-out cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-[#2f7572] shrink-0" />
                <span className="truncate">Search...</span>
              </button>
            )}
          </div>

          {/* Desktop Navigation: Classic Capsule Pill Tray with Sliding Dark-Green Active Pill */}
          <nav
            ref={navRef}
            aria-label="Primary Navigation"
            onMouseLeave={scheduleCloseHoverNav}
            className={`relative hidden md:flex items-center gap-1 p-1 rounded-full border transition-all duration-300 ease-out ${
              navSearchOpen
                ? 'opacity-0 scale-95 pointer-events-none absolute left-1/2 -translate-x-1/2'
                : 'opacity-100 scale-100'
            } ${
              isGlassOnHero
                ? 'bg-white/5 backdrop-blur-[2px] border-white/60 shadow-[0_10px_28px_-14px_rgba(15,23,42,0.22)]'
                : 'bg-[#f4f9f8] border-[#dceae8] shadow-[0_2px_10px_-6px_rgba(47,117,114,0.18)]'
            }`}
          >
            {/* Single Smooth Sliding Dark-Green Active Capsule */}
            <span
              aria-hidden="true"
              className={`absolute top-1 bottom-1 left-0 rounded-full bg-[#2f7572] shadow-sm pointer-events-none ${
                pillRect.ready
                  ? 'transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] opacity-100'
                  : 'opacity-0'
              }`}
              style={{
                transform: `translate3d(${pillRect.left}px, 0, 0)`,
                width: `${pillRect.width}px`,
              }}
            />

            {navItems.map((item) => {
              const isSelected = selectedNavKey === item.key;
              const isOpen = openNavKey === item.key;
              return (
                <div
                  key={item.key}
                  className="relative"
                  onMouseEnter={() => openHoverNav(item.key)}
                  onMouseLeave={scheduleCloseHoverNav}
                >
                  <button
                    ref={(el) => {
                      if (el) navBtnRefs.current[item.key] = el;
                    }}
                    type="button"
                    onClick={() => handleTopNavClick(item.key)}
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    className={`relative z-10 px-4 py-1.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'text-white'
                        : isGlassOnHero
                          ? isOpen
                            ? 'bg-white/40 text-[#1f4f4d]'
                            : 'text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                          : isOpen
                            ? 'bg-[#e3f2f0]/80 text-[#2f7572]'
                            : 'text-slate-700 hover:bg-[#e8f4f3]/70 hover:text-[#2f7572]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      } ${
                        isSelected
                          ? 'text-white/90'
                          : isGlassOnHero
                            ? isOpen
                              ? 'text-[#1f4f4d]'
                              : 'text-slate-700'
                            : isOpen
                              ? 'text-[#2f7572]'
                              : 'text-slate-400'
                      }`}
                    />
                  </button>

                  {/* Anchored Simple Vertical Slide-Down Dropdown */}
                  <div
                    onMouseEnter={cancelCloseTimer}
                    onMouseLeave={scheduleCloseHoverNav}
                    className={`absolute left-0 top-full pt-2.5 z-50 transition-all duration-200 ease-out origin-top ${
                      item.key === 'services' || item.key === 'freelancers'
                        ? 'w-64'
                        : 'w-56'
                    } ${
                      isOpen
                        ? 'opacity-100 translate-y-0 pointer-events-auto'
                        : 'opacity-0 -translate-y-1.5 pointer-events-none'
                    }`}
                    aria-hidden={!isOpen}
                  >
                    <div
                      className={`rounded-xl overflow-hidden transition-all ${
                        isGlassOnHero
                          ? 'bg-white/10 backdrop-blur-[2px] border border-white/60 shadow-[0_20px_50px_-16px_rgba(15,23,42,0.28)]'
                          : 'bg-white border border-[#dceae8] shadow-[0_14px_34px_-12px_rgba(15,23,42,0.18)]'
                      }`}
                    >
                      {renderDropdownContent(item.key)}
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>

          {/* Desktop Expanded Search Bar (centered smoothly when clicked) */}
          {navSearchOpen && (
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex flex-1 max-w-lg mx-auto h-10 rounded-full bg-white border border-[#2f7572] ring-2 ring-[#2f7572]/10 pl-4 pr-1.5 items-center gap-2.5 transition-all duration-300 ease-out"
            >
              <Search className="w-4 h-4 text-[#2f7572] shrink-0" />
              <input
                ref={desktopSearchInputRef}
                type="text"
                value={heroQuery}
                onChange={(e) => setHeroQuery?.(e.target.value)}
                placeholder="Search coding kits, resumes, PPTs..."
                aria-label="Search Fyvora"
                className="w-full min-w-0 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (heroQuery) {
                    setHeroQuery?.('');
                    focusActiveSearchInput();
                  } else {
                    closeNavSearch();
                  }
                }}
                aria-label={heroQuery ? 'Clear search' : 'Close search'}
                className="w-7 h-7 rounded-full text-slate-500 hover:bg-slate-100 inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* Top-Right Actions: Desktop Compact Search Icon (past hero) + Account / Login */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={openNavSearch}
              aria-label="Open search"
              tabIndex={isPastHero && !navSearchOpen ? 0 : -1}
              className={`hidden md:inline-flex items-center gap-2 h-10 rounded-full border border-[#dceae8] bg-[#f4f9f8] hover:border-[#5cbdb9] text-[13px] font-semibold text-[#2f7572] overflow-hidden whitespace-nowrap transition-all duration-300 ease-out cursor-pointer ${
                isPastHero && !navSearchOpen
                  ? 'max-w-[160px] px-5 opacity-100 scale-100'
                  : 'max-w-0 px-0 opacity-0 scale-90 pointer-events-none border-transparent'
              }`}
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>Search</span>
            </button>

            {currentUser ? (
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setHoveredNav(null);
                    setNavSearchOpen(false);
                    setAccountMenuOpen((v) => !v);
                  }}
                  aria-label="Account"
                  aria-expanded={accountMenuOpen}
                  title="Account"
                  className={`relative -mr-1 p-1.5 inline-flex items-center justify-center transition-opacity focus:outline-none ${
                    accountMenuOpen
                      ? 'text-[#1d4d4b]'
                      : 'text-[#2f7572] hover:opacity-75'
                  }`}
                >
                  <User className="w-5 h-5" strokeWidth={2} />
                  {totalItems > 0 && (
                    <span
                      className="absolute top-1 right-0.5 w-2 h-2 rounded-full bg-[#5cbdb9] ring-2 ring-white"
                      aria-hidden="true"
                    />
                  )}
                </button>

                {accountMenuOpen && (
                  <div
                    className={`absolute right-0 top-full mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-xl py-2 z-50 transition-all ${
                      isGlassOnHero
                        ? 'bg-white/10 backdrop-blur-[2px] border border-white/60 shadow-[0_20px_50px_-16px_rgba(15,23,42,0.28)]'
                        : 'bg-white border border-[#dceae8] shadow-[0_14px_38px_-10px_rgba(15,23,42,0.16)]'
                    }`}
                  >
                    <div
                      className={`px-4 py-2.5 border-b ${
                        isGlassOnHero ? 'border-white/35' : 'border-slate-100'
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900 break-words leading-snug inline-flex items-center gap-1.5 flex-wrap">
                        <span>{currentUser.name}</span>
                        {(currentUser.isDeveloper ||
                          ['admin', 'co_developer', 'manager', 'ambassador'].includes(
                            currentUser.role
                          ) ||
                          currentUser.freelancerProfile?.verificationStatus ===
                            'verified') && (
                          <VerifiedBadge
                            variant={getVerifiedBadgeVariant(currentUser)}
                            size="xs"
                          />
                        )}
                      </p>
                      <p
                        className={`text-xs font-medium mt-0.5 ${
                          isGlassOnHero ? 'text-[#1f4f4d]' : 'text-[#2f7572]'
                        }`}
                      >
                        Account Type :{' '}
                        {currentUser.isDeveloper
                          ? 'Developer'
                          : currentUser.role === 'co_developer'
                            ? 'Co-Developer'
                            : currentUser.role === 'manager'
                              ? 'Manager'
                              : currentUser.role === 'ambassador'
                                ? 'Ambassador'
                                : currentUser.role === 'freelancer'
                                  ? 'Freelancer'
                                  : currentUser.isStudent === false
                                    ? 'User'
                                    : 'Student'}
                      </p>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        onClick={openManageAccountPage}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors text-left ${
                          isGlassOnHero
                            ? 'font-semibold text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                            : 'font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572]'
                        }`}
                      >
                        <SlidersHorizontal
                          className="w-4 h-4 text-[#2f7572] shrink-0"
                          strokeWidth={1.75}
                        />
                        <span>Manage Your Account</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setMobileMenuOpen(false);
                          setBagOpen(true);
                        }}
                        aria-label="Open Cart"
                        className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm transition-colors text-left ${
                          isGlassOnHero
                            ? 'font-semibold text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                            : 'font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <ShoppingBag
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">Cart</span>
                        </span>
                        {totalItems > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#fbe3e8] text-[#2f7572] text-[11px] font-semibold tabular-nums shrink-0">
                            {totalItems}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={openWishlistPage}
                        className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm transition-colors text-left ${
                          isGlassOnHero
                            ? 'font-semibold text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                            : 'font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <Heart
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">Wishlist</span>
                        </span>
                        {wishlistCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#ebf6f5] text-[#2f7572] text-[11px] font-semibold tabular-nums shrink-0">
                            {wishlistCount}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={openMyProductPage}
                        className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm transition-colors text-left ${
                          isGlassOnHero
                            ? 'font-semibold text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                            : 'font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <Package
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">My Product</span>
                        </span>
                        {purchasedCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#ebf6f5] text-[#2f7572] text-[11px] font-semibold tabular-nums shrink-0">
                            {purchasedCount}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={openMyProjectsPage}
                        className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm transition-colors text-left ${
                          isGlassOnHero
                            ? 'font-semibold text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                            : 'font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <FolderKanban
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">My Projects</span>
                        </span>
                        {myProjectsCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#ebf6f5] text-[#2f7572] text-[11px] font-semibold tabular-nums shrink-0">
                            {myProjectsCount}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={openFreelancersChatPage}
                        className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm transition-colors text-left ${
                          isGlassOnHero
                            ? 'font-semibold text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                            : 'font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <MessagesSquare
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">
                            {currentUser.role === 'freelancer'
                              ? 'Client Workspace'
                              : 'Freelancers (Chat)'}
                          </span>
                        </span>
                        {freelancerRequestCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#ebf6f5] text-[#2f7572] text-[11px] font-semibold tabular-nums shrink-0">
                            {freelancerRequestCount}
                          </span>
                        )}
                      </button>

                      {currentUser.role === 'ambassador' && (
                        <button
                          type="button"
                          onClick={openAmbassadorPortalPage}
                          className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold transition-colors text-left border-y ${
                            isGlassOnHero
                              ? 'text-[#1f4f4d] bg-white/25 hover:bg-white/40 border-white/35'
                              : 'text-[#2f7572] bg-[#f4fbfa]/70 hover:bg-[#ebf6f5] border-[#e7f2f0]'
                          }`}
                        >
                          <ShieldCheck
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={2}
                          />
                          <span>Ambassador Portal</span>
                        </button>
                      )}

                      {currentUser.role === 'co_developer' && (
                        <button
                          type="button"
                          onClick={openCoDeveloperPortalPage}
                          className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold transition-colors text-left border-y ${
                            isGlassOnHero
                              ? 'text-[#1f4f4d] bg-white/25 hover:bg-white/40 border-white/35'
                              : 'text-[#2f7572] bg-[#f4fbfa]/70 hover:bg-[#ebf6f5] border-[#e7f2f0]'
                          }`}
                        >
                          <ShieldCheck
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={2}
                          />
                          <span>Co-Developer Portal</span>
                        </button>
                      )}

                      {currentUser.role === 'manager' && (
                        <button
                          type="button"
                          onClick={openManagerPortalPage}
                          className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold transition-colors text-left border-y ${
                            isGlassOnHero
                              ? 'text-[#1f4f4d] bg-white/25 hover:bg-white/40 border-white/35'
                              : 'text-[#2f7572] bg-[#f4fbfa]/70 hover:bg-[#ebf6f5] border-[#e7f2f0]'
                          }`}
                        >
                          <ShieldCheck
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={2}
                          />
                          <span>Manager Portal</span>
                        </button>
                      )}

                      {currentUser.isDeveloper && (
                        <button
                          type="button"
                          onClick={openDevPortalPage}
                          className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold transition-colors text-left border-y ${
                            isGlassOnHero
                              ? 'text-[#1f4f4d] bg-white/25 hover:bg-white/40 border-white/35'
                              : 'text-[#2f7572] bg-[#f4fbfa]/70 hover:bg-[#ebf6f5] border-[#e7f2f0]'
                          }`}
                        >
                          <Terminal
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={2}
                          />
                          <span>Dev Mode</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleLogout}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors text-left ${
                          isGlassOnHero
                            ? 'text-rose-700 hover:bg-white/35'
                            : 'text-rose-600 hover:bg-rose-50/70 hover:text-rose-700'
                        }`}
                      >
                        <LogOut
                          className="w-4 h-4 shrink-0"
                          strokeWidth={1.75}
                        />
                        <span>Log Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openLoginPage('login')}
                aria-label="Login"
                title="Login"
                className="-mr-1 p-1.5 text-[#2f7572] hover:opacity-75 transition-opacity inline-flex items-center justify-center focus:outline-none"
              >
                <LogIn className="w-5 h-5" strokeWidth={2} />
              </button>
            )}
          </div>

          {/* Live Results Panel for Expanded Navbar Search (mobile + desktop) */}
          {navSearchOpen && (
            <div className="absolute left-3.5 right-3.5 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-full md:max-w-lg top-full mt-1.5 rounded-xl bg-white border border-[#dceae8] shadow-[0_18px_40px_-14px_rgba(15,23,42,0.22)] z-50 overflow-hidden">
              {renderSearchResultsPanel()}
            </div>
          )}
        </div>
      </header>

      {/* Left Sidebar Drawer (Outside <header> so backdrop-blur never traps fixed positioning) */}
      {mobileMenuOpen && (
        <>
          <div
            onClick={() => setMobileMenuOpen(false)}
            className={`md:hidden fixed inset-0 top-16 sm:top-20 z-30 transition-colors ${
              isGlassOnHero
                ? 'bg-slate-900/10'
                : 'bg-slate-900/20 backdrop-blur-[1px]'
            }`}
            aria-hidden="true"
          />
          <aside
            className={`md:hidden fixed top-16 sm:top-20 left-0 bottom-0 w-72 max-w-[82vw] border-r px-4 py-5 flex flex-col justify-between overflow-y-auto z-40 transition-all ${
              isGlassOnHero
                ? 'bg-white/10 backdrop-blur-[2px] border-white/60 shadow-[0_20px_50px_-16px_rgba(15,23,42,0.28)]'
                : 'bg-white border-[#e5eeee] shadow-[8px_8px_24px_-16px_rgba(47,117,114,0.16)]'
            }`}
          >
            <div className="space-y-1.5">
              {/* Home Accordion */}
              <div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => runNavAction(() => goHome())}
                    className={`flex-1 text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                      activePage === 'home'
                        ? isGlassOnHero
                          ? 'bg-white/45 text-[#1f4f4d] font-semibold'
                          : 'bg-[#ebf6f5] text-[#2f7572] font-semibold'
                        : isGlassOnHero
                          ? 'font-semibold text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                          : 'font-medium text-slate-700 hover:bg-[#ebf6f5] hover:text-[#2f7572]'
                    }`}
                  >
                    Home
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMobileSection((s) => (s === 'home' ? null : 'home'))
                    }
                    aria-label="Toggle Home sections"
                    className={`p-2 rounded-lg transition-colors ${
                      isGlassOnHero
                        ? 'text-slate-800 hover:text-[#1f4f4d] hover:bg-white/35'
                        : 'text-slate-400 hover:text-[#2f7572] hover:bg-[#f4fbfa]'
                    }`}
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        mobileSection === 'home' ? 'rotate-180 text-[#2f7572]' : ''
                      }`}
                    />
                  </button>
                </div>
                {mobileSection === 'home' && (
                  <div
                    className={`pl-3 mt-1 space-y-1 border-l-2 ml-3 ${
                      isGlassOnHero ? 'border-white/45' : 'border-[#dceae8]'
                    }`}
                  >
                    {homeSections.map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => runNavAction(sec.action, 'home')}
                        className={`block w-full text-left px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          isGlassOnHero
                            ? 'text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                            : 'text-slate-600 hover:bg-[#f4fbfa] hover:text-[#2f7572]'
                        }`}
                      >
                        {sec.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Our Services Accordion */}
              <div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => runNavAction(() => goHome('services-section'))}
                    className={`flex-1 text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                      activePage === 'shop'
                        ? isGlassOnHero
                          ? 'bg-white/45 text-[#1f4f4d] font-semibold'
                          : 'bg-[#ebf6f5] text-[#2f7572] font-semibold'
                        : isGlassOnHero
                          ? 'font-semibold text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                          : 'font-medium text-slate-700 hover:bg-[#ebf6f5] hover:text-[#2f7572]'
                    }`}
                  >
                    Our Services
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMobileSection((s) =>
                        s === 'services' ? null : 'services'
                      )
                    }
                    aria-label="Toggle Services categories"
                    className={`p-2 rounded-lg transition-colors ${
                      isGlassOnHero
                        ? 'text-slate-800 hover:text-[#1f4f4d] hover:bg-white/35'
                        : 'text-slate-400 hover:text-[#2f7572] hover:bg-[#f4fbfa]'
                    }`}
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        mobileSection === 'services'
                          ? 'rotate-180 text-[#2f7572]'
                          : ''
                      }`}
                    />
                  </button>
                </div>
                {mobileSection === 'services' && (
                  <div
                    className={`pl-3 mt-1 space-y-1 border-l-2 ml-3 ${
                      isGlassOnHero ? 'border-white/45' : 'border-[#dceae8]'
                    }`}
                  >
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          runNavAction(() => openCategoryPage?.(cat.id))
                        }
                        className={`block w-full text-left px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          isGlassOnHero
                            ? 'text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                            : 'text-slate-600 hover:bg-[#f4fbfa] hover:text-[#2f7572]'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                    <div
                      className={`pt-1 border-t mt-1 ${
                        isGlassOnHero ? 'border-white/35' : 'border-[#eef5f4]'
                      }`}
                    >
                      {CUSTOM_TEMPLATE_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            runNavAction(() => openCustomTemplatePage?.(cat.id))
                          }
                          className={`block w-full text-left px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                            isGlassOnHero
                              ? 'text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                              : 'text-slate-600 hover:bg-[#f4fbfa] hover:text-[#2f7572]'
                          }`}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Know Our Freelancers Accordion */}
              <div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      runNavAction(() =>
                        goHome(
                          hasLiveFreelancers
                            ? 'freelancers-section'
                            : 'custom-template-section'
                        )
                      )
                    }
                    className={`flex-1 text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                      isGlassOnHero
                        ? 'font-semibold text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                        : 'font-medium text-slate-700 hover:bg-[#ebf6f5] hover:text-[#2f7572]'
                    }`}
                  >
                    Know Our Freelancers
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMobileSection((s) =>
                        s === 'freelancers' ? null : 'freelancers'
                      )
                    }
                    aria-label="Toggle Freelancer domains"
                    className={`p-2 rounded-lg transition-colors ${
                      isGlassOnHero
                        ? 'text-slate-800 hover:text-[#1f4f4d] hover:bg-white/35'
                        : 'text-slate-400 hover:text-[#2f7572] hover:bg-[#f4fbfa]'
                    }`}
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        mobileSection === 'freelancers'
                          ? 'rotate-180 text-[#2f7572]'
                          : ''
                      }`}
                    />
                  </button>
                </div>
                {mobileSection === 'freelancers' && (
                  <div
                    className={`pl-3 mt-1 space-y-1 border-l-2 ml-3 ${
                      isGlassOnHero ? 'border-white/45' : 'border-[#dceae8]'
                    }`}
                  >
                    {CUSTOM_TEMPLATE_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          runNavAction(() => openCustomTemplatePage?.(cat.id))
                        }
                        className={`block w-full text-left px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          isGlassOnHero
                            ? 'text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                            : 'text-slate-600 hover:bg-[#f4fbfa] hover:text-[#2f7572]'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* About Fyvora Accordion */}
              <div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => runNavAction(() => openAboutPage())}
                    className={`flex-1 text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                      activePage === 'about'
                        ? isGlassOnHero
                          ? 'bg-white/45 text-[#1f4f4d] font-semibold'
                          : 'bg-[#ebf6f5] text-[#2f7572] font-semibold'
                        : isGlassOnHero
                          ? 'font-semibold text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                          : 'font-medium text-slate-700 hover:bg-[#ebf6f5] hover:text-[#2f7572]'
                    }`}
                  >
                    About Fyvora
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMobileSection((s) => (s === 'about' ? null : 'about'))
                    }
                    aria-label="Toggle About links"
                    className={`p-2 rounded-lg transition-colors ${
                      isGlassOnHero
                        ? 'text-slate-800 hover:text-[#1f4f4d] hover:bg-white/35'
                        : 'text-slate-400 hover:text-[#2f7572] hover:bg-[#f4fbfa]'
                    }`}
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        mobileSection === 'about' ? 'rotate-180 text-[#2f7572]' : ''
                      }`}
                    />
                  </button>
                </div>
                {mobileSection === 'about' && (
                  <div
                    className={`pl-3 mt-1 space-y-1 border-l-2 ml-3 ${
                      isGlassOnHero ? 'border-white/45' : 'border-[#dceae8]'
                    }`}
                  >
                    {aboutItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => runNavAction(item.action)}
                        className={`block w-full text-left px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          isGlassOnHero
                            ? 'text-slate-900 hover:bg-white/35 hover:text-[#1f4f4d]'
                            : 'text-slate-600 hover:bg-[#f4fbfa] hover:text-[#2f7572]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {!currentUser && (
              <div className="pt-4">
                <button
                  onClick={() => runNavAction(() => openLoginPage('login'))}
                  className="w-full py-2.5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold transition-colors"
                >
                  Login
                </button>
              </div>
            )}
          </aside>
        </>
      )}
    </>
  );
}
