import { useI18n } from "./i18n.jsx";
import { translate } from './translate.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useParams, useSearchParams } from 'react-router-dom';
import catalog from './data/events.json';
import sportsData from './data/sports.json';
import VenueSection from './components/VenueSection.jsx';
import ThemedSelect from './components/ThemedSelect.jsx';
const asset = path => `/${path}`;
const eventHeroImages = [
  '/assets/featured/x.jpg',
  '/assets/featured/taha.webp',
  '/assets/featured/omar.webp'
];
let gsapLoadPromise;
let scrollTriggerLoadPromise;
function ensureGsap() {
  if (window.gsap) return Promise.resolve();
  if (!gsapLoadPromise) {
    gsapLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/assets/vendor/gsap.min.js';
      script.onload = resolve;
      script.onerror = reject;
      document.body.append(script);
    });
  }
  return gsapLoadPromise;
}
function ensureScrollTrigger() {
  if (window.ScrollTrigger) return Promise.resolve();
  if (!scrollTriggerLoadPromise) {
    scrollTriggerLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/assets/vendor/ScrollTrigger.min.js';
      script.onload = resolve;
      script.onerror = reject;
      document.body.append(script);
    });
  }
  return scrollTriggerLoadPromise;
}
function formatMatchDateTime(dateTime, language) {
  const date = new Date(dateTime);
  const dateLabel = new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Cairo'
  }).format(date);
  const timeLabel = new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Cairo'
  }).format(date);
  return `${dateLabel} · ${language === 'ar' ? timeLabel : timeLabel.toUpperCase()}`;
}
function useHeroMotion() {
  useLayoutEffect(() => {
    const hero = document.querySelector('.hero');
    const gsap = window.gsap;
    if (!hero || !gsap) return;

    const halo = hero.querySelector('.halo');
    const introItems = hero.querySelectorAll('.intro > *');
    if (!halo && !introItems.length) return;

    const animation = gsap.context(() => {
      if (halo) {
        gsap.from(halo, {
          yPercent: -20,
          scale: 1.06,
          duration: 1.35,
          ease: 'power3.out'
        });
      }

      if (introItems.length) {
        gsap.from(introItems, {
          y: 18,
          opacity: 0,
          stagger: 0.12,
          duration: 0.7,
          delay: 0.18
        });
      }
    }, hero);

    return () => animation.revert();
  }, []);
}

function useAboutIntroMotion() {
  useEffect(() => {
    let cancelled = false;
    let animationContext;
    ensureGsap().then(ensureScrollTrigger).then(() => {
      if (cancelled) return;
      const introSection = document.querySelector('.about-official-intro');
      if (!introSection) return;
      gsap.registerPlugin(ScrollTrigger);
      animationContext = gsap.context(() => {
        const wide = () => window.innerWidth >= 1280;
        gsap.fromTo(introSection, {
          scale: .8,
          rotationX: () => wide() ? 10 : 15,
          y: () => Math.min(110, window.innerHeight * .12),
          opacity: .34,
          filter: 'saturate(0.12) brightness(0.65)',
          transformPerspective: 1200,
          transformOrigin: '50% 50%'
        }, {
          scale: 1,
          rotationX: 0,
          y: 0,
          opacity: 1,
          filter: 'saturate(1) brightness(1)',
          ease: 'none',
          scrollTrigger: {
            trigger: introSection,
            start: () => Math.max(0, window.scrollY + introSection.getBoundingClientRect().top - window.innerHeight),
            end: () => wide() ? 'top 27%' : 'top 35%',
            scrub: true,
            invalidateOnRefresh: true
          }
        });
      }, introSection);
    }).catch(error => console.error('About section animation failed to load.', error));
    return () => {
      cancelled = true;
      animationContext?.revert();
    };
  }, []);
}
function useScrollReveal(selector, refreshKey = '') {
  useEffect(() => {
    const targets = [...document.querySelectorAll(selector)]
      .filter(target => !target.classList.contains('is-revealed'));
    const reveal = target => {
      target.classList.add('is-revealed');
      if (target.classList.contains('sport-panel')) target.classList.add('arrived');
    };
    if (!('IntersectionObserver' in window)) {
      targets.forEach(reveal);
      return undefined;
    }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        reveal(entry.target);
        observer.unobserve(entry.target);
      }
    }), { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
    targets.forEach(target => observer.observe(target));
    return () => observer.disconnect();
  }, [selector, refreshKey]);
}
function Header({ theme, onToggleTheme }) {
  const {
    t, language, setLanguage
  } = useI18n();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const themeToggle = <button className="theme-toggle nav-theme-toggle" type="button" onClick={onToggleTheme} aria-label={t(theme === 'light' ? "Switch to dark mode" : "Switch to light mode")} aria-pressed={theme === 'light'} title={t(theme === 'light' ? "Switch to dark mode" : "Switch to light mode")}>
    {theme === 'light' ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.4A8.3 8.3 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>}
  </button>;
  const languageMenuRef = useRef(null);
  useEffect(() => setMenuOpen(false), [location.pathname]);
  useEffect(() => {
    if (!languageOpen) return;
    const closeOnOutside = event => {
      if (!languageMenuRef.current?.contains(event.target)) setLanguageOpen(false);
    };
    const closeOnEscape = event => {
      if (event.key === 'Escape') setLanguageOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [languageOpen]);
  return <header className="app-header">
    <Link className="brand" to="/" aria-label={t("Tazkarti home")}><img src={asset('assets/branding/logo.svg')} alt={t("Tazkarti")} /></Link>
    <div className="nav-tools">
      <button className="theme-toggle theme-toggle-mobile" type="button" onClick={onToggleTheme} aria-label={t(theme === 'light' ? "Switch to dark mode" : "Switch to light mode")} aria-pressed={theme === 'light'} title={t(theme === 'light' ? "Switch to dark mode" : "Switch to light mode")}>
        {theme === 'light' ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.4A8.3 8.3 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>}
      </button>
      <button className="nav-toggle" type="button" aria-label={menuOpen ? t("Close menu") : t("Open menu")} aria-expanded={menuOpen} aria-controls="main-navigation-links" onClick={() => setMenuOpen(open => !open)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={menuOpen ? "M5 5l14 14M19 5L5 19" : "M3 6h18M3 12h18M3 18h18"} /></svg>
      </button>
    </div>
    <nav id="main-navigation-links" className={menuOpen ? 'menu-open' : ''} aria-label={t("Main navigation")}>
      <div className="nav-pages">
        <Link className="nav-page-link" to="/" aria-current={location.pathname === '/' ? 'page' : undefined}>{t("Home")}</Link>
        <Link className="nav-page-link" to="/about" aria-current={location.pathname.startsWith('/about') ? 'page' : undefined}>{t("About")}</Link>
        <Link className="nav-page-link" to="/contact" aria-current={location.pathname.startsWith('/contact') ? 'page' : undefined}>{t("Contact")}</Link>
      </div>
      <div className="nav-account">
        <Link className="nav-register" to="/register"><svg className="nav-action-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M3 20v-1.5a6 6 0 0 1 6-6h1M18 14v7m-3.5-3.5h7" /></svg>{t("Register")}</Link>
        <Link className="login" to="/login"><svg className="nav-action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5h5a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5M10 8l4 4-4 4m4-4H3" /></svg>{t("Sign in")}</Link>
        <Link className="nav-update" to="/account/update"><span aria-hidden="true">↻</span>{t("Update Information")}</Link>
      </div>
      <div className={`language-menu${languageOpen ? ' is-open' : ''}`} ref={languageMenuRef}>
        <button className="language-switch" type="button" onClick={() => setLanguageOpen(open => !open)} aria-expanded={languageOpen} aria-controls="language-options" aria-label={t("Select language")}>
          <svg className="language-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9Z" /></svg>
          <span>{language === 'ar' ? 'English' : 'عربي'}</span><svg className="language-chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4" /></svg>
        </button>
        {languageOpen && <div className="language-options" id="language-options" role="group" aria-label={t("Select language")}>
          <button type="button" lang="ar" aria-pressed={language === 'ar'} onClick={() => { setLanguage('ar'); setLanguageOpen(false); }}>العربية</button>
          <button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => { setLanguage('en'); setLanguageOpen(false); }}>English</button>
        </div>}
      </div>
      {themeToggle}
    </nav>
  </header>;
}
function Footer({ theme }) {
  const {
    t
  } = useI18n();
  return <footer className="site-footer">
    <div className="footer-content">
      <div className="footer-brand">
        <Link to="/" aria-label={t("Back to top")}><img src={asset('assets/branding/logo.svg')} alt={t("Tazkarti")} /></Link>
        <p>{t("Book tickets to live matches, concerts and shows across Egypt.")}</p>
      </div>
      <div className="footer-link-group">
        <h2>{t("Explore")}</h2>
        <Link to="/events">{t("Events")}</Link>
        <Link to="/matches">{t("Matches")}</Link>
        <Link to="/faqs">{t("FAQs")}</Link>
      </div>
      <div className="footer-link-group">
        <h2>{t("Tazkarti")}</h2>
        <Link to="/">{t("Home")}</Link>
        <Link to="/about">{t("About")}</Link>
        <Link to="/contact">{t("Contact")}</Link>
      </div>
      <div className="footer-social">
        <h2>{t("Follow us")}</h2>
        <div className="footer-social-links">
          <a href="https://www.facebook.com/tazkarti/" target="_blank" aria-label={t("Facebook")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 22v-9h3l.5-3.5H14V7.3c0-1 .4-1.8 1.8-1.8h2V2.3c-.5-.1-1.6-.3-2.8-.3-3 0-5 1.9-5 5.2v2.3H7V13h3v9z" /></svg></a>
          <a href="https://www.instagram.com/tazkarti/" target="_blank" aria-label={t("Instagram")}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg></a>
          <a href="https://x.com/tazkarti" target="_blank" aria-label={t("Tazkarti on X")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 1.2h3.7l-8.1 9.2L24 22.8h-7.4l-5.8-7.6-6.7 7.6H.4l8.6-9.8L0 1.2h7.6l5.3 7 6-7Zm-1.3 19.5h2.1L6.9 3.2H4.7l12.9 17.5Z" /></svg></a>
        </div>
      </div>
    </div>
    <div className="footer-bottom"><span>© 2026 Tazkarti. All rights reserved.</span></div>
  </footer>;
}
function EventCard({
  event
}) {
  const {
    t
  } = useI18n();
  return <article className="listing"><Link to={`/ticket/${event.id}`}>
    <img loading="lazy" src={asset(event.image)} alt={t(event.title)} />
    <div className="listing-copy"><p className="when">{t(event.when)}</p><h3>{t(event.title)}</h3><p>{t(event.venue)}</p>
      <div className="listing-foot"><span>{t(event.price)}</span><strong>{t("View tickets ↗")}</strong></div>
    </div>
  </Link></article>;
}
function Home() {
  const {
    t, language
  } = useI18n();
  useHeroMotion();
  useEffect(() => {
    let cancelled = false;
    const scripts = [];
    const loadScript = (src, module = false) => new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      if (module) script.type = 'module';
      script.onload = resolve;
      script.onerror = reject;
      document.body.append(script);
      scripts.push(script);
    });
    ensureGsap().then(() => cancelled ? undefined : ensureScrollTrigger()).then(() => cancelled ? undefined : loadScript(`/scripts/home.js?mount=${Date.now()}`, true)).catch(error => console.error('Home animations failed to load.', error));
    return () => {
      cancelled = true;
      scripts.forEach(script => script.remove());
    };
  }, []);
  return <main>
    <section id="home" className="hero"><div className="halo" aria-hidden="true"><div className="rim"><div className="scene" /></div></div><div className="intro"><h1>{t("Feel it live")}</h1><p>{t("Book tickets to live matches, concerts and shows across Egypt.")}</p><div className="choices">
      <Link className="choice-card choice-events" to="/events"><span className="choice-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M13 19 16 40h16l3-21M13 19h22" /><path d="M16 19c0-2 3.6-3 8-3s8 1 8 3-3.6 3-8 3-8-1-8-3Z" /><path d="m18 18 2 3m4-5v5m4-5-2 5M19 15a3 3 0 1 1 5-2 3 3 0 1 1 5 2" /></svg></span><span className="choice-copy"><strong>{t("Entertainment")}</strong><span>{t("Event Tickets")}</span></span></Link>
      <Link className="choice-card choice-sports" to="/matches"><span className="choice-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M6 22c0-4 8-7 18-7s18 3 18 7-8 7-18 7-18-3-18-7Z" /><path d="M6 22v8c0 4 8 7 18 7s18-3 18-7v-8M6 27c0 4 8 7 18 7s18-3 18-7M20 37v5h8v-5M17 42h14" /><path d="M21 15V8h6v7m-8-4h10" /></svg></span><span className="choice-copy"><strong>{t("Sports")}</strong><span>{t("Match Tickets")}</span></span></Link>
    </div></div></section>
    <section className="upcoming" aria-labelledby="eventsTitle"><h2 className="sr-only" id="eventsTitle">{t("Upcoming Events")}</h2><div className="carousel" role="region" aria-label={t("Featured events")} aria-roledescription="carousel"><div className="stage">
      <Link className="poster current" data-index="0" to="/ticket/2250"><img src="/assets/featured/x.jpg" alt={t("Ahmed Saad and guests, 31 December, 30 June Stadium")} /></Link>
      <Link className="poster next" data-index="1" to="/ticket/2178"><img src="/assets/featured/taha.webp" alt={t("Taha Desouky, 16 December, Cairo Opera House")} /></Link>
      <Link className="poster prev" data-index="2" to="/ticket/2184"><img src="/assets/featured/omar.webp" alt={t("Omar Khairat, 8 December, Cairo Opera House")} /></Link>
    </div><div className="controls" dir={language === 'ar' ? 'rtl' : 'ltr'}><div className="dots"><button aria-label={t("Show Ahmed Saad and guests")} /><button aria-label={t("Show Taha Desouky")} /><button aria-label={t("Show Omar Khairat")} /></div></div></div></section>
    <section className="about-preview" aria-labelledby="about-title">
      <div className="ticket-copy">
        <h2 id="about-title">{t("About Tazkarti")}</h2>
        <p>{t("Tazkarti created Egypt’s first fan ID. It provides event tickets and organizes events across Egypt.")}</p>
        <p>{t("Fans can book sports and entertainment events through its marketplace, with authorized tickets and secure booking.")}</p>
        <Link className="about-link" to="/about" aria-label={t("Discover Tazkarti")}>
          {t("Discover Tazkarti")} <span className="about-link-arrow" aria-hidden="true">↗</span>
        </Link>
      </div>
      <div className="about-stub">
        <div className="about-qr-trigger">
          <span className="about-qr-card"><img src="/assets/branding/about-qr.svg" width="120" height="120" alt="" /></span>
        </div>
      </div>
    </section>
    <VenueSection />
    <section className="member"><h2>{t("Join us")}</h2><p>{t("Your next unforgettable night starts here.")}</p><div><Link className="primary" to="/register">{t("Create an account")}</Link><Link to="/login">{t("I already have an account")}</Link></div></section>
  </main>;
}
function Events() {
  const {
    t, language
  } = useI18n();
  useHeroMotion();
  const [heroImageIndex, setHeroImageIndex] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [venue, setVenue] = useState('');
  const [date, setDate] = useState('');
  const [draftQuery, setDraftQuery] = useState('');
  const [draftVenue, setDraftVenue] = useState('');
  const [draftDate, setDraftDate] = useState('');
  const toggleEventFilters = () => {
    if (!mobileFiltersOpen) {
      setDraftQuery(query);
      setDraftVenue(venue);
      setDraftDate(date);
    } else {
      setDraftQuery(query);
      setDraftVenue(venue);
      setDraftDate(date);
    }
    setMobileFiltersOpen(open => !open);
  };
  const applyEventFilters = () => {
    setQuery(draftQuery);
    setVenue(draftVenue);
    setDate(draftDate);
    setMobileFiltersOpen(false);
  };
  const resetEventFilters = () => {
    setQuery(''); setVenue(''); setDate('');
    setDraftQuery(''); setDraftVenue(''); setDraftDate('');
  };
  const eventOutlets = sportsData.outlets.filter(outlet => outlet.dedicatedTo === 'Entertainment');
  const eventCities = [...new Set(eventOutlets.map(outlet => outlet.city))].sort();
  const [eventOutletCity, setEventOutletCity] = useState('Cairo');
  const [selectedEventOutletId, setSelectedEventOutletId] = useState(eventOutlets.find(outlet => outlet.city === 'Cairo')?.id ?? eventOutlets[0]?.id);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroImageIndex(index => (index + 1) % eventHeroImages.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, []);
  const venues = [...new Set(catalog.events.map(event => event.venue))].sort();
  const dates = [...new Set(catalog.events.flatMap(event => event.days))].sort();
  const categories = catalog.categories.map(category => {
    const events = catalog.events.filter(event => {
      const searchText = `${category.name} ${event.title} ${event.venue} ${translate(category.name, 'ar')} ${translate(event.title, 'ar')} ${translate(event.venue, 'ar')}`.toLowerCase();
      return event.categoryId === category.id
        && (!venue || event.venue === venue)
        && (!date || event.days.includes(date))
        && searchText.includes(query.trim().toLowerCase());
    });
    return { ...category, filteredEvents: events };
  }).filter(category => category.filteredEvents.length > 0);
  const cityEventOutlets = eventOutlets.filter(outlet => outlet.city === eventOutletCity);
  const selectedEventOutlet = cityEventOutlets.find(outlet => outlet.id === selectedEventOutletId) || cityEventOutlets[0];
  useScrollReveal('.events-page .reveal-on-scroll', categories.map(category => `${category.id}:${category.filteredEvents.length}`).join('|'));
  return <main className="events-page app-directory" id="top">
      <section className="hero hero-events">
        <div className="halo" aria-hidden="true"><div className="rim"><div className="scene"><div className="hero-event-covers">{eventHeroImages.map((image, index) => <div key={image} className={`hero-event-cover${index === heroImageIndex ? ' is-active' : ''}`} style={{ backgroundImage: `url(${image})` }} />)}</div></div></div></div>
      </section>
      <div className="events-wrap">
        <section id="categories">
          <button type="button" className="mobile-filter-toggle" aria-expanded={mobileFiltersOpen} aria-controls="event-filter-form" onClick={toggleEventFilters}>{t("Search")}<span aria-hidden="true">⌕</span></button>
          <form id="event-filter-form" className={`event-filters directory-filters mobile-filter-panel is-revealed${mobileFiltersOpen ? ' is-open' : ''}`} onSubmit={event => { event.preventDefault(); applyEventFilters(); }}>
            <label>{t("Venue")}<ThemedSelect id="events-filter-venue" value={draftVenue} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => { setDraftVenue(value); if (!window.matchMedia('(max-width: 650px)').matches) setVenue(value); }} options={[{ value: '', label: t("All venues") }, ...venues.map(item => ({ value: item, label: t(item) }))]} /></label>
            <label>{t("Date")}<ThemedSelect id="events-filter-date" value={draftDate} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => { setDraftDate(value); if (!window.matchMedia('(max-width: 650px)').matches) setDate(value); }} options={[{ value: '', label: t("All dates") }, ...dates.map(item => ({ value: item, label: t(item) }))]} /></label>
            <label className="event-search-label">{t("Search")}<span className="event-search-field"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg><input type="search" value={draftQuery} onChange={event => { setDraftQuery(event.target.value); if (!window.matchMedia('(max-width: 650px)').matches) setQuery(event.target.value); }} placeholder={t("Find a show")} /></span></label>
            <button type="button" onClick={resetEventFilters}>{t("Reset")}</button>
            <button type="submit" className="mobile-filter-apply">{t("Search")}</button>
          </form>
          <p className="directory-result-count reveal-on-scroll" role="status">{t(categories.length)} {t(categories.length === 1 ? 'category' : 'categories')}</p>
          <div className="collection-grid">
            {categories.map((category, index) => <article className="collection reveal-on-scroll" key={category.id} style={{ '--reveal-delay': `${Math.min(index, 5) * 90}ms` }}>
                <Link to={`/events/${category.id}`}>
                  <img src={asset(category.image)} alt="" />
                  <div>
                    <h2>{t(category.name)}</h2>
                  <span>{t(`${category.filteredEvents.length} listings ↗`)}</span>
                  </div>
                </Link>
              </article>)}
          </div>
          {categories.length === 0 && <p className="directory-empty-state reveal-on-scroll">{t("No shows match this selection.")}</p>}
        </section>
        <section className="event-stores-section reveal-on-scroll" aria-labelledby="event-stores-title">
          <div className="event-store-panel store-panel">
            <div className="branch-picker">
              <label htmlFor="event-outlet-city">{t("City")}</label><ThemedSelect id="event-outlet-city" value={eventOutletCity} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => { setEventOutletCity(value); setSelectedEventOutletId(null); }} options={eventCities.map(city => ({ value: city, label: language === 'ar' ? (eventOutlets.find(outlet => outlet.city === city)?.cityAr || city) : city }))} />
              <label htmlFor="event-outlet-select">{t("Outlet")}</label><ThemedSelect id="event-outlet-select" value={selectedEventOutlet?.id ?? ''} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => setSelectedEventOutletId(Number(value))} options={cityEventOutlets.map(outlet => ({ value: outlet.id, label: language === 'ar' ? outlet.nameAr : outlet.name }))} />
              <p>{language === 'ar' ? selectedEventOutlet?.addressAr : selectedEventOutlet?.address}</p>
              {selectedEventOutlet && <a className="live-link" href={selectedEventOutlet.mapUrl} target="_blank" rel="noreferrer">{t("Find this address on Maps")}</a>}
            </div>
            <div className="store-heading"><h2 id="event-stores-title">{t("Entertainment outlets")}</h2><p>{t("7 entertainment outlets")}</p></div>
          </div>
        </section>
      </div>
    </main>;
}
function EventCategory() {
  const { t, language } = useI18n();
  const {
    categoryId
  } = useParams();
  const category = catalog.categories.find(item => item.id === categoryId);
  const categoryEvents = catalog.events.filter(event => event.categoryId === categoryId);
  const [query, setQuery] = useState('');
  const [venue, setVenue] = useState('');
  const [date, setDate] = useState('');
  const [draftQuery, setDraftQuery] = useState('');
  const [draftVenue, setDraftVenue] = useState('');
  const [draftDate, setDraftDate] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const toggleCategoryFilters = () => {
    if (mobileFiltersOpen) {
      setDraftQuery(query);
      setDraftVenue(venue);
      setDraftDate(date);
      setMobileFiltersOpen(false);
      return;
    }
    setDraftQuery(query);
    setDraftVenue(venue);
    setDraftDate(date);
    setMobileFiltersOpen(true);
  };
  const applyCategoryFilters = () => {
    setQuery(draftQuery);
    setVenue(draftVenue);
    setDate(draftDate);
    setMobileFiltersOpen(false);
  };
  const resetCategoryFilters = () => {
    setQuery('');
    setVenue('');
    setDate('');
    setDraftQuery('');
    setDraftVenue('');
    setDraftDate('');
  };
  const isMobileFilterLayout = () => window.matchMedia('(max-width: 650px)').matches;
  const venues = [...new Set(categoryEvents.map(event => event.venue))].sort();
  const dates = [...new Set(categoryEvents.flatMap(event => event.days))].sort();
  const filtered = categoryEvents.filter(event => (!venue || event.venue === venue) && (!date || event.days.includes(date)) && `${event.title} ${event.venue} ${translate(event.title, 'ar')} ${translate(event.venue, 'ar')}`.toLowerCase().includes(query.trim().toLowerCase()));
  if (!category) return <main className="events-wrap collection-page"><h1>{t("Category not found")}</h1><Link to="/events">{t("Back to events")}</Link></main>;
  const isVenueCategory = ['3', '10', '6', '11', '20'].includes(category.id);
  const categoryHeroImage = category.id === '3'
    ? 'assets/venues/opera.webp'
    : category.id === '20'
      ? 'assets/venues/darwish.webp'
      : category.image;
  return <main className={`events-page events-wrap collection-page${isVenueCategory ? ' venue-category-page' : ''}`}>
    {isVenueCategory ? <>
      <section className="category-hero" style={{ '--category-hero-image': `url("${asset(categoryHeroImage)}")` }} aria-labelledby="category-hero-title">
        <div className="category-hero-content">
          <div className="category-hero-heading"><h1 id="category-hero-title">{t(category.name)}</h1></div>
        </div>
      </section>
      <div className="category-back-row">
        <Link className="category-back-below" to="/events">{t("← All event categories")}</Link>
        <span className="category-listings-count">{t(category.count)}</span>
      </div>
    </> : <div className="events-heading"><h1>{t(category.name)}</h1><span>{t(category.count)}</span></div>}
    <button type="button" className="mobile-filter-toggle" aria-expanded={mobileFiltersOpen} aria-controls="category-filter-form" onClick={toggleCategoryFilters}>{t("Search")}<span aria-hidden="true">⌕</span></button>
    <form id="category-filter-form" className={`event-filters collection-filters mobile-filter-panel is-revealed${mobileFiltersOpen ? ' is-open' : ''}`} onSubmit={event => { event.preventDefault(); applyCategoryFilters(); }}><label>{t("Venue")}<ThemedSelect id="category-filter-venue" value={draftVenue} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => { setDraftVenue(value); if (!isMobileFilterLayout()) setVenue(value); }} options={[{ value: '', label: t("All venues") }, ...venues.map(item => ({ value: item, label: t(item) }))]} /></label><label>{t("Date")}<ThemedSelect id="category-filter-date" value={draftDate} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => { setDraftDate(value); if (!isMobileFilterLayout()) setDate(value); }} options={[{ value: '', label: t("All dates") }, ...dates.map(item => ({ value: item, label: t(item) }))]} /></label><label>{t("Search")}<input type="search" value={draftQuery} onChange={event => { setDraftQuery(event.target.value); if (!isMobileFilterLayout()) setQuery(event.target.value); }} placeholder={t("Find a show")} /></label><button type="button" onClick={resetCategoryFilters}>{t("Reset")}</button><button type="submit" className="mobile-filter-apply">{t("Search")}</button></form>
    <p id="event-count" role="status">{t(filtered.length)} {t(filtered.length === 1 ? 'listing' : 'listings')}</p><div className="event-grid">{filtered.map(event => <EventCard key={event.id} event={event} />)}</div>{filtered.length === 0 && <p>{t("No shows match this selection.")}</p>}
  </main>;
}
function Ticket() {
  const { t, language } = useI18n();
  const { id } = useParams();
  const ticket = catalog.tickets.find(item => item.id === id);
  const [performance, setPerformance] = useState(0);
  const [termsDialogOpen, setTermsDialogOpen] = useState(false);
  const terms = ticket?.termsOfEntry?.[language === 'ar' ? 'ar' : 'en'] || ticket?.termsOfEntry?.en || [];
  useEffect(() => setTermsDialogOpen(Boolean(terms.length)), [id]);
  if (!ticket) return <main className="events-wrap ticket-detail"><h1>{t("Event not found")}</h1><Link to="/events">{t("Browse events")}</Link></main>;
  const category = catalog.categories.find(item => item.id === ticket.categoryId);
  return <main className="events-wrap ticket-detail">
    <Link className="ticket-back all-events-back" to="/events">{t("← All events")}</Link>
    <div className="ticket-layout">
      <section className="ticket-feature">
        <img src={asset(ticket.image)} alt={t(ticket.title)} />
        <div className="ticket-intro">
          <h1>{t(ticket.title)}</h1>
          <p>{t(ticket.venue)}</p>
          <a href={ticket.mapUrl} target="_blank" rel="noreferrer">{t("View venue on Maps ↗")}</a>
          {terms.length > 0 && <details className="ticket-terms">
            <summary>{t("Terms of entry")}</summary>
            <ul>{terms.map((term, index) => <li key={`${index}-${term}`}>{term}</li>)}</ul>
          </details>}
        </div>
      </section>
      <section className="booking-stub">
        <h2>{t("Event ticket")}</h2>
        <div className="performance">
          {ticket.performances.length > 1 && <label htmlFor="performance">{t("Choose a performance")}</label>}
          {ticket.performances.length > 1
            ? <select id="performance" value={performance} onChange={event => setPerformance(Number(event.target.value))}>{ticket.performances.map((item, index) => <option key={`${item.label}-${index}`} value={index}>{t(item.label)}</option>)}</select>
            : <p>{t(ticket.performances[0]?.label)}</p>}
          <small>{t("Egypt local time")}</small>
        </div>
        <div className="ticket-price">{t(ticket.price)}</div>
        {ticket.ticketPriceImage && <details className="ticket-prices">
          <summary>{t("Ticket Prices")}</summary>
          <img src={asset(ticket.ticketPriceImage.replace(/^\//, ''))} alt={t("Official ticket price categories")} />
        </details>}
        <Link className="book-event" to={`/booking/event/${ticket.id}?performance=${performance}`}>{t("Choose tickets ↗")}</Link>
        <small>{t("Select ticket quantity and review your booking here.")}</small>
      </section>
    </div>
    {category && <Link className="ticket-back" to={`/events/${category.id}`}>{t("Browse")} {t(category.name)}</Link>}
    {termsDialogOpen && terms.length > 0 && <div className="ticket-terms-backdrop"><section className="ticket-terms-dialog" role="dialog" aria-modal="true" aria-labelledby="ticket-terms-title"><h2 id="ticket-terms-title">{t("Terms of entry")}</h2><ul>{terms.map((term, index) => <li key={`${index}-${term}`}>{term}</li>)}</ul><button type="button" onClick={() => setTermsDialogOpen(false)}>{t("Accept")}</button></section></div>}
  </main>;
}
const matchTicketTypes = [
  { id: 'category-3', label: 'Category 3', price: 150 },
  { id: 'category-2', label: 'Category 2', price: 250 },
  { id: 'category-1', label: 'Category 1', price: 400 }
];
function BookingPage({ type }) {
  const { t, language } = useI18n();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const eventTicket = type === 'event' ? catalog.tickets.find(item => item.id === id) : null;
  const match = type === 'match' ? sportsData.fixtures.find(item => String(item.id) === id) : null;
  const item = eventTicket || match;
  const [step, setStep] = useState(1);
  const [performance, setPerformance] = useState(Number(searchParams.get('performance')) || 0);
  const [ticketType, setTicketType] = useState(type === 'match' ? 'category-3' : 'standard');
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('Card payment');
  const [reference, setReference] = useState('');
  if (!item) return <main className="booking-page"><h1>{t("Event not found")}</h1><Link to={type === 'match' ? '/matches' : '/events'}>{t("Browse events")}</Link></main>;
  const basePrice = type === 'event' ? Number(eventTicket.price.match(/[\d,]+/)?.[0].replace(/,/g, '') || 0) : 0;
  const availableTypes = type === 'match' ? matchTicketTypes : [{ id: 'standard', label: 'Standard ticket', price: basePrice }];
  const selectedType = availableTypes.find(ticket => ticket.id === ticketType) || availableTypes[0];
  const unitPrice = selectedType.price;
  const total = unitPrice * quantity;
  const title = type === 'event' ? t(eventTicket.title) : `${t(match.home)} ${t("vs")} ${t(match.away)}`;
  const venue = type === 'event' ? t(eventTicket.venue) : t(match.stadium);
  const safePerformance = eventTicket ? Math.min(Math.max(performance, 0), eventTicket.performances.length - 1) : 0;
  const dateTime = type === 'event' ? eventTicket.performances[safePerformance]?.label : `${formatMatchDateTime(match.datetime, language)} · ${t(match.group)}`;
  const money = amount => new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(amount);
  const finishBooking = event => {
    event.preventDefault();
    setReference(`TZK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`);
    setStep(4);
  };
  return <main className="booking-page">
    <Link className="booking-back" to={type === 'match' ? '/matches' : `/ticket/${id}`}>{t("← Back")}</Link>
    <div className="booking-heading"><p>{t(type === 'match' ? "Match tickets" : "Event tickets")}</p><h1>{t("Book your tickets")}</h1></div>
    <ol className="booking-steps" aria-label={t("Booking steps")}>{["Tickets", "Your details", "Payment", "Confirmation"].map((label, index) => <li className={step === index + 1 ? 'is-current' : step > index + 1 ? 'is-complete' : ''} key={label}><span>{step > index + 1 ? '✓' : index + 1}</span><b>{t(label)}</b></li>)}</ol>
    <div className="booking-grid">
      <section className="booking-main">
        {step === 1 && <div className="booking-step-panel"><h2>{t("Choose your tickets")}</h2><p className="booking-subtitle">{t("Select a ticket category and quantity.")}</p>
          {eventTicket?.performances.length > 1 && <label className="booking-field">{t("Choose a performance")}<select value={performance} onChange={event => setPerformance(Number(event.target.value))}>{eventTicket.performances.map((item, index) => <option value={index} key={`${item.label}-${index}`}>{t(item.label)}</option>)}</select></label>}
          <div className="ticket-type-list">{availableTypes.map(option => <label className={`ticket-type-option${ticketType === option.id ? ' selected' : ''}`} key={option.id}><input type="radio" name="ticket-type" value={option.id} checked={ticketType === option.id} onChange={() => setTicketType(option.id)} /><span><b>{t(option.label)}</b><small>{type === 'match' ? t("Match ticket") : t("Event ticket")}</small></span><strong>{money(option.price)}</strong></label>)}</div>
          <div className="quantity-picker"><span>{t("Number of tickets")}</span><div><button type="button" aria-label={t("Decrease quantity")} onClick={() => setQuantity(value => Math.max(1, value - 1))}>−</button><output>{quantity}</output><button type="button" aria-label={t("Increase quantity")} onClick={() => setQuantity(value => Math.min(8, value + 1))}>+</button></div></div>
          <button className="booking-primary" type="button" onClick={() => setStep(2)}>{t("Continue")}</button>
        </div>}
        {step === 2 && <div className="booking-step-panel"><h2>{t("Your details")}</h2><p className="booking-subtitle">{t("Add the booking contact details.")}</p><form className="booking-details-form" onSubmit={event => { event.preventDefault(); setStep(3); }}><label>{t("Full name")}<input autoComplete="name" required /></label><label>{t("Email address")}<input type="email" autoComplete="email" required /></label><div className="booking-form-actions"><button className="booking-secondary" type="button" onClick={() => setStep(1)}>{t("Back")}</button><button className="booking-primary" type="submit">{t("Continue to payment")}</button></div></form></div>}
        {step === 3 && <div className="booking-step-panel"><h2>{t("Payment method")}</h2><p className="booking-subtitle">{t("Choose how you would like to pay.")}</p><div className="payment-method-list">{['Card payment', 'Mobile wallet', 'Pay at ticket collection'].map(method => <label className={paymentMethod === method ? 'selected' : ''} key={method}><input type="radio" name="payment-method" checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} /><span>{t(method)}</span></label>)}</div><div className="booking-form-actions"><button className="booking-secondary" type="button" onClick={() => setStep(2)}>{t("Back")}</button><button className="booking-primary" type="button" onClick={finishBooking}>{t("Confirm booking")}</button></div></div>}
        {step === 4 && <div className="booking-step-panel booking-confirmation"><span className="booking-success-icon" aria-hidden="true">✓</span><p className="booking-kicker">{t("Booking complete")}</p><h2>{t("Your tickets are reserved")}</h2><p>{t("Your booking reference")}</p><strong className="booking-reference">{reference}</strong><div className="booking-ticket-mini"><b>{title}</b><span>{t(dateTime)}</span><span>{venue}</span><span>{quantity} × {money(unitPrice)}</span><span>{t(paymentMethod)}</span><strong>{t("Total")}: {money(total)}</strong></div><Link className="booking-primary booking-home-link" to={type === 'match' ? '/matches' : '/events'}>{t("Back to tickets")}</Link></div>}
      </section>
      <aside className="booking-summary"><p className="booking-kicker">{t("Booking summary")}</p><h2>{title}</h2><p>{venue}</p><div className="booking-summary-row"><span>{t(dateTime)}</span></div><div className="booking-summary-row"><span>{t(selectedType.label)} × {quantity}</span><strong>{money(total)}</strong></div><div className="booking-total"><span>{t("Total")}</span><strong>{money(total)}</strong></div></aside>
    </div>
  </main>;
}
function About() {
  const { t } = useI18n();
  const values = [
    "Equal opportunities in booking tickets based on a first-come first-serve basis.",
    "Original and legitimate tickets not subject to forgery.",
    "Latest technologies in booking tickets.",
    "Convenience in guaranteeing access to fans for any sports and entertainment events."
  ];
  const [introActive, setIntroActive] = useState(0);
  const [pillarActive, setPillarActive] = useState(0);
  const [valueActive, setValueActive] = useState(0);
  useHeroMotion();
  useAboutIntroMotion();
  return <main className="about-page">
    <section className="hero about-page-hero" aria-labelledby="about-title">
      <div className="halo" aria-hidden="true"><div className="rim"><div className="scene" /></div></div>
      <div className="intro"><h1 id="about-title">{t("About Tazkarti")}</h1></div>
    </section>
    <div className="about-page-content">
        <section className="about-official-intro" aria-label={t("About Tazkarti")}>
        <div className={`about-intro-copy${introActive ? ' is-secondary-active' : ''}`}>
          <div className={`about-intro-block about-intro-primary${introActive === 0 ? ' is-active' : ''}`} onMouseEnter={() => setIntroActive(0)}><span>{t("Tazkarti is the creator of the first fan identification card in Egypt under the trademark")} <strong>{t("Tazkarti ID")}</strong>{t(". Tazkarti is also a ticketing provider for different kinds of events all around Egypt as well as an event organizer that plans and hosts its own events.")}</span></div>
          <div className={`about-intro-block about-intro-secondary${introActive === 1 ? ' is-active' : ''}`} onMouseEnter={() => setIntroActive(1)}><span>{t("We offer a ticket marketplace for any and all types of events anywhere in Egypt. By using new and high-tech systems, we guarantee authorized and original tickets, accurate delivery time, as well as safety and convenience for our customers.")}</span></div>
        </div>
      </section>
      <section className={`about-pillars${pillarActive ? ' is-mission-active' : ''}`} aria-label={t("Vision and mission")}>
        <article className={`about-pillar${pillarActive === 0 ? ' is-active' : ''}`} onMouseEnter={() => setPillarActive(0)}><span className="about-card-index">01</span><h2>{t("Vision")}</h2><p>{t("Leadership in the field of sports and entertainment—being the top recognized company with both ticketing and organizing arms.")}</p></article>
        <article className={`about-pillar${pillarActive === 1 ? ' is-active' : ''}`} onMouseEnter={() => setPillarActive(1)}><span className="about-card-index">02</span><h2>{t("Mission")}</h2><p>{t("Providing a safe and convenient marketplace for ticket buyers in different types of events using the latest booking technologies.")}</p></article>
      </section>
      <section className="about-values-section" aria-labelledby="about-values-title">
        <div className="about-section-heading"><h2 id="about-values-title">{t("Our Values")}</h2></div>
        <div className="about-values-grid">{values.map((value, index) => <article className={`about-value-card${valueActive === index ? ' is-current' : ''}`} key={value} onMouseEnter={() => setValueActive(index)}><span className="about-card-index">{String(index + 1).padStart(2, '0')}</span><p>{t(value)}</p></article>)}</div>
      </section>
      <p className="about-official-closing"><span>{t("Through Tazkarti’s portal, fans can register for a Fan ID and/or Tazkarti ID, then use them to book tickets and attend sports and entertainment events.")}</span></p>
    </div>
  </main>;
}
function Contact() {
  const { t } = useI18n();
  useHeroMotion();
  return <main className="contact-page">
    <section className="hero about-page-hero contact-page-hero" aria-labelledby="contact-title">
      <div className="halo" aria-hidden="true"><div className="rim"><div className="scene" /></div></div>
      <div className="intro"><h1 id="contact-title">{t("Contact Us")}</h1></div>
    </section>
    <div className="contact-page-content">
      <section className="contact-official-layout" aria-label={t("Contact Us")}>
        <div className="contact-official-copy">
          <p>{t("For inquiries, suggestions, or complaints, contact us at")}</p>
          <div className="contact-hotline" dir="ltr"><span className="contact-hotline-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6.6 3.5 9.2 3l2 4.3-1.8 1.5a15 15 0 0 0 5.8 5.8l1.5-1.8 4.3 2-.5 2.6a2 2 0 0 1-2.2 1.6A16 16 0 0 1 5 5.7a2 2 0 0 1 1.6-2.2Z" /></svg></span><strong>15355</strong></div>
          <p className="contact-form-intro">{t("Or fill in this form and we will get back to you.")}</p>
        </div>
        <form className="contact-form-card contact-official-form" onSubmit={event => event.preventDefault()}>
          <label>{t("Subject*")}<select name="subject" defaultValue="" required><option value="" disabled>{t("-- Select --")}</option><option>{t("Technical Support")}</option><option>{t("Suggestion")}</option><option>{t("Complaint")}</option></select></label>
          <div className="contact-form-row">
            <label>{t("Name*")}<input name="name" autoComplete="name" maxLength="50" required /></label>
            <label>{t("Email*")}<input name="email" type="email" autoComplete="email" placeholder={t("example@example.com")} maxLength="50" required /></label>
          </div>
          <div className="contact-form-row">
            <label>{t("Mobile Number")}<input name="mobileNumber" type="tel" autoComplete="tel" placeholder="+20" /></label>
            <label>{t("FanID")}<input name="fanID" inputMode="numeric" maxLength="14" /></label>
          </div>
          <label>{t("Message*")}<textarea name="message" rows="5" maxLength="1000" required /></label>
          <button type="submit">{t("Send")}</button>
        </form>
      </section>
    </div>
  </main>;
}
function AccountPage({ mode }) {
  return <main className="account-page"><section className={`account-card account-card-${mode}`}>
    {mode === 'register' ? <RegistrationForm /> : mode === 'login' ? <SignInForm /> : <UpdateInformationForm />}
  </section></main>;
}
function AccountHeading({ title }) {
  const { t } = useI18n();
  return <div className="account-heading"><h1>{t(title)}</h1><p>{t("Fill in all the required fields marked by (*).")}</p></div>;
}
function RegistrationForm() {
  const { t } = useI18n();
  const [step, setStep] = useState(1);
  const [termsOpen, setTermsOpen] = useState(false);
  const [nationality, setNationality] = useState('');
  const [country, setCountry] = useState('');
  const [codeVisible, setCodeVisible] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [verified, setVerified] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [accountType, setAccountType] = useState('sports');
  const [personalInfo, setPersonalInfo] = useState({ firstName: '', middleName: '', lastName: '', motherName: '', bloodType: 'Prefer Not To Say', gender: 'Prefer Not To Say' });
  const [personalSubmitted, setPersonalSubmitted] = useState(false);
  const [documentInfo, setDocumentInfo] = useState({ nationalId: '', idImage: null, personalPhoto: null });
  const [documentErrors, setDocumentErrors] = useState({});
  const [registrationSubmitted, setRegistrationSubmitted] = useState(false);
  const [city, setCity] = useState('');
  const formRef = useRef(null);
  const cities = ['Alexandria', 'Aswan', 'Asyut', 'Beheira', 'Beni Suef', 'Cairo', 'Dakahlia', 'Damietta', 'Faiyum', 'Gharbia', 'Giza', 'Ismailia', 'Kafr El Sheikh', 'Luxor', 'Matrouh', 'Minya', 'Monufia', 'New Valley', 'North Sinai', 'Port Said', 'Qalyubia', 'Qena', 'Red Sea', 'Sharqia', 'Sohag', 'South Sinai', 'Suez'];
  const countries = ['Afghanistan', 'Algeria', 'Australia', 'Bahrain', 'Canada', 'Egypt', 'France', 'Germany', 'India', 'Iraq', 'Italy', 'Jordan', 'Kuwait', 'Lebanon', 'Libya', 'Morocco', 'Oman', 'Palestine', 'Qatar', 'Saudi Arabia', 'Sudan', 'Syria', 'Tunisia', 'Turkey', 'United Arab Emirates', 'United Kingdom', 'United States', 'Yemen', 'Other'];
  const isEgyptian = nationality === 'Egyptian';
  const verificationLabel = isEgyptian ? 'Verify your mobile number' : 'Verify your email address';
  const verificationHelp = isEgyptian
    ? "Choose the country code, enter your mobile number, and then use the 'Send' button to receive the verification code."
    : "Enter your email address, and then use the 'Send' button to receive the verification code.";
  const canVerify = verificationCode.trim().length === 6;
  const canSendCode = isEgyptian ? phoneNumber.trim().length >= 7 : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress.trim());
  const sendCode = () => { setCodeVisible(true); setVerified(false); setVerificationCode(''); };
  const verifyCode = () => { if (canVerify) setVerified(true); };
  const personalDetailsReady = Boolean(
    personalInfo.firstName.trim() &&
    personalInfo.middleName.trim() &&
    personalInfo.lastName.trim() &&
    (accountType === 'entertainment' || personalInfo.motherName.trim())
  );
  const continueRegistration = event => {
    event.preventDefault();
    if (!formRef.current?.reportValidity() || !verified) return;
    setStep(3);
  };
  const attachDocument = (field, file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setDocumentInfo(info => ({ ...info, [field]: null }));
      setDocumentErrors(errors => ({ ...errors, [field]: 'Only JPG and PNG files are supported.' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setDocumentInfo(info => ({ ...info, [field]: null }));
      setDocumentErrors(errors => ({ ...errors, [field]: 'The maximum file size is 5 MB.' }));
      return;
    }
    setDocumentInfo(info => ({ ...info, [field]: file }));
    setDocumentErrors(errors => ({ ...errors, [field]: '' }));
  };
  const documentsReady = /^\d{14}$/.test(documentInfo.nationalId) && documentInfo.idImage && documentInfo.personalPhoto;
  return <>
    {!registrationSubmitted && <AccountHeading title="Sign up for Tazkarti Account" />}
    {!registrationSubmitted && <ol className="account-steps" aria-label={t("Registration steps")}>{[1, 2, 3, 4].map(number => <li className={number === step ? 'is-current' : number < step ? 'is-complete' : ''} key={number}><span>{number < step ? '✓' : number}</span></li>)}</ol>}
    {step === 1 && <section className="registration-step"><h2>{t("Select Your Nationality")}</h2><p>{t("Specify if you are Egyptian or from another country.")}</p><div className="nationality-options">
      {['Egyptian', 'Other Nationalities'].map(item => <button type="button" className="nationality-option" key={item} onClick={() => { setNationality(item); setCountry(item === 'Egyptian' ? 'Egypt' : ''); setCodeVisible(false); setVerified(false); setVerificationCode(''); setCity(''); setStep(2); }}><span className={`nationality-icon ${item === 'Egyptian' ? 'nationality-icon-egypt' : 'nationality-icon-globe'}`} aria-hidden="true">{item === 'Egyptian' ? <svg viewBox="0 0 72 72" role="img" aria-label=""><defs><clipPath id="egypt-flag-circle"><circle cx="36" cy="36" r="34" /></clipPath></defs><g clipPath="url(#egypt-flag-circle)"><path fill="#ce1126" d="M0 0h72v24H0z"/><path fill="#fff" d="M0 24h72v24H0z"/><path fill="#000" d="M0 48h72v24H0z"/><path fill="#c09300" d="M33 28h6v16h-6zM29 31h14v4H29zM30 39h12v3H30z"/><path fill="#c09300" d="m32 27 4 3 4-3-1 5h-6z"/></g><circle cx="36" cy="36" r="34" fill="none" stroke="#ffffff40" strokeWidth="2"/></svg> : '🌍'}</span><strong>{t(item)}</strong></button>)}
    </div></section>}
    {step === 2 && <form ref={formRef} className="account-form" onSubmit={continueRegistration}>
      <section className="registration-step"><h2>{t("Contact Information")}</h2><p>{t("Make sure you provide your personal mobile number and email address.")}</p>
        <div className="account-form-grid">
          <label>{t("Country of Nationality*")}<select value={country} onChange={event => setCountry(event.target.value)} required disabled={isEgyptian}><option value="">{t("-- Select --")}</option>{countries.map(value => <option key={value} value={value}>{t(value)}</option>)}</select></label>
          {isEgyptian && <>
            <label>{t("City*")}<select required value={city} onChange={event => { setCity(event.target.value); setVerified(false); }}><option value="" disabled>{t("-- Select --")}</option>{cities.map(item => <option key={item} value={item}>{t(item)}</option>)}</select></label>
            <label>{t("Region*")}<select required defaultValue="" disabled={!city}><option value="" disabled>{t("-- Select --")}</option>{(city === 'Cairo' ? ['Cairo', 'Nasr City', 'Heliopolis', 'Maadi', 'Other'] : city === 'Alexandria' ? ['Alexandria', 'Montaza', 'Sidi Gaber', 'Smouha', 'Other'] : [city, 'Other']).map(region => <option key={region} value={region}>{t(region)}</option>)}</select></label>
          </>}
          <label>{t("Language of communication")}<select defaultValue="Arabic"><option>{t("Arabic")}</option><option>{t("English")}</option><option>{t("French")}</option></select></label>
          <label>{t("Date of birth*")}<input type="date" required /></label>
          {isEgyptian && <label>{t("Email")}<input type="email" autoComplete="email" value={emailAddress} onChange={event => setEmailAddress(event.target.value)} /></label>}
        </div>
        <label className="account-checkbox"><input type="checkbox" required /> <span>{t("I have read and agree to the")} <button type="button" className="account-inline-link" onClick={() => setTermsOpen(true)}>{t("Terms & Conditions*")}</button></span></label>
      </section>
      <section className="registration-step verify-step"><h2>{t(verificationLabel)}</h2><p>{t(verificationHelp)}</p>
        {isEgyptian
          ? <div className="account-phone-row"><label>{t("Mobile number*")}<div className="account-phone-input"><select aria-label={t("Country code")} defaultValue="+20"><option value="+20">🇪🇬</option><option value="+971">🇦🇪</option><option value="+966">🇸🇦</option><option value="+1">🇺🇸</option><option value="+44">🇬🇧</option></select><input type="tel" autoComplete="tel-national" minLength={7} maxLength={15} value={phoneNumber} placeholder="+20" required onChange={event => { setPhoneNumber(event.target.value); setVerified(false); setCodeVisible(false); }} /></div></label><button type="button" className="account-secondary-button account-send-button" onClick={sendCode} disabled={!canSendCode}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h10v17H7zM10 6h4M10 18h4" /></svg>{t("Send")}</button></div>
          : <div className="account-phone-row"><label>{t("Email*")}<input type="email" autoComplete="email" required value={emailAddress} onChange={event => { setEmailAddress(event.target.value); setVerified(false); setCodeVisible(false); }} placeholder="example@example.com" /></label><button type="button" className="account-secondary-button account-send-button" onClick={sendCode} disabled={!canSendCode}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h10v17H7zM10 6h4M10 18h4" /></svg>{t("Send")}</button></div>}
        <div className="account-phone-row"><label>{t("Verification code*")}<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={verificationCode} placeholder="124356" disabled={!codeVisible} onChange={event => { setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 6)); setVerified(false); }} /></label><button type="button" className="account-secondary-button" onClick={verifyCode} disabled={!codeVisible || !canVerify}>{t("Verify")}</button></div>
        {verified && <p className="verification-confirmation" role="status">{t("Verified")}</p>}
      </section>
      <section className="registration-step account-type-step"><h2>{t("Tazkarti Account Type*")}</h2><div className="account-type-options"><label><input type="radio" name="account-type-step-two" checked={accountType === 'entertainment'} onChange={() => setAccountType('entertainment')} />{t("Entertainment Account Only (instant activation)")}</label><label><input type="radio" name="account-type-step-two" checked={accountType === 'sports'} onChange={() => setAccountType('sports')} />{t("Sports and Entertainment Account")}</label></div></section>
      <div className="account-form-actions"><button type="button" className="account-secondary-button" onClick={() => setStep(1)}>{t("Back")}</button><button type="submit" className="account-primary-button" disabled={!verified}>{t("Proceed")}</button></div>
    </form>}
    {step === 3 && <form className="personal-information-form" onSubmit={event => { event.preventDefault(); setPersonalSubmitted(true); if (personalDetailsReady) { setStep(4); if (accountType === 'entertainment') setRegistrationSubmitted(true); } }}>
      <section className="registration-step personal-information-step"><h2>{t("Personal Information")}</h2><p>{t("Make sure you provide your correct personal information as stated in your National ID.")}</p>
        <label className="personal-field-label">{t(accountType === 'sports' ? 'Name in Arabic*' : 'Name*')}
          <div className="personal-name-fields">
            <input dir={accountType === 'sports' ? 'rtl' : undefined} value={personalInfo.firstName} onChange={event => setPersonalInfo(value => ({ ...value, firstName: event.target.value }))} onBlur={() => setPersonalSubmitted(true)} placeholder={t(accountType === 'sports' ? 'First name in Arabic' : 'First Name')} required />
            <input dir={accountType === 'sports' ? 'rtl' : undefined} value={personalInfo.middleName} onChange={event => setPersonalInfo(value => ({ ...value, middleName: event.target.value }))} onBlur={() => setPersonalSubmitted(true)} placeholder={t(accountType === 'sports' ? 'Middle name in Arabic' : 'Middle Name')} required />
            <input dir={accountType === 'sports' ? 'rtl' : undefined} value={personalInfo.lastName} onChange={event => setPersonalInfo(value => ({ ...value, lastName: event.target.value }))} onBlur={() => setPersonalSubmitted(true)} placeholder={t(accountType === 'sports' ? 'Last name in Arabic' : 'Last Name')} required />
          </div>
          {personalSubmitted && !personalInfo.firstName.trim() && <span className="personal-field-error" role="alert">{t("This field is required.")}</span>}
          {personalSubmitted && personalInfo.firstName.trim() && !personalInfo.middleName.trim() && <span className="personal-field-error" role="alert">{t("This field is required.")}</span>}
          {personalSubmitted && personalInfo.middleName.trim() && !personalInfo.lastName.trim() && <span className="personal-field-error" role="alert">{t("This field is required.")}</span>}
        </label>
        {accountType === 'sports' && <label className="personal-field-label personal-mother-name">{t("Mother Name in Arabic*")}
          <p>{t("To ensure that your data is not being used by someone else, enter your mother's name as stated in your birth certificate.")}</p>
          <input dir="rtl" value={personalInfo.motherName} onChange={event => setPersonalInfo(value => ({ ...value, motherName: event.target.value }))} onBlur={() => setPersonalSubmitted(true)} placeholder={t("Enter your mother's name in Arabic")} required />
          {personalSubmitted && !personalInfo.motherName.trim() && <span className="personal-field-error" role="alert">{t("This field is required.")}</span>}
        </label>}
        <div className="personal-select-fields">
          <label className="personal-field-label">{t("Blood type")}<select value={personalInfo.bloodType} onChange={event => setPersonalInfo(value => ({ ...value, bloodType: event.target.value }))}>{['Prefer Not To Say', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(type => <option key={type}>{t(type)}</option>)}</select></label>
          <label className="personal-field-label">{t("Gender")}<select value={personalInfo.gender} onChange={event => setPersonalInfo(value => ({ ...value, gender: event.target.value }))}>{['Prefer Not To Say', 'Male', 'Female'].map(gender => <option key={gender}>{t(gender)}</option>)}</select></label>
        </div>
      </section>
      <div className="account-form-actions personal-form-actions"><button type="button" className="account-secondary-button" onClick={() => setStep(2)}>{t("Back")}</button><button type="submit" className="account-primary-button" disabled={!personalDetailsReady}>{t("Proceed")}</button></div>
    </form>}
    {step === 4 && accountType === 'sports' && !registrationSubmitted && <form className="personal-information-form documents-form" onSubmit={event => { event.preventDefault(); if (documentsReady) setRegistrationSubmitted(true); }}>
      <section className="registration-step personal-information-step documents-step"><h2>{t("Documents")}</h2><p>{t("Make sure you provide the required information as stated in your National ID.")}</p>
        <label className="personal-field-label document-id-label"><span className="document-id-label-row">{t("National ID number*")}<span className="document-digit-note">{t("14 digits")}</span></span><input inputMode="numeric" maxLength={14} value={documentInfo.nationalId} onChange={event => setDocumentInfo(info => ({ ...info, nationalId: event.target.value.replace(/\D/g, '').slice(0, 14) }))} placeholder="12345678901234" required /></label>
        <div className="document-upload-grid">
          <section className="document-upload-card"><div className="document-upload-heading"><span className="document-upload-icon" aria-hidden="true">▤</span><div><h3>{t("Image of National ID*")}</h3><p>{t("Attach a clear image of your national ID.")}</p></div></div>
            <label className="document-file-control"><span className="document-file-name">{documentInfo.idImage?.name || t("Choose image")}</span><span className="document-file-action">{t("Attach image")}</span><input type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" onChange={event => attachDocument('idImage', event.target.files?.[0])} /></label>
            <small>{t("Supported file types: JPG and PNG. Maximum file size: 5 MB.")}</small>{documentErrors.idImage && <span className="personal-field-error">{t(documentErrors.idImage)}</span>}
            <div className="document-card-hint"><span aria-hidden="true">✓</span>{t("Make sure the full ID is visible and readable.")}</div>
          </section>
          <section className="document-upload-card"><div className="document-upload-heading"><span className="document-upload-icon" aria-hidden="true">▧</span><div><h3>{t("Image of Personal Photo*")}</h3><p>{t("Attach a recent, clear personal photo.")}</p></div></div>
            <label className="document-file-control"><span className="document-file-name">{documentInfo.personalPhoto?.name || t("Choose image")}</span><span className="document-file-action">{t("Attach image")}</span><input type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" onChange={event => attachDocument('personalPhoto', event.target.files?.[0])} /></label>
            <small>{t("Supported file types: JPG and PNG. Maximum file size: 5 MB.")}</small>{documentErrors.personalPhoto && <span className="personal-field-error">{t(documentErrors.personalPhoto)}</span>}
            <div className="document-photo-guidance"><h4>{t("Photo requirements")}</h4><ul>{["Right-side-up and not rotated.", "No more than 12 months old.", "Face should take up 70–80% of the photo.", "No sunglasses, hats, or caps.", "Show only yourself with a neutral expression.", "The image must be clear and high quality."].map(rule => <li key={rule}>{t(rule)}</li>)}</ul></div>
          </section>
        </div>
      </section>
      <div className="account-form-actions document-form-actions"><button type="button" className="account-secondary-button" onClick={() => setStep(3)}>{t("Back")}</button><button type="submit" className="account-primary-button" disabled={!documentsReady}>{t("Proceed")}</button></div>
    </form>}
    {step === 4 && registrationSubmitted && <section className="registration-success"><h2>{t("Your request has been successfully submitted.")}</h2><span className="registration-success-icon" aria-hidden="true">✓</span><p>{t("You will receive your login information on your registered mobile number and email.")}</p><button type="button" className="account-primary-button" onClick={() => { setRegistrationSubmitted(false); setStep(1); }}>{t("Back")}</button></section>}
    {termsOpen && <AccountTermsDialog onClose={() => setTermsOpen(false)} />}
  </>;
}
function AccountTermsDialog({ onClose }) {
  const { language, t } = useI18n();
  const isArabic = language === 'ar';
  useEffect(() => {
    const handleKeyDown = event => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);
  const sections = isArabic ? [
    { title: 'مقدمة', paragraphs: [
      'تعنى (سياسة الخصوصية) لدينا طريقة جمعنا وحفظنا واستخدامنا وطريقة حماية معلوماتك الشخصية ومن المهم أن تقوم بالاطلاع على سياسة الخصوصية هذه. ونقصد بالمعلومات الشخصية المعلومات التي ترتبط بشخص معين والتي تستخدم في التعريف به.',
      'قد نقوم بتعديل (سياسة الخصوصية) في أي وقت وذلك من خلال الإعلان عن هذا التعديل بنشر النسخة المعدلة على الموقع. وتكون النسخة المعدلة من (سياسة الخصوصية) سارية المفعول اعتبارًا من تاريخ نشرها. في أعقاب النشر يعتبر استمرارك في استخدام الموقع موافقة منك بالشروط والبنود الواردة في النسخة المعدلة لطريقة معالجتنا وتعاملنا مع معلوماتك الشخصية التي كنت قد زودتنا بها.',
      'إن قيامك بتسجيل بياناتك من خلال موقع تذكرتي أو القيام بأي من الخدمات التي يؤديها ويتيحها الموقع يؤكد على العلم اليقيني والموافقة النهائية منك على كافة الشروط والبنود التي تحكم علاقتك بالموقع وبالشركة.'
    ] },
    { title: 'أولاً: سياسة الخصوصية', subtitle: 'تغطي (سياسة الخصوصية) المواضيع التالية', bullets: ['جمعنا لمعلوماتك الشخصية', 'استخدامنا لمعلوماتك الشخصية'], subsections: [
      { title: 'جمعنا لمعلوماتك الشخصية', paragraphs: [
        'كجزء من التسجيل على الموقع أو استخدامه سوف يطلب منك تزويدنا بمعلومات شخصية محددة مثل اسمك وعنوان الإقامة وبريدك الإلكتروني و/أو رقم هاتفك ومعلومات أخرى مشابهة. إضافة إلى ذلك وبهدف توثيقنا لشخصيتك، نحتاج منك أن تقدم لنا رقم وصورة من إثبات شخصية ساري المفعول.',
        'سوف يتم جمع معلومات عن أنشطتك على الموقع سواء كانت عملية شراء تذاكر أو إضافة مرافقين ...إلخ.',
        'الرجاء ملاحظة أننا قد نستخدم عنوان برتوكول الإنترنت لتحليل أنشطتك لتحسين إدارة الموقع.',
        'قد نجمع معلومات إضافية حول جهاز الكمبيوتر الخاص بك (على سبيل المثال نوع المتصفح) ومعلومات التصفح (على سبيل المثال الصفحات التي تزورها على الموقع) بالإضافة إلى عدد المرات والأوقات التي تستخدم خلالها الموقع.',
        'قد نجمع معلومات إضافية عنك بطرق أخرى مثل الشكاوى المقدمة منك أو الاقتراحات.'
      ] },
      { title: 'استخدامنا لمعلوماتك الشخصية', paragraphs: [
        'برغم حرصنا على خصوصيتك، إلا أننا قد نحتاج إلى الإفصاح عن معلوماتك الشخصية لأجهزة الأمن المختصة وجهات تنفيذ القانون والهيئات الحكومية أو الغير بأوامر من المحكمة أو غيرها من الدوائر القانونية.',
        'لا نبيع أو نؤجر أيًا من معلوماتك الشخصية لأي من الغير ضمن نطاق عملنا المعتاد وسوف نشارك فقط معلوماتك الشخصية فقط وفق ما جاء في سياسة الخصوصية.',
        'بمجرد تسجيلك في أو استخدامك للموقع تكون قد علمت ووافقت على كل ما سبق وأنك منحتنا تفويضًا واضحًا لتسلمك رسائل إلكترونية ترويجية حول خدماتنا إضافةً إلى رسائل إلكترونية بخصوص التغيرات والملامح الجديدة على الموقع.'
      ] }
    ] },
    { title: 'ثانيًا: القواعد التنظيمية', paragraphs: ['يحق للشركة إلغاء الخدمة ومنع الدخول للحدث أو طلب مغادرة مكان الحدث في الحالات الآتية:'], bullets: [
      'حالات تتعلق بالأمن والسلامة أو التراخيص؛',
      'في حال تصرفك بطريقة أثرت أو قد تؤثر على استمتاع غيرك من الحضور بالحدث؛',
      'في حال قيامك باستخدام لغة أو تصرفات قد تدل على العنف، التهديد، أذية الغير أو تهديد الأمن العام للحدث؛',
      'إذا رأى منظمو الحدث أنك تحت تأثير الكحول أو العقاقير المخدرة؛',
      'في حال عدم تمكنك من توفير إثبات شخصي أو عمري عندما يطلب منك ذلك؛',
      'في حال رفضك للتفتيش الأمني؛',
      'في حال خرقك للشروط والأحكام؛',
      'في حال كون تذكرتك غير صحيحة؛'
    ], paragraphsAfter: [
      'لن يتم إعادة أي مبالغ مالية في حالة منعك من الدخول أو إخراجك من مكان الحدث؛',
      'يحق للشركة إجراء التفتيش الأمني ومصادرة أي غرض قد يراه أي من العاملين بها أنه قد يشكل خطر أو أذية للحاضرين أو أي غرض يمنع إدخاله لأرض الحدث حسب الشرو، منها على سبيل المثال لا الحصر: المواد المحظورة قانونياً؛ أقلام الليزر؛ الحيوانات و/أو القوارض؛ الأطعمة والمشروبات من خارج أرض الحدث؛ و/أو أي غرض قد يستخدم كسلاح (بما في ذلك الأدوات الحادة والسكاكين)؛',
      'لا تكون الشركة أو الجهة صاحبة الحدث أو صاحبة الحق في تنظيمه و/أو إدارته مسؤولة عن أي حالة ضياع، سرقة، أو تلف؛',
      'ضرورة الالتزام بجميع التعليمات الموجهة من قبل منظمي الحدث ومن يتبع الشركة في حال وجود أي ملاحظة قبل أو أثناء الحدث، والتواصل مع أحد المنظمين أو مع موقع تذكرتي.',
      'إصدار التذكرة المطلوبة يعنى موافقتك الكاملة على الظهور بشكل جزئي أو كامل بدون أي عائد مادي في أي محتوى مرئي أو بصري للاستخدام بأي شكل من الأشكال الإعلامية في أي وقت وفي أي مكان حول العالم بما في ذلك التصوير الذي من الممكن أن تقوم به جهات الأمن لضمان سلامة الحاضرين ومنع الجريمة.'
    ] },
    { title: 'ثالثًا: حدود المسؤولية', paragraphs: [
      'لا تكون الشركة مسئولة عن أي أخطاء أو أعمال من جانب الغير ومنها على سبيل المثال لا الحصر الجهة صاحبة الحدث أو صاحبة الحق في تنظيمه و/أو إدارته أو الجهات الأمنية أو أي جهة حكومية يترتب عليها عدم قدرة العميل على التمتع بالخدمة وكذلك أي حوادث طبيعية أو أعمال شغب أو أحداث إرهابية يترتب عليها عدم تمكن العميل من الدخول إلى أرض الحدث أو التمتع بالخدمة. وفى جميع الأحوال تتحمل الجهة صاحبة الحدث أو صاحبة الحق في تنظيمه و/أو إدارته مسئولية تعويض العميل إما برد قيمة التذكرة أو بإعطائه تذكرة لحدث آخر قادم بنفس القيمة. وفى جميع الأحوال لا يحق للعميل الرجوع على الشركة لأي سبب كان أو بأي مطالبة أو تعويض كان، ما لم تكن الشركة قد تسببت بخطئها أو بإهمالها في حدوث هذه المخالفة وتحقق مسئوليتها. كما لا تتحمل الشركة مسئولية إلغاء الحدث أو تأجيله لأسباب خارجة عن إرادتها. كما لا تكون الشركة مسئولة عن أي تلف للتذكرة أو ضياعها، ولن تقوم بتعويض العميل عن ذلك ما لم يكن ذلك راجع إلى إهمال أحد مسئوليها.'
    ] },
    { title: 'رابعًا: الفصل في النزاعات والقانون الواجب التطبيق', paragraphs: [
      'تخضع هذه الشروط والاحكام إلى كافة ما نصت عليه قوانين جمهورية مصر العربية، وتكون هذه القوانين هي المرجع في تفسير أي بند ورد بها، ويكون الفصل في أي خلاف أو نزاع يقوم بشأنها من اختصاص المحاكم المصرية وفقاً لقواعد الاختصاص المعمول بها.'
    ] }
  ] : [
    { title: 'Introduction', paragraphs: [
      'This Privacy Policy explains how we collect, store, use, and protect your personal information. Please read it carefully. Personal information means information relating to an identifiable person that can be used to identify them.',
      'We may amend this Privacy Policy at any time by publishing a revised version on the site. The revised policy takes effect on its publication date. If you continue using the site after publication, you agree to the terms in the revised policy regarding how we process and handle the personal information you provided.',
      'Registering your information on Tazkarti or using any service provided or made available through the site confirms your knowledge of and final acceptance of all terms governing your relationship with the site and the company.'
    ] },
    { title: 'First: Privacy Policy', subtitle: 'This Privacy Policy covers the following topics', bullets: ['Collection of your personal information', 'Use of your personal information'], subsections: [
      { title: 'Collection of your personal information', paragraphs: [
        'As part of registering for or using the site, you may be asked to provide specific personal information, such as your name, residential address, email address and/or phone number, and similar details. To verify your identity, we also need the number and a copy of a valid identity document.',
        'Information about your activities on the site will be collected, such as purchasing tickets or adding companions, and so on.',
        'Please note that we may use your Internet Protocol address to analyze activity and improve site management.',
        'We may collect additional information about your computer, such as browser type, and browsing information, such as the pages you visit, as well as how often and when you use the site.',
        'We may collect additional information about you in other ways, such as through complaints or suggestions you submit.'
      ] },
      { title: 'Use of your personal information', paragraphs: [
        'Although we take care to protect your privacy, we may need to disclose your personal information to security authorities, law enforcement bodies, government agencies, or others when ordered by a court or another legal authority.',
        'In the ordinary course of our business, we do not sell or rent your personal information to third parties. We share personal information only as described in this Privacy Policy.',
        'By registering on or using the site, you acknowledge and agree to the above and authorize us to send promotional emails about our services, as well as emails about changes and new features on the site.'
      ] }
    ] },
    { title: 'Second: Event Rules', paragraphs: ['The company may cancel a service, deny entry to an event, or ask an attendee to leave in the following cases:'], bullets: [
      'Security, safety, or licensing concerns;',
      'Conduct that has affected or may affect other attendees’ enjoyment of the event;',
      'Language or conduct indicating violence, threats, harm to others, or a threat to public safety at the event;',
      'If event organizers believe you are under the influence of alcohol or drugs;',
      'Failure to provide proof of identity or age when requested;',
      'Refusal to undergo a security check;',
      'Breach of these terms and conditions;',
      'An invalid ticket;'
    ], paragraphsAfter: [
      'No refund will be issued if you are denied entry or removed from the event venue;',
      'The company may conduct security checks and confiscate any item that staff consider dangerous or harmful to attendees, or any item prohibited at the venue. Examples include illegal substances, laser pointers, animals or rodents, outside food and drinks, and anything that could be used as a weapon, including sharp objects and knives;',
      'The company, event owner, or party entitled to organize and/or manage the event is not responsible for lost, stolen, or damaged belongings;',
      'You must follow all instructions from event organizers and company staff before and during the event, and contact an organizer or Tazkarti if you have a concern.',
      'By obtaining a ticket, you fully agree that you may appear, in part or in full and without compensation, in visual or audiovisual material used for media purposes anywhere in the world, including recordings made by security authorities to protect attendees and prevent crime.'
    ] },
    { title: 'Third: Limitation of Liability', paragraphs: [
      'The company is not responsible for errors or actions by third parties, including the event owner or organizer, security authorities, or government agencies, that prevent the customer from using the service. This also applies to natural disasters, riots, or terrorist acts that prevent entry to or enjoyment of an event. In all cases, the event owner or the party entitled to organize and/or manage the event is responsible for compensating the customer, either by refunding the ticket price or providing a ticket to another upcoming event of the same value. The customer may not bring a claim for compensation against the company unless the company caused the breach through fault or negligence and is found responsible. The company is also not responsible for an event being cancelled or postponed for reasons beyond its control, or for a ticket being damaged or lost, unless that resulted from negligence by one of its representatives.'
    ] },
    { title: 'Fourth: Disputes and Governing Law', paragraphs: [
      'These terms are governed by the laws of the Arab Republic of Egypt, which will be used to interpret their provisions. Any dispute arising from these terms will be heard by the Egyptian courts under the applicable jurisdiction rules.'
    ] }
  ];
  return <div className="account-terms-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="account-terms-dialog" role="dialog" aria-modal="true" aria-labelledby="account-terms-title" dir={isArabic ? 'rtl' : 'ltr'}>
      <header><h2 id="account-terms-title">{isArabic ? 'سياسة الخصوصية والشروط والأحكام (شركة تذكرتي)' : 'Tazkarti Privacy Policy and Terms & Conditions'}</h2></header>
      {sections.map(section => <section className="account-terms-section" key={section.title}>
        <h3>{section.title}</h3>
        {section.subtitle && <h4>{section.subtitle}</h4>}
        {section.paragraphs?.map((paragraph, index) => <p key={`${section.title}-p-${index}`}>{paragraph}</p>)}
        {section.bullets && <ul>{section.bullets.map((item, index) => <li key={`${section.title}-li-${index}`}>{item}</li>)}</ul>}
        {section.paragraphsAfter?.map((paragraph, index) => <p key={`${section.title}-after-${index}`}>{paragraph}</p>)}
        {section.subsections?.map(subsection => <div className="account-terms-subsection" key={subsection.title}><h4>{subsection.title}</h4>{subsection.paragraphs.map((paragraph, index) => <p key={`${subsection.title}-${index}`}>{paragraph}</p>)}</div>)}
      </section>)}
      <div className="account-terms-actions"><button type="button" className="account-terms-close-button" onClick={onClose}>{isArabic ? 'إغلاق' : 'Close'}</button></div>
    </section>
  </div>;
}
function SignInForm() {
  const { t } = useI18n();
  return <><AccountHeading title="Sign in to your account" /><form className="account-form sign-in-form" onSubmit={event => event.preventDefault()}>
    <label>{t("Tazkarti ID *")}<input autoComplete="username" inputMode="numeric" placeholder="12345678901234" required /><span className="account-field-recovery"><Link to="/account/forget-id">{t("Forgot Tazkarti ID?")}</Link></span></label>
    <label>{t("Password *")}<div className="password-field"><input type="password" autoComplete="current-password" placeholder={t("Password")} required /></div><span className="account-field-recovery"><Link to="/account/forget-password">{t("Forgot Password?")}</Link></span></label>
    <div className="sign-in-register"><span>{t("Do not have an account?")}</span><Link to="/register">{t("Register Now!")}</Link></div>
    <button type="submit" className="account-primary-button">{t("Sign in")}</button>
  </form></>;
}
function UpdateInformationForm() {
  const { t } = useI18n();
  const [ready, setReady] = useState(false);
  return <><AccountHeading title="Update Information" /><form className="account-form update-form" onSubmit={event => event.preventDefault()} onInput={event => setReady(event.currentTarget.checkValidity())}>
    <label>{t("Request Number*")}<input placeholder="XX1234" required /></label>
    <label><span className="account-field-label-row">{t("National ID/Passport No.*")}<span className="field-hint">{t("Last 4 Digits")}</span></span><input inputMode="numeric" maxLength={4} required /></label>
    <button type="submit" className="account-primary-button" disabled={!ready}>{t("Edit Request")}</button>
  </form></>;
}
function AccountRecoveryPage({ mode }) {
  const { t } = useI18n();
  const password = mode === 'password';
  const [identityNumber, setIdentityNumber] = useState('');
  return <main className="account-page"><section className="account-card account-card-recovery">
    <AccountHeading title={password ? "Reset Your Sports Account Password" : "Forgot Tazkarti ID?"} />
    <form className="account-form" onSubmit={event => event.preventDefault()}>
      {password ? <><label>{t("Tazkarti ID *")}<input inputMode="numeric" required /></label><label><span className="account-field-label-row">{t("National ID/Passport No. *")}<span className="field-hint">{t("Last 4 Digits")}</span></span><input inputMode="numeric" required /></label><button type="submit" className="account-primary-button">{t("Reset Password")}</button></> : <><label>{t("National ID/Passport No. *")}<input value={identityNumber} onChange={event => setIdentityNumber(event.target.value)} autoComplete="off" required /></label><button type="submit" className="account-primary-button" disabled={!identityNumber.trim()}>{t("Send")}</button></>}
      <Link className="account-back-link" to="/login">{t("Back to Sign in")}</Link>
    </form>
  </section></main>;
}
function Faqs() {
  const { t } = useI18n();
  useHeroMotion();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(sportsData.categories[0]?.title || '');
  const searchTerm = query.trim().toLocaleLowerCase();
  const categories = sportsData.categories.map((category, categoryIndex) => ({
    ...category,
    categoryIndex,
    items: category.items.filter(item => !searchTerm || `${t(item.question)} ${t(item.answer)}`.toLocaleLowerCase().includes(searchTerm))
  })).filter(category => category.items.length > 0);
  const visibleCategories = searchTerm ? categories : categories.filter(category => category.title === selectedCategory);
  const topicId = title => `faq-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return <main className="faq-page">
    <section className="hero about-page-hero faq-page-hero" aria-labelledby="faq-title">
      <div className="halo" aria-hidden="true"><div className="rim"><div className="scene" /></div></div>
      <div className="intro"><h1 id="faq-title">{t("FAQs")}</h1></div>
    </section>
    <label className="faq-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t("Search questions and answers")} aria-label={t("Search questions and answers")} />{query && <button type="button" onClick={() => setQuery('')} aria-label={t("Clear search")}>×</button>}</label>
    {!searchTerm && <nav className="faq-topic-nav" aria-label={t("Browse questions by topic")}>{sportsData.categories.map((category, index) => <button className={category.title === selectedCategory ? 'is-active' : ''} type="button" aria-pressed={category.title === selectedCategory} onClick={() => setSelectedCategory(category.title)} key={category.title}><span className="faq-topic-nav-index">{String(index + 1).padStart(2, '0')}</span>{t(category.title)}</button>)}</nav>}
    {categories.length ? <div className="faq-topics">{visibleCategories.map(category => <section className="faq-topic" id={topicId(category.title)} key={category.title} aria-labelledby={`${topicId(category.title)}-title`}><div className="faq-topic-heading"><span className="about-card-index">{String(category.categoryIndex + 1).padStart(2, '0')}</span><h2 id={`${topicId(category.title)}-title`}>{t(category.title)}</h2></div><div className="faq-list">{category.items.map(item => <details className="faq-item" key={item.question}><summary>{t(item.question)}<span aria-hidden="true" /></summary><p>{t(item.answer)}</p></details>)}</div></section>)}</div> : <section className="faq-empty" role="status"><h2>{t("No answers found")}</h2><p>{t("Try another search term, or contact us and we’ll help you find the answer.")}</p><Link to="/contact">{t("Contact us")} <span aria-hidden="true">↗</span></Link></section>}
  </main>;
}
function Sports() {
  const {
    t, language
  } = useI18n();
  useHeroMotion();
  const track = useRef(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [filters, setFilters] = useState({
    team: '',
    stadium: '',
    group: '',
    stage: ''
  });
  const [draftFilters, setDraftFilters] = useState({ team: '', stadium: '', group: '', stage: '' });
  const [groundIndex, setGroundIndex] = useState(0);
  const sportsOutlets = sportsData.outlets.filter(outlet => outlet.dedicatedTo !== 'Entertainment');
  const cities = [...new Set(sportsOutlets.map(outlet => outlet.city))];
  const [city, setCity] = useState(cities[0]);
  const [outletIndex, setOutletIndex] = useState(0);
  const outlets = sportsOutlets.filter(outlet => outlet.city === city);
  const selectedOutlet = outlets[outletIndex] ?? outlets[0];
  const matches = sportsData.fixtures.filter(match => (!filters.team || [match.home, match.away].includes(filters.team)) && (!filters.stadium || match.stadium === filters.stadium) && (!filters.group || match.group === filters.group) && (!filters.stage || match.stage === filters.stage));
  const teams = [...new Set(sportsData.fixtures.flatMap(match => [match.home, match.away]))].sort();
  const groups = [...new Set(sportsData.fixtures.map(match => match.group))].sort();
  const matchFaqQuestions = ["Can I buy a ticket on the same day of the match?", "How can I get my tickets?", "Can someone else collect my tickets?", "When do stadium gates open?"];
  const matchFaqItems = matchFaqQuestions.map(question => sportsData.categories.flatMap(category => category.items).find(item => item.question === question)).filter(Boolean);
  useScrollReveal('.sports .reveal-on-scroll', matches.map(match => match.id).join('|'));
  function slide(direction) {
    const element = track.current;
    const firstCard = element?.querySelector('.fixture');
    if (!element || !firstCard) return;
    const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0;
    const step = firstCard.getBoundingClientRect().width + gap;
    element.scrollBy({ left: direction * step * (getComputedStyle(element).direction === 'rtl' ? -1 : 1), behavior: 'smooth' });
  }
  function updateFilter(key, value) {
    setDraftFilters(current => ({ ...current, [key]: value }));
    if (!window.matchMedia('(max-width: 650px)').matches) {
      setFilters(current => ({ ...current, [key]: value }));
    }
  }
  function toggleMatchFilters() {
    setDraftFilters(filters);
    setMobileFiltersOpen(open => !open);
  }
  function resetMatchFilters() {
    const emptyFilters = { team: '', stadium: '', group: '', stage: '' };
    setFilters(emptyFilters);
    setDraftFilters(emptyFilters);
  }
  return <main className="sports" id="top">
    <section className="hero hero-matches">
      <div className="halo" aria-hidden="true"><div className="rim"><div className="scene" /></div></div>
      <div className="intro">
        <h1>{t("Matches")}</h1>
      </div>
    </section>
    <div className="sport-wrap">
      <button type="button" className="mobile-filter-toggle" aria-expanded={mobileFiltersOpen} aria-controls="match-filter-form" onClick={toggleMatchFilters}>{t("Filter")}<span className="filter-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M4 5h16l-6.2 7.1v5.1l-3.6 1.8v-6.9L4 5Z" /></svg></span></button>
      <form id="match-filter-form" className={`finder mobile-filter-panel is-revealed${mobileFiltersOpen ? ' is-open' : ''}`} role="search" aria-label={t("Filter matches")} onSubmit={event => { event.preventDefault(); setFilters(draftFilters); setMobileFiltersOpen(false); }}>
        <label>{t("Team")}<ThemedSelect id="match-filter-team" value={draftFilters.team} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => updateFilter('team', value)} options={[{ value: '', label: t("All teams") }, ...teams.map(team => ({ value: team, label: t(team) }))]} /></label>
        <label>{t("Stadium")}<ThemedSelect id="match-filter-stadium" value={draftFilters.stadium} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => updateFilter('stadium', value)} options={[{ value: '', label: t("All stadiums") }, ...sportsData.stadiums.map(item => ({ value: item.name, label: t(item.name) }))]} /></label>
        <label>{t("Group")}<ThemedSelect id="match-filter-group" value={draftFilters.group} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => updateFilter('group', value)} options={[{ value: '', label: t("All groups") }, ...groups.map(group => ({ value: group, label: t(group) }))]} /></label>
        <label>{t("Stage")}<ThemedSelect id="match-filter-stage" value={draftFilters.stage} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => updateFilter('stage', value)} options={[{ value: '', label: t("All stages") }, { value: 'Regular season', label: t("Regular season") }]} /></label>
        <button type="reset" onClick={resetMatchFilters}>{t("Reset filters")}</button>
        <button type="submit" className="mobile-filter-apply">{t("Filter")}</button>
      </form>
      <section className="matches sport-panel reveal-on-scroll" aria-labelledby="match-heading"><div className="section-line"><div><h2 id="match-heading">{t("ORA League 2026/2027")}</h2></div><span id="match-count" role="status">{t(matches.length)} {t(matches.length === 1 ? 'match' : 'matches')}</span></div>
        <div className="fixtures" ref={track} tabIndex="0" role="region" aria-label={t("Match cards")}>{matches.map(match => <article className="fixture" key={match.id}><div className="card-top"><small>{t("Group")} · {t(match.group)}</small><span className={`match-availability${match.availability ? ' is-available' : ''}`}><i aria-hidden="true" />{t(match.availability ? 'Available' : 'Not released yet')}</span><time dateTime={match.datetime}>{formatMatchDateTime(match.datetime, language)}</time></div><h3><span className="club"><img src={asset(match.homeLogo)} width="52" height="52" alt="" /><b>{t(match.home)}</b></span><em>{t("vs")}</em><span className="club"><img src={asset(match.awayLogo)} width="52" height="52" alt="" /><b>{t(match.away)}</b></span></h3><a className="card-ground" href={match.mapUrl} target="_blank" rel="noreferrer">{t(match.stadiumLabel)}</a>{match.availability ? <Link className="match-book-link" to={`/booking/match/${match.id}`}>{t("Book tickets")}</Link> : <span className="match-book-link is-unavailable">{t("Not released yet")}</span>}</article>)}</div>
        <div className="deck-controls" dir={language === 'ar' ? 'rtl' : 'ltr'}><button className="slider-arrow is-previous" type="button" onClick={() => slide(-1)} aria-label={t("Previous matches")}><svg className="slider-arrow-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" /></svg></button><button className="slider-arrow is-next" type="button" onClick={() => slide(1)} aria-label={t("Next matches")}><svg className="slider-arrow-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" /></svg></button></div>
        {matches.length === 0 && <p role="status">{t("No matches for this combination. Try another team, stadium group or stage.")}</p>}
      </section>
      <section className="grounds sport-panel reveal-on-scroll"><div className="venue-sign"><h2>{t("Stadium locations")}</h2><p className="venue-destination"><span>{t(sportsData.stadiums[groundIndex].name)}</span> · <small>{t(sportsData.stadiums[groundIndex].city)}</small></p></div><div className="ground-picker"><label htmlFor="ground">{t("Choose a stadium")}</label><ThemedSelect id="ground" value={groundIndex} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => setGroundIndex(Number(value))} options={sportsData.stadiums.map((item, index) => ({ value: index, label: `${t(item.name)} · ${t(item.city)}` }))} /><a id="ground-map" href={sportsData.stadiums[groundIndex].mapUrl} target="_blank" rel="noreferrer">{t("Get directions ↗")}</a></div></section>
      <section className="store-panel sport-panel reveal-on-scroll" id="stores"><div className="store-heading"><h2>{t("Our stores")}</h2><p>{t("27 sports collection points across 9 cities.")}</p></div><div className="branch-picker"><label htmlFor="branch-city">{t("City")}</label><ThemedSelect id="branch-city" value={city} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => {
            setCity(value);
            setOutletIndex(0);
          }} options={cities.map(item => ({ value: item, label: language === 'ar' ? (sportsOutlets.find(outlet => outlet.city === item)?.cityAr || t(item)) : item }))} /><label htmlFor="branch">{t("Outlet")}</label><ThemedSelect id="branch" value={outletIndex} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => setOutletIndex(Number(value))} options={outlets.map((item, index) => ({ value: index, label: language === 'ar' ? (item.nameAr || t(item.name)) : item.name }))} /><p>{language === 'ar' ? (selectedOutlet?.addressAr || t(selectedOutlet?.address)) : selectedOutlet?.address}</p><a className="live-link" href={selectedOutlet?.mapUrl} target="_blank" rel="noreferrer">{t("Find this address on Maps")}</a></div></section>
      <section className="faq-panel sport-panel reveal-on-scroll"><h2>{t("Frequently Asked Questions")}</h2>{matchFaqItems.map(item => <details key={item.question}><summary>{t(item.question)}</summary><p>{t(item.answer)}</p></details>)}<Link className="faq-more" to="/faqs">{t("View all FAQs")}</Link></section>
    </div>
  </main>;
}
function LegacyCategory() {
  const {
    category
  } = useParams();
  return <Navigate to={`/events/${category}`} replace />;
}
export default function App() {
  const location = useLocation();
  const [theme, setTheme] = useState(() => {
    let savedTheme = 'dark';
    try { savedTheme = localStorage.getItem('tazkarti-theme') === 'light' ? 'light' : 'dark'; } catch { /* Storage can be disabled. */ }
    document.documentElement.dataset.theme = savedTheme;
    return savedTheme;
  });
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('tazkarti-theme', theme); } catch { /* Storage can be disabled. */ }
  }, [theme]);
  const toggleTheme = () => setTheme(current => current === 'light' ? 'dark' : 'light');
  useLayoutEffect(() => {
    const root = document.documentElement;
    const oldScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    if (location.hash) {
      const anchor = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (anchor) anchor.scrollIntoView({ behavior: 'auto', block: 'start' });
      else window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    root.style.scrollBehavior = oldScrollBehavior;
  }, [location.pathname, location.hash]);
  const pageClass = location.pathname.startsWith('/matches') || location.pathname === '/sports.html' ? 'page-sports' : location.pathname.startsWith('/about') ? 'page-about' : location.pathname.startsWith('/contact') ? 'page-contact' : ['/register', '/login', '/account'].some(path => location.pathname.startsWith(path)) ? 'page-account' : location.pathname.startsWith('/faqs') ? 'page-faqs' : location.pathname.startsWith('/booking') ? 'page-booking' : location.pathname.startsWith('/events') ? 'page-events' : location.pathname.startsWith('/ticket') ? 'page-ticket' : 'page-home';
  return <div className={pageClass}><Header theme={theme} onToggleTheme={toggleTheme} /><Routes><Route path="/" element={<Home />} /><Route path="/events" element={<Events />} /><Route path="/events.html" element={<Events />} /><Route path="/events/:categoryId" element={<EventCategory />} /><Route path="/events-:category.html" element={<LegacyCategory />} /><Route path="/ticket/:id" element={<Ticket />} /><Route path="/ticket-:id.html" element={<Ticket />} /><Route path="/booking/event/:id" element={<BookingPage type="event" />} /><Route path="/booking/match/:id" element={<BookingPage type="match" />} /><Route path="/matches" element={<Sports />} /><Route path="/sports.html" element={<Sports />} /><Route path="/about" element={<About />} /><Route path="/about.html" element={<About />} /><Route path="/contact" element={<Contact />} /><Route path="/contact.html" element={<Contact />} /><Route path="/register" element={<AccountPage mode="register" />} /><Route path="/login" element={<AccountPage mode="login" />} /><Route path="/account/update" element={<AccountPage mode="update" />} /><Route path="/account/forget-id" element={<AccountRecoveryPage mode="id" />} /><Route path="/account/forget-password" element={<AccountRecoveryPage mode="password" />} /><Route path="/faqs" element={<Faqs />} /><Route path="/faqs.html" element={<Faqs />} /><Route path="*" element={<Home />} /></Routes><Footer theme={theme} /></div>;
}


// import { useI18n } from "./i18n.jsx";
// import { translate } from './translate.js';
// import { useEffect, useLayoutEffect, useRef, useState } from 'react';
// import { Link, Navigate, Route, Routes, useLocation, useParams, useSearchParams } from 'react-router-dom';
// import catalog from './data/events.json';
// import sportsData from './data/sports.json';
// import VenueSection from './components/VenueSection.jsx';
// import ThemedSelect from './components/ThemedSelect.jsx';
// const asset = path => `/${path}`;
// const eventHeroImages = [
//   '/assets/featured/x.jpg',
//   '/assets/featured/taha.webp',
//   '/assets/featured/omar.webp'
// ];
// let gsapLoadPromise;
// let scrollTriggerLoadPromise;
// function ensureGsap() {
//   if (window.gsap) return Promise.resolve();
//   if (!gsapLoadPromise) {
//     gsapLoadPromise = new Promise((resolve, reject) => {
//       const script = document.createElement('script');
//       script.src = '/assets/vendor/gsap.min.js';
//       script.onload = resolve;
//       script.onerror = reject;
//       document.body.append(script);
//     });
//   }
//   return gsapLoadPromise;
// }
// function ensureScrollTrigger() {
//   if (window.ScrollTrigger) return Promise.resolve();
//   if (!scrollTriggerLoadPromise) {
//     scrollTriggerLoadPromise = new Promise((resolve, reject) => {
//       const script = document.createElement('script');
//       script.src = '/assets/vendor/ScrollTrigger.min.js';
//       script.onload = resolve;
//       script.onerror = reject;
//       document.body.append(script);
//     });
//   }
//   return scrollTriggerLoadPromise;
// }
// function formatMatchDateTime(dateTime, language) {
//   const date = new Date(dateTime);
//   const dateLabel = new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', {
//     day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Cairo'
//   }).format(date);
//   const timeLabel = new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-US', {
//     hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Cairo'
//   }).format(date);
//   return `${dateLabel} · ${language === 'ar' ? timeLabel : timeLabel.toUpperCase()}`;
// }
// function useHeroMotion() {
//   useLayoutEffect(() => {
//     const hero = document.querySelector('.hero');
//     const gsap = window.gsap;
//     if (!hero || !gsap) return;

//     const animation = gsap.context(() => {
//       gsap.from('.halo', {
//         yPercent: -20,
//         scale: 1.06,
//         duration: 1.35,
//         ease: 'power3.out'
//       });
//       gsap.from('.intro > *', {
//         y: 18,
//         opacity: 0,
//         stagger: 0.12,
//         duration: 0.7,
//         delay: 0.18
//       });
//     }, hero);

//     return () => animation.revert();
//   }, []);
// }
// function useAboutIntroMotion() {
//   useEffect(() => {
//     let cancelled = false;
//     let animationContext;
//     ensureGsap().then(ensureScrollTrigger).then(() => {
//       if (cancelled) return;
//       const introSection = document.querySelector('.about-official-intro');
//       if (!introSection) return;
//       gsap.registerPlugin(ScrollTrigger);
//       animationContext = gsap.context(() => {
//         const wide = () => window.innerWidth >= 1280;
//         gsap.fromTo(introSection, {
//           scale: .8,
//           rotationX: () => wide() ? 10 : 15,
//           y: () => Math.min(110, window.innerHeight * .12),
//           opacity: .34,
//           filter: 'saturate(0.12) brightness(0.65)',
//           transformPerspective: 1200,
//           transformOrigin: '50% 50%'
//         }, {
//           scale: 1,
//           rotationX: 0,
//           y: 0,
//           opacity: 1,
//           filter: 'saturate(1) brightness(1)',
//           ease: 'none',
//           scrollTrigger: {
//             trigger: introSection,
//             start: () => Math.max(0, window.scrollY + introSection.getBoundingClientRect().top - window.innerHeight),
//             end: () => wide() ? 'top 27%' : 'top 35%',
//             scrub: true,
//             invalidateOnRefresh: true
//           }
//         });
//       }, introSection);
//     }).catch(error => console.error('About section animation failed to load.', error));
//     return () => {
//       cancelled = true;
//       animationContext?.revert();
//     };
//   }, []);
// }
// function useScrollReveal(selector, refreshKey = '') {
//   useEffect(() => {
//     const targets = [...document.querySelectorAll(selector)]
//       .filter(target => !target.classList.contains('is-revealed'));
//     const reveal = target => {
//       target.classList.add('is-revealed');
//       if (target.classList.contains('sport-panel')) target.classList.add('arrived');
//     };
//     if (!('IntersectionObserver' in window)) {
//       targets.forEach(reveal);
//       return undefined;
//     }
//     const observer = new IntersectionObserver(entries => entries.forEach(entry => {
//       if (entry.isIntersecting) {
//         reveal(entry.target);
//         observer.unobserve(entry.target);
//       }
//     }), { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
//     targets.forEach(target => observer.observe(target));
//     return () => observer.disconnect();
//   }, [selector, refreshKey]);
// }
// function Header({ theme, onToggleTheme }) {
//   const {
//     t, language, setLanguage
//   } = useI18n();
//   const location = useLocation();
//   const [menuOpen, setMenuOpen] = useState(false);
//   const [languageOpen, setLanguageOpen] = useState(false);
//   const themeToggle = <button className="theme-toggle nav-theme-toggle" type="button" onClick={onToggleTheme} aria-label={t(theme === 'light' ? "Switch to dark mode" : "Switch to light mode")} aria-pressed={theme === 'light'} title={t(theme === 'light' ? "Switch to dark mode" : "Switch to light mode")}>
//     {theme === 'light' ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.4A8.3 8.3 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>}
//   </button>;
//   const languageMenuRef = useRef(null);
//   useEffect(() => setMenuOpen(false), [location.pathname]);
//   useEffect(() => {
//     if (!languageOpen) return;
//     const closeOnOutside = event => {
//       if (!languageMenuRef.current?.contains(event.target)) setLanguageOpen(false);
//     };
//     const closeOnEscape = event => {
//       if (event.key === 'Escape') setLanguageOpen(false);
//     };
//     document.addEventListener('pointerdown', closeOnOutside);
//     document.addEventListener('keydown', closeOnEscape);
//     return () => {
//       document.removeEventListener('pointerdown', closeOnOutside);
//       document.removeEventListener('keydown', closeOnEscape);
//     };
//   }, [languageOpen]);
//   return <header className="app-header">
//     <Link className="brand" to="/" aria-label={t("Tazkarti home")}><img src={asset('assets/branding/logo.svg')} alt={t("Tazkarti")} /></Link>
//     <div className="nav-tools">
//       <button className="theme-toggle theme-toggle-mobile" type="button" onClick={onToggleTheme} aria-label={t(theme === 'light' ? "Switch to dark mode" : "Switch to light mode")} aria-pressed={theme === 'light'} title={t(theme === 'light' ? "Switch to dark mode" : "Switch to light mode")}>
//         {theme === 'light' ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.4A8.3 8.3 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>}
//       </button>
//       <button className="nav-toggle" type="button" aria-label={menuOpen ? t("Close menu") : t("Open menu")} aria-expanded={menuOpen} aria-controls="main-navigation-links" onClick={() => setMenuOpen(open => !open)}>
//         <svg viewBox="0 0 24 24" aria-hidden="true"><path d={menuOpen ? "M5 5l14 14M19 5L5 19" : "M3 6h18M3 12h18M3 18h18"} /></svg>
//       </button>
//     </div>
//     <nav id="main-navigation-links" className={menuOpen ? 'menu-open' : ''} aria-label={t("Main navigation")}>
//       <div className="nav-pages">
//         <Link className="nav-page-link" to="/" aria-current={location.pathname === '/' ? 'page' : undefined}>{t("Home")}</Link>
//         <Link className="nav-page-link" to="/about" aria-current={location.pathname.startsWith('/about') ? 'page' : undefined}>{t("About")}</Link>
//         <Link className="nav-page-link" to="/contact" aria-current={location.pathname.startsWith('/contact') ? 'page' : undefined}>{t("Contact")}</Link>
//       </div>
//       <div className="nav-account">
//         <Link className="nav-register" to="/register"><svg className="nav-action-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M3 20v-1.5a6 6 0 0 1 6-6h1M18 14v7m-3.5-3.5h7" /></svg>{t("Register")}</Link>
//         <Link className="login" to="/login"><svg className="nav-action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5h5a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5M10 8l4 4-4 4m4-4H3" /></svg>{t("Log in")}</Link>
//         <Link className="nav-update" to="/account/update"><span aria-hidden="true">↻</span>{t("Update data")}</Link>
//       </div>
//       <div className={`language-menu${languageOpen ? ' is-open' : ''}`} ref={languageMenuRef}>
//         <button className="language-switch" type="button" onClick={() => setLanguageOpen(open => !open)} aria-expanded={languageOpen} aria-controls="language-options" aria-label={t("Select language")}>
//           <svg className="language-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9Z" /></svg>
//           <span>{language === 'ar' ? 'English' : 'عربي'}</span><svg className="language-chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4" /></svg>
//         </button>
//         {languageOpen && <div className="language-options" id="language-options" role="group" aria-label={t("Select language")}>
//           <button type="button" lang="ar" aria-pressed={language === 'ar'} onClick={() => { setLanguage('ar'); setLanguageOpen(false); }}>العربية</button>
//           <button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => { setLanguage('en'); setLanguageOpen(false); }}>English</button>
//         </div>}
//       </div>
//       {themeToggle}
//     </nav>
//   </header>;
// }
// function Footer({ theme }) {
//   const {
//     t
//   } = useI18n();
//   return <footer className="site-footer">
//     <div className="footer-content">
//       <div className="footer-brand">
//         <Link to="/" aria-label={t("Back to top")}><img src={asset('assets/branding/logo.svg')} alt={t("Tazkarti")} /></Link>
//         <p>{t("Book tickets to live matches, concerts and shows across Egypt.")}</p>
//       </div>
//       <div className="footer-link-group">
//         <h2>{t("Explore")}</h2>
//         <Link to="/events">{t("Events")}</Link>
//         <Link to="/matches">{t("Matches")}</Link>
//         <Link to="/faqs">{t("FAQs")}</Link>
//       </div>
//       <div className="footer-link-group">
//         <h2>{t("Tazkarti")}</h2>
//         <Link to="/">{t("Home")}</Link>
//         <Link to="/about">{t("About")}</Link>
//         <Link to="/contact">{t("Contact")}</Link>
//       </div>
//       <div className="footer-social">
//         <h2>{t("Follow us")}</h2>
//         <div className="footer-social-links">
//           <a href="https://www.facebook.com/tazkarti/" aria-label={t("Facebook")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 22v-9h3l.5-3.5H14V7.3c0-1 .4-1.8 1.8-1.8h2V2.3c-.5-.1-1.6-.3-2.8-.3-3 0-5 1.9-5 5.2v2.3H7V13h3v9z" /></svg></a>
//           <a href="https://www.instagram.com/tazkarti/" aria-label={t("Instagram")}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg></a>
//           <a href="https://x.com/tazkarti" aria-label={t("Tazkarti on X")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 1.2h3.7l-8.1 9.2L24 22.8h-7.4l-5.8-7.6-6.7 7.6H.4l8.6-9.8L0 1.2h7.6l5.3 7 6-7Zm-1.3 19.5h2.1L6.9 3.2H4.7l12.9 17.5Z" /></svg></a>
//         </div>
//       </div>
//     </div>
//     <div className="footer-bottom"><span>© 2026 Tazkarti. All rights reserved.</span></div>
//   </footer>;
// }
// function EventCard({
//   event
// }) {
//   const {
//     t
//   } = useI18n();
//   return <article className="listing"><Link to={`/ticket/${event.id}`}>
//     <img loading="lazy" src={asset(event.image)} alt={t(event.title)} />
//     <div className="listing-copy"><p className="when">{t(event.when)}</p><h3>{t(event.title)}</h3><p>{t(event.venue)}</p>
//       <div className="listing-foot"><span>{t(event.price)}</span><strong>{t("View tickets ↗")}</strong></div>
//     </div>
//   </Link></article>;
// }
// function Home() {
//   const {
//     t, language
//   } = useI18n();
//   useHeroMotion();
//   useEffect(() => {
//     let cancelled = false;
//     const scripts = [];
//     const loadScript = (src, module = false) => new Promise((resolve, reject) => {
//       const script = document.createElement('script');
//       script.src = src;
//       if (module) script.type = 'module';
//       script.onload = resolve;
//       script.onerror = reject;
//       document.body.append(script);
//       scripts.push(script);
//     });
//     ensureGsap().then(() => cancelled ? undefined : ensureScrollTrigger()).then(() => cancelled ? undefined : loadScript(`/scripts/home.js?mount=${Date.now()}`, true)).catch(error => console.error('Home animations failed to load.', error));
//     return () => {
//       cancelled = true;
//       scripts.forEach(script => script.remove());
//     };
//   }, []);
//   return <main>
//     <section id="home" className="hero"><div className="halo" aria-hidden="true"><div className="rim"><div className="scene" /></div></div><div className="intro"><h1>{t("Feel it live")}</h1><p>{t("Book tickets to live matches, concerts and shows across Egypt.")}</p><div className="choices">
//       <Link className="choice-card choice-events" to="/events"><span className="choice-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M13 19 16 40h16l3-21M13 19h22" /><path d="M16 19c0-2 3.6-3 8-3s8 1 8 3-3.6 3-8 3-8-1-8-3Z" /><path d="m18 18 2 3m4-5v5m4-5-2 5M19 15a3 3 0 1 1 5-2 3 3 0 1 1 5 2" /></svg></span><span className="choice-copy"><strong>{t("Entertainment")}</strong><span>{t("Event Tickets")}</span></span></Link>
//       <Link className="choice-card choice-sports" to="/matches"><span className="choice-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M6 22c0-4 8-7 18-7s18 3 18 7-8 7-18 7-18-3-18-7Z" /><path d="M6 22v8c0 4 8 7 18 7s18-3 18-7v-8M6 27c0 4 8 7 18 7s18-3 18-7M20 37v5h8v-5M17 42h14" /><path d="M21 15V8h6v7m-8-4h10" /></svg></span><span className="choice-copy"><strong>{t("Sports")}</strong><span>{t("Match Tickets")}</span></span></Link>
//     </div></div></section>
//     <section className="upcoming" aria-labelledby="eventsTitle"><h2 className="sr-only" id="eventsTitle">{t("Upcoming Events")}</h2><div className="carousel" role="region" aria-label={t("Featured events")} aria-roledescription="carousel"><div className="stage">
//       <Link className="poster current" data-index="0" to="/ticket/2250"><img src="/assets/featured/x.jpg" alt={t("Ahmed Saad and guests, 31 December, 30 June Stadium")} /></Link>
//       <Link className="poster next" data-index="1" to="/ticket/2178"><img src="/assets/featured/taha.webp" alt={t("Taha Desouky, 16 December, Cairo Opera House")} /></Link>
//       <Link className="poster prev" data-index="2" to="/ticket/2184"><img src="/assets/featured/omar.webp" alt={t("Omar Khairat, 8 December, Cairo Opera House")} /></Link>
//     </div><div className="controls" dir={language === 'ar' ? 'rtl' : 'ltr'}><div className="dots"><button aria-label={t("Show Ahmed Saad and guests")} /><button aria-label={t("Show Taha Desouky")} /><button aria-label={t("Show Omar Khairat")} /></div></div></div></section>
//     <section className="about-preview" aria-labelledby="about-title">
//       <div className="ticket-copy">
//         <h2 id="about-title">{t("About Tazkarti")}</h2>
//         <p>{t("Tazkarti created Egypt’s first fan ID. It provides event tickets and organizes events across Egypt.")}</p>
//         <p>{t("Fans can book sports and entertainment events through its marketplace, with authorized tickets and secure booking.")}</p>
//         <Link className="about-link" to="/about" aria-label={t("Discover Tazkarti")}>
//           {t("Discover Tazkarti")} <span className="about-link-arrow" aria-hidden="true">↗</span>
//         </Link>
//       </div>
//       <div className="about-stub">
//         <div className="about-qr-trigger">
//           <span className="about-qr-card"><img src="/assets/branding/about-qr.svg" width="120" height="120" alt="" /></span>
//         </div>
//       </div>
//     </section>
//     <VenueSection />
//     <section className="member"><h2>{t("Join us")}</h2><p>{t("Your next unforgettable night starts here.")}</p><div><Link className="primary" to="/register">{t("Create an account")}</Link><Link to="/login">{t("I already have an account")}</Link></div></section>
//   </main>;
// }
// function Events() {
//   const {
//     t, language
//   } = useI18n();
//   useHeroMotion();
//   const [heroImageIndex, setHeroImageIndex] = useState(0);
//   const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
//   const [query, setQuery] = useState('');
//   const [venue, setVenue] = useState('');
//   const [date, setDate] = useState('');
//   const [draftQuery, setDraftQuery] = useState('');
//   const [draftVenue, setDraftVenue] = useState('');
//   const [draftDate, setDraftDate] = useState('');
//   const toggleEventFilters = () => {
//     if (!mobileFiltersOpen) {
//       setDraftQuery(query);
//       setDraftVenue(venue);
//       setDraftDate(date);
//     } else {
//       setDraftQuery(query);
//       setDraftVenue(venue);
//       setDraftDate(date);
//     }
//     setMobileFiltersOpen(open => !open);
//   };
//   const applyEventFilters = () => {
//     setQuery(draftQuery);
//     setVenue(draftVenue);
//     setDate(draftDate);
//     setMobileFiltersOpen(false);
//   };
//   const resetEventFilters = () => {
//     setQuery(''); setVenue(''); setDate('');
//     setDraftQuery(''); setDraftVenue(''); setDraftDate('');
//   };
//   const eventOutlets = sportsData.outlets.filter(outlet => outlet.dedicatedTo === 'Entertainment');
//   const eventCities = [...new Set(eventOutlets.map(outlet => outlet.city))].sort();
//   const [eventOutletCity, setEventOutletCity] = useState('Cairo');
//   const [selectedEventOutletId, setSelectedEventOutletId] = useState(eventOutlets.find(outlet => outlet.city === 'Cairo')?.id ?? eventOutlets[0]?.id);
//   useEffect(() => {
//     const timer = window.setInterval(() => {
//       setHeroImageIndex(index => (index + 1) % eventHeroImages.length);
//     }, 3000);
//     return () => window.clearInterval(timer);
//   }, []);
//   const venues = [...new Set(catalog.events.map(event => event.venue))].sort();
//   const dates = [...new Set(catalog.events.flatMap(event => event.days))].sort();
//   const categories = catalog.categories.map(category => {
//     const events = catalog.events.filter(event => {
//       const searchText = `${category.name} ${event.title} ${event.venue} ${translate(category.name, 'ar')} ${translate(event.title, 'ar')} ${translate(event.venue, 'ar')}`.toLowerCase();
//       return event.categoryId === category.id
//         && (!venue || event.venue === venue)
//         && (!date || event.days.includes(date))
//         && searchText.includes(query.trim().toLowerCase());
//     });
//     return { ...category, filteredEvents: events };
//   }).filter(category => category.filteredEvents.length > 0);
//   const cityEventOutlets = eventOutlets.filter(outlet => outlet.city === eventOutletCity);
//   const selectedEventOutlet = cityEventOutlets.find(outlet => outlet.id === selectedEventOutletId) || cityEventOutlets[0];
//   useScrollReveal('.events-page .reveal-on-scroll', categories.map(category => `${category.id}:${category.filteredEvents.length}`).join('|'));
//   return <main className="events-page app-directory" id="top">
//       <section className="hero hero-events">
//         <div className="halo" aria-hidden="true"><div className="rim"><div className="scene"><div className="hero-event-covers">{eventHeroImages.map((image, index) => <div key={image} className={`hero-event-cover${index === heroImageIndex ? ' is-active' : ''}`} style={{ backgroundImage: `url(${image})` }} />)}</div></div></div></div>
//       </section>
//       <div className="events-wrap">
//         <section id="categories">
//           <button type="button" className="mobile-filter-toggle" aria-expanded={mobileFiltersOpen} aria-controls="event-filter-form" onClick={toggleEventFilters}>{t("Search")}<span aria-hidden="true">⌕</span></button>
//           <form id="event-filter-form" className={`event-filters directory-filters mobile-filter-panel is-revealed${mobileFiltersOpen ? ' is-open' : ''}`} onSubmit={event => { event.preventDefault(); applyEventFilters(); }}>
//             <label>{t("Venue")}<select value={draftVenue} onChange={event => { setDraftVenue(event.target.value); if (!window.matchMedia('(max-width: 650px)').matches) setVenue(event.target.value); }}><option value="">{t("All venues")}</option>{venues.map(item => <option key={item} value={item}>{t(item)}</option>)}</select></label>
//             <label>{t("Date")}<select value={draftDate} onChange={event => { setDraftDate(event.target.value); if (!window.matchMedia('(max-width: 650px)').matches) setDate(event.target.value); }}><option value="">{t("All dates")}</option>{dates.map(item => <option key={item} value={item}>{t(item)}</option>)}</select></label>
//             <label className="event-search-label">{t("Search")}<span className="event-search-field"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg><input type="search" value={draftQuery} onChange={event => { setDraftQuery(event.target.value); if (!window.matchMedia('(max-width: 650px)').matches) setQuery(event.target.value); }} placeholder={t("Find a show")} /></span></label>
//             <button type="button" onClick={resetEventFilters}>{t("Reset")}</button>
//             <button type="submit" className="mobile-filter-apply">{t("Search")}</button>
//           </form>
//           <p className="directory-result-count reveal-on-scroll" role="status">{t(categories.length)} {t(categories.length === 1 ? 'category' : 'categories')}</p>
//           <div className="collection-grid">
//             {categories.map((category, index) => <article className="collection reveal-on-scroll" key={category.id} style={{ '--reveal-delay': `${Math.min(index, 5) * 90}ms` }}>
//                 <Link to={`/events/${category.id}`}>
//                   <img src={asset(category.image)} alt="" />
//                   <div>
//                     <h2>{t(category.name)}</h2>
//                   <span>{t(`${category.filteredEvents.length} listings ↗`)}</span>
//                   </div>
//                 </Link>
//               </article>)}
//           </div>
//           {categories.length === 0 && <p className="directory-empty-state reveal-on-scroll">{t("No shows match this selection.")}</p>}
//         </section>
//         <section className="event-stores-section reveal-on-scroll" aria-labelledby="event-stores-title">
//           <div className="event-store-panel store-panel">
//             <div className="branch-picker">
//               <label htmlFor="event-outlet-city">{t("City")}</label><ThemedSelect id="event-outlet-city" value={eventOutletCity} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => { setEventOutletCity(value); setSelectedEventOutletId(null); }} options={eventCities.map(city => ({ value: city, label: language === 'ar' ? (eventOutlets.find(outlet => outlet.city === city)?.cityAr || city) : city }))} />
//               <label htmlFor="event-outlet-select">{t("Outlet")}</label><ThemedSelect id="event-outlet-select" value={selectedEventOutlet?.id ?? ''} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => setSelectedEventOutletId(Number(value))} options={cityEventOutlets.map(outlet => ({ value: outlet.id, label: language === 'ar' ? outlet.nameAr : outlet.name }))} />
//               <p>{language === 'ar' ? selectedEventOutlet?.addressAr : selectedEventOutlet?.address}</p>
//               {selectedEventOutlet && <a className="live-link" href={selectedEventOutlet.mapUrl} target="_blank" rel="noreferrer">{t("Find this address on Maps")}</a>}
//             </div>
//             <div className="store-heading"><h2 id="event-stores-title">{t("Entertainment outlets")}</h2><p>{t("7 entertainment outlets")}</p></div>
//           </div>
//         </section>
//       </div>
//     </main>;
// }
// function EventCategory() {
//   const {
//     t
//   } = useI18n();
//   const {
//     categoryId
//   } = useParams();
//   const category = catalog.categories.find(item => item.id === categoryId);
//   const categoryEvents = catalog.events.filter(event => event.categoryId === categoryId);
//   const [query, setQuery] = useState('');
//   const [venue, setVenue] = useState('');
//   const [date, setDate] = useState('');
//   const [draftQuery, setDraftQuery] = useState('');
//   const [draftVenue, setDraftVenue] = useState('');
//   const [draftDate, setDraftDate] = useState('');
//   const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
//   const toggleCategoryFilters = () => {
//     if (mobileFiltersOpen) {
//       setDraftQuery(query);
//       setDraftVenue(venue);
//       setDraftDate(date);
//       setMobileFiltersOpen(false);
//       return;
//     }
//     setDraftQuery(query);
//     setDraftVenue(venue);
//     setDraftDate(date);
//     setMobileFiltersOpen(true);
//   };
//   const applyCategoryFilters = () => {
//     setQuery(draftQuery);
//     setVenue(draftVenue);
//     setDate(draftDate);
//     setMobileFiltersOpen(false);
//   };
//   const resetCategoryFilters = () => {
//     setQuery('');
//     setVenue('');
//     setDate('');
//     setDraftQuery('');
//     setDraftVenue('');
//     setDraftDate('');
//   };
//   const isMobileFilterLayout = () => window.matchMedia('(max-width: 650px)').matches;
//   const venues = [...new Set(categoryEvents.map(event => event.venue))].sort();
//   const dates = [...new Set(categoryEvents.flatMap(event => event.days))].sort();
//   const filtered = categoryEvents.filter(event => (!venue || event.venue === venue) && (!date || event.days.includes(date)) && `${event.title} ${event.venue} ${translate(event.title, 'ar')} ${translate(event.venue, 'ar')}`.toLowerCase().includes(query.trim().toLowerCase()));
//   if (!category) return <main className="events-wrap collection-page"><h1>{t("Category not found")}</h1><Link to="/events">{t("Back to events")}</Link></main>;
//   return <main className="events-page events-wrap collection-page"><Link to="/events">{t("← All event categories")}</Link><div className="events-heading"><h1>{t(category.name)}</h1><span>{t(category.count)}</span></div>
//     <button type="button" className="mobile-filter-toggle" aria-expanded={mobileFiltersOpen} aria-controls="category-filter-form" onClick={toggleCategoryFilters}>{t("Search")}<span aria-hidden="true">⌕</span></button>
//     <form id="category-filter-form" className={`event-filters collection-filters mobile-filter-panel is-revealed${mobileFiltersOpen ? ' is-open' : ''}`} onSubmit={event => { event.preventDefault(); applyCategoryFilters(); }}><label>{t("Venue")}<select value={draftVenue} onChange={event => { setDraftVenue(event.target.value); if (!isMobileFilterLayout()) setVenue(event.target.value); }}><option value="">{t("All venues")}</option>{venues.map(item => <option key={item} value={item}>{t(item)}</option>)}</select></label><label>{t("Date")}<select value={draftDate} onChange={event => { setDraftDate(event.target.value); if (!isMobileFilterLayout()) setDate(event.target.value); }}><option value="">{t("All dates")}</option>{dates.map(item => <option key={item} value={item}>{t(item)}</option>)}</select></label><label>{t("Search")}<input type="search" value={draftQuery} onChange={event => { setDraftQuery(event.target.value); if (!isMobileFilterLayout()) setQuery(event.target.value); }} placeholder={t("Find a show")} /></label><button type="button" onClick={resetCategoryFilters}>{t("Reset")}</button><button type="submit" className="mobile-filter-apply">{t("Search")}</button></form>
//     <p id="event-count" role="status">{t(filtered.length)} {t(filtered.length === 1 ? 'listing' : 'listings')}</p><div className="event-grid">{filtered.map(event => <EventCard key={event.id} event={event} />)}</div>{filtered.length === 0 && <p>{t("No shows match this selection.")}</p>}
//   </main>;
// }
// function Ticket() {
//   const { t, language } = useI18n();
//   const { id } = useParams();
//   const ticket = catalog.tickets.find(item => item.id === id);
//   const [performance, setPerformance] = useState(0);
//   const [termsDialogOpen, setTermsDialogOpen] = useState(false);
//   const terms = ticket?.termsOfEntry?.[language === 'ar' ? 'ar' : 'en'] || ticket?.termsOfEntry?.en || [];
//   useEffect(() => setTermsDialogOpen(Boolean(terms.length)), [id]);
//   if (!ticket) return <main className="events-wrap ticket-detail"><h1>{t("Event not found")}</h1><Link to="/events">{t("Browse events")}</Link></main>;
//   const category = catalog.categories.find(item => item.id === ticket.categoryId);
//   return <main className="events-wrap ticket-detail">
//     <Link className="ticket-back all-events-back" to="/events">{t("← All events")}</Link>
//     <div className="ticket-layout">
//       <section className="ticket-feature">
//         <img src={asset(ticket.image)} alt={t(ticket.title)} />
//         <div className="ticket-intro">
//           <h1>{t(ticket.title)}</h1>
//           <p>{t(ticket.venue)}</p>
//           <a href={ticket.mapUrl} target="_blank" rel="noreferrer">{t("View venue on Maps ↗")}</a>
//           {terms.length > 0 && <details className="ticket-terms">
//             <summary>{t("Terms of entry")}</summary>
//             <ul>{terms.map((term, index) => <li key={`${index}-${term}`}>{term}</li>)}</ul>
//           </details>}
//         </div>
//       </section>
//       <section className="booking-stub">
//         <h2>{t("Event ticket")}</h2>
//         <div className="performance">
//           {ticket.performances.length > 1 && <label htmlFor="performance">{t("Choose a performance")}</label>}
//           {ticket.performances.length > 1
//             ? <select id="performance" value={performance} onChange={event => setPerformance(Number(event.target.value))}>{ticket.performances.map((item, index) => <option key={`${item.label}-${index}`} value={index}>{t(item.label)}</option>)}</select>
//             : <p>{t(ticket.performances[0]?.label)}</p>}
//           <small>{t("Egypt local time")}</small>
//         </div>
//         <div className="ticket-price">{t(ticket.price)}</div>
//         {ticket.ticketPriceImage && <details className="ticket-prices">
//           <summary>{t("Ticket Prices")}</summary>
//           <img src={asset(ticket.ticketPriceImage.replace(/^\//, ''))} alt={t("Official ticket price categories")} />
//         </details>}
//         <Link className="book-event" to={`/booking/event/${ticket.id}?performance=${performance}`}>{t("Choose tickets ↗")}</Link>
//         <small>{t("Select ticket quantity and review your booking here.")}</small>
//       </section>
//     </div>
//     {category && <Link className="ticket-back" to={`/events/${category.id}`}>{t("Browse")} {t(category.name)}</Link>}
//     {termsDialogOpen && terms.length > 0 && <div className="ticket-terms-backdrop"><section className="ticket-terms-dialog" role="dialog" aria-modal="true" aria-labelledby="ticket-terms-title"><h2 id="ticket-terms-title">{t("Terms of entry")}</h2><ul>{terms.map((term, index) => <li key={`${index}-${term}`}>{term}</li>)}</ul><button type="button" onClick={() => setTermsDialogOpen(false)}>{t("Accept")}</button></section></div>}
//   </main>;
// }
// const matchTicketTypes = [
//   { id: 'category-3', label: 'Category 3', price: 150 },
//   { id: 'category-2', label: 'Category 2', price: 250 },
//   { id: 'category-1', label: 'Category 1', price: 400 }
// ];
// function BookingPage({ type }) {
//   const { t, language } = useI18n();
//   const { id } = useParams();
//   const [searchParams] = useSearchParams();
//   const eventTicket = type === 'event' ? catalog.tickets.find(item => item.id === id) : null;
//   const match = type === 'match' ? sportsData.fixtures.find(item => String(item.id) === id) : null;
//   const item = eventTicket || match;
//   const [step, setStep] = useState(1);
//   const [performance, setPerformance] = useState(Number(searchParams.get('performance')) || 0);
//   const [ticketType, setTicketType] = useState(type === 'match' ? 'category-3' : 'standard');
//   const [quantity, setQuantity] = useState(1);
//   const [paymentMethod, setPaymentMethod] = useState('Card payment');
//   const [reference, setReference] = useState('');
//   if (!item) return <main className="booking-page"><h1>{t("Event not found")}</h1><Link to={type === 'match' ? '/matches' : '/events'}>{t("Browse events")}</Link></main>;
//   const basePrice = type === 'event' ? Number(eventTicket.price.match(/[\d,]+/)?.[0].replace(/,/g, '') || 0) : 0;
//   const availableTypes = type === 'match' ? matchTicketTypes : [{ id: 'standard', label: 'Standard ticket', price: basePrice }];
//   const selectedType = availableTypes.find(ticket => ticket.id === ticketType) || availableTypes[0];
//   const unitPrice = selectedType.price;
//   const total = unitPrice * quantity;
//   const title = type === 'event' ? t(eventTicket.title) : `${t(match.home)} ${t("vs")} ${t(match.away)}`;
//   const venue = type === 'event' ? t(eventTicket.venue) : t(match.stadium);
//   const safePerformance = eventTicket ? Math.min(Math.max(performance, 0), eventTicket.performances.length - 1) : 0;
//   const dateTime = type === 'event' ? eventTicket.performances[safePerformance]?.label : `${formatMatchDateTime(match.datetime, language)} · ${t(match.group)}`;
//   const money = amount => new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(amount);
//   const finishBooking = event => {
//     event.preventDefault();
//     setReference(`TZK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`);
//     setStep(4);
//   };
//   return <main className="booking-page">
//     <Link className="booking-back" to={type === 'match' ? '/matches' : `/ticket/${id}`}>{t("← Back")}</Link>
//     <div className="booking-heading"><p>{t(type === 'match' ? "Match tickets" : "Event tickets")}</p><h1>{t("Book your tickets")}</h1></div>
//     <ol className="booking-steps" aria-label={t("Booking steps")}>{["Tickets", "Your details", "Payment", "Confirmation"].map((label, index) => <li className={step === index + 1 ? 'is-current' : step > index + 1 ? 'is-complete' : ''} key={label}><span>{step > index + 1 ? '✓' : index + 1}</span><b>{t(label)}</b></li>)}</ol>
//     <div className="booking-grid">
//       <section className="booking-main">
//         {step === 1 && <div className="booking-step-panel"><h2>{t("Choose your tickets")}</h2><p className="booking-subtitle">{t("Select a ticket category and quantity.")}</p>
//           {eventTicket?.performances.length > 1 && <label className="booking-field">{t("Choose a performance")}<select value={performance} onChange={event => setPerformance(Number(event.target.value))}>{eventTicket.performances.map((item, index) => <option value={index} key={`${item.label}-${index}`}>{t(item.label)}</option>)}</select></label>}
//           <div className="ticket-type-list">{availableTypes.map(option => <label className={`ticket-type-option${ticketType === option.id ? ' selected' : ''}`} key={option.id}><input type="radio" name="ticket-type" value={option.id} checked={ticketType === option.id} onChange={() => setTicketType(option.id)} /><span><b>{t(option.label)}</b><small>{type === 'match' ? t("Match ticket") : t("Event ticket")}</small></span><strong>{money(option.price)}</strong></label>)}</div>
//           <div className="quantity-picker"><span>{t("Number of tickets")}</span><div><button type="button" aria-label={t("Decrease quantity")} onClick={() => setQuantity(value => Math.max(1, value - 1))}>−</button><output>{quantity}</output><button type="button" aria-label={t("Increase quantity")} onClick={() => setQuantity(value => Math.min(8, value + 1))}>+</button></div></div>
//           <button className="booking-primary" type="button" onClick={() => setStep(2)}>{t("Continue")}</button>
//         </div>}
//         {step === 2 && <div className="booking-step-panel"><h2>{t("Your details")}</h2><p className="booking-subtitle">{t("Add the booking contact details.")}</p><form className="booking-details-form" onSubmit={event => { event.preventDefault(); setStep(3); }}><label>{t("Full name")}<input autoComplete="name" required /></label><label>{t("Email address")}<input type="email" autoComplete="email" required /></label><div className="booking-form-actions"><button className="booking-secondary" type="button" onClick={() => setStep(1)}>{t("Back")}</button><button className="booking-primary" type="submit">{t("Continue to payment")}</button></div></form></div>}
//         {step === 3 && <div className="booking-step-panel"><h2>{t("Payment method")}</h2><p className="booking-subtitle">{t("Choose how you would like to pay.")}</p><div className="payment-method-list">{['Card payment', 'Mobile wallet', 'Pay at ticket collection'].map(method => <label className={paymentMethod === method ? 'selected' : ''} key={method}><input type="radio" name="payment-method" checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} /><span>{t(method)}</span></label>)}</div><div className="booking-form-actions"><button className="booking-secondary" type="button" onClick={() => setStep(2)}>{t("Back")}</button><button className="booking-primary" type="button" onClick={finishBooking}>{t("Confirm booking")}</button></div></div>}
//         {step === 4 && <div className="booking-step-panel booking-confirmation"><span className="booking-success-icon" aria-hidden="true">✓</span><p className="booking-kicker">{t("Booking complete")}</p><h2>{t("Your tickets are reserved")}</h2><p>{t("Your booking reference")}</p><strong className="booking-reference">{reference}</strong><div className="booking-ticket-mini"><b>{title}</b><span>{t(dateTime)}</span><span>{venue}</span><span>{quantity} × {money(unitPrice)}</span><span>{t(paymentMethod)}</span><strong>{t("Total")}: {money(total)}</strong></div><Link className="booking-primary booking-home-link" to={type === 'match' ? '/matches' : '/events'}>{t("Back to tickets")}</Link></div>}
//       </section>
//       <aside className="booking-summary"><p className="booking-kicker">{t("Booking summary")}</p><h2>{title}</h2><p>{venue}</p><div className="booking-summary-row"><span>{t(dateTime)}</span></div><div className="booking-summary-row"><span>{t(selectedType.label)} × {quantity}</span><strong>{money(total)}</strong></div><div className="booking-total"><span>{t("Total")}</span><strong>{money(total)}</strong></div></aside>
//     </div>
//   </main>;
// }
// function About() {
//   const { t } = useI18n();
//   const values = [
//     "Equal opportunities in booking tickets based on a first-come first-serve basis.",
//     "Original and legitimate tickets not subject to forgery.",
//     "Latest technologies in booking tickets.",
//     "Convenience in guaranteeing access to fans for any sports and entertainment events."
//   ];
//   const [introActive, setIntroActive] = useState(0);
//   const [pillarActive, setPillarActive] = useState(0);
//   const [valueActive, setValueActive] = useState(0);
//   useHeroMotion();
//   useAboutIntroMotion();
//   return <main className="about-page">
//     <section className="hero about-page-hero" aria-labelledby="about-title">
//       <div className="halo" aria-hidden="true"><div className="rim"><div className="scene" /></div></div>
//       <div className="intro"><h1 id="about-title">{t("About Tazkarti")}</h1></div>
//     </section>
//     <div className="about-page-content">
//         <section className="about-official-intro" aria-label={t("About Tazkarti")}>
//         <div className={`about-intro-copy${introActive ? ' is-secondary-active' : ''}`}>
//           <div className={`about-intro-block about-intro-primary${introActive === 0 ? ' is-active' : ''}`} onMouseEnter={() => setIntroActive(0)}><span>{t("Tazkarti is the creator of the first fan identification card in Egypt under the trademark")} <strong>{t("Tazkarti ID")}</strong>{t(". Tazkarti is also a ticketing provider for different kinds of events all around Egypt as well as an event organizer that plans and hosts its own events.")}</span></div>
//           <div className={`about-intro-block about-intro-secondary${introActive === 1 ? ' is-active' : ''}`} onMouseEnter={() => setIntroActive(1)}><span>{t("We offer a ticket marketplace for any and all types of events anywhere in Egypt. By using new and high-tech systems, we guarantee authorized and original tickets, accurate delivery time, as well as safety and convenience for our customers.")}</span></div>
//         </div>
//       </section>
//       <section className={`about-pillars${pillarActive ? ' is-mission-active' : ''}`} aria-label={t("Vision and mission")}>
//         <article className={`about-pillar${pillarActive === 0 ? ' is-active' : ''}`} onMouseEnter={() => setPillarActive(0)}><span className="about-card-index">01</span><h2>{t("Vision")}</h2><p>{t("Leadership in the field of sports and entertainment—being the top recognized company with both ticketing and organizing arms.")}</p></article>
//         <article className={`about-pillar${pillarActive === 1 ? ' is-active' : ''}`} onMouseEnter={() => setPillarActive(1)}><span className="about-card-index">02</span><h2>{t("Mission")}</h2><p>{t("Providing a safe and convenient marketplace for ticket buyers in different types of events using the latest booking technologies.")}</p></article>
//       </section>
//       <section className="about-values-section" aria-labelledby="about-values-title">
//         <div className="about-section-heading"><h2 id="about-values-title">{t("Our Values")}</h2></div>
//         <div className="about-values-grid">{values.map((value, index) => <article className={`about-value-card${valueActive === index ? ' is-current' : ''}`} key={value} onMouseEnter={() => setValueActive(index)}><span className="about-card-index">{String(index + 1).padStart(2, '0')}</span><p>{t(value)}</p></article>)}</div>
//       </section>
//       <p className="about-official-closing"><span>{t("Through Tazkarti’s portal, fans can register for a Fan ID and/or Tazkarti ID, then use them to book tickets and attend sports and entertainment events.")}</span></p>
//     </div>
//   </main>;
// }
// function Contact() {
//   const { t } = useI18n();
//   useHeroMotion();
//   return <main className="contact-page">
//     <section className="hero about-page-hero contact-page-hero" aria-labelledby="contact-title">
//       <div className="halo" aria-hidden="true"><div className="rim"><div className="scene" /></div></div>
//       <div className="intro"><h1 id="contact-title">{t("Contact Us")}</h1></div>
//     </section>
//     <div className="contact-page-content">
//       <section className="contact-official-layout" aria-label={t("Contact Us")}>
//         <div className="contact-official-copy">
//           <p>{t("For inquiries, suggestions, or complaints, contact us at")}</p>
//           <div className="contact-hotline" dir="ltr"><span className="contact-hotline-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6.6 3.5 9.2 3l2 4.3-1.8 1.5a15 15 0 0 0 5.8 5.8l1.5-1.8 4.3 2-.5 2.6a2 2 0 0 1-2.2 1.6A16 16 0 0 1 5 5.7a2 2 0 0 1 1.6-2.2Z" /></svg></span><strong>15355</strong></div>
//           <p className="contact-form-intro">{t("Or fill in this form and we will get back to you.")}</p>
//         </div>
//         <form className="contact-form-card contact-official-form" onSubmit={event => event.preventDefault()}>
//           <label>{t("Subject*")}<select name="subject" defaultValue="" required><option value="" disabled>{t("-- Select --")}</option><option>{t("Technical Support")}</option><option>{t("Suggestion")}</option><option>{t("Complaint")}</option></select></label>
//           <div className="contact-form-row">
//             <label>{t("Name*")}<input name="name" autoComplete="name" maxLength="50" required /></label>
//             <label>{t("Email*")}<input name="email" type="email" autoComplete="email" placeholder={t("example@example.com")} maxLength="50" required /></label>
//           </div>
//           <div className="contact-form-row">
//             <label>{t("Mobile Number")}<input name="mobileNumber" type="tel" autoComplete="tel" placeholder="+20" /></label>
//             <label>{t("FanID")}<input name="fanID" inputMode="numeric" maxLength="14" /></label>
//           </div>
//           <label>{t("Message*")}<textarea name="message" rows="5" maxLength="1000" required /></label>
//           <button type="submit">{t("Send")}</button>
//         </form>
//       </section>
//     </div>
//   </main>;
// }
// function AccountPage({ mode }) {
//   return <main className="account-page"><section className={`account-card account-card-${mode}`}>
//     {mode === 'register' ? <RegistrationForm /> : mode === 'login' ? <SignInForm /> : <UpdateInformationForm />}
//   </section></main>;
// }
// function AccountHeading({ title }) {
//   const { t } = useI18n();
//   return <div className="account-heading"><h1>{t(title)}</h1><p>{t("Fill in all the required fields marked by (*).")}</p></div>;
// }
// function RegistrationForm() {
//   const { t } = useI18n();
//   const [step, setStep] = useState(1);
//   const [termsOpen, setTermsOpen] = useState(false);
//   const [nationality, setNationality] = useState('');
//   const [country, setCountry] = useState('');
//   const [codeVisible, setCodeVisible] = useState(false);
//   const [verificationCode, setVerificationCode] = useState('');
//   const [verified, setVerified] = useState(false);
//   const [phoneNumber, setPhoneNumber] = useState('');
//   const [emailAddress, setEmailAddress] = useState('');
//   const [accountType, setAccountType] = useState('sports');
//   const [personalInfo, setPersonalInfo] = useState({ firstName: '', middleName: '', lastName: '', motherName: '', bloodType: 'Prefer Not To Say', gender: 'Prefer Not To Say' });
//   const [personalSubmitted, setPersonalSubmitted] = useState(false);
//   const [documentInfo, setDocumentInfo] = useState({ nationalId: '', idImage: null, personalPhoto: null });
//   const [documentErrors, setDocumentErrors] = useState({});
//   const [registrationSubmitted, setRegistrationSubmitted] = useState(false);
//   const [city, setCity] = useState('');
//   const formRef = useRef(null);
//   const cities = ['Alexandria', 'Aswan', 'Asyut', 'Beheira', 'Beni Suef', 'Cairo', 'Dakahlia', 'Damietta', 'Faiyum', 'Gharbia', 'Giza', 'Ismailia', 'Kafr El Sheikh', 'Luxor', 'Matrouh', 'Minya', 'Monufia', 'New Valley', 'North Sinai', 'Port Said', 'Qalyubia', 'Qena', 'Red Sea', 'Sharqia', 'Sohag', 'South Sinai', 'Suez'];
//   const countries = ['Afghanistan', 'Algeria', 'Australia', 'Bahrain', 'Canada', 'Egypt', 'France', 'Germany', 'India', 'Iraq', 'Italy', 'Jordan', 'Kuwait', 'Lebanon', 'Libya', 'Morocco', 'Oman', 'Palestine', 'Qatar', 'Saudi Arabia', 'Sudan', 'Syria', 'Tunisia', 'Turkey', 'United Arab Emirates', 'United Kingdom', 'United States', 'Yemen', 'Other'];
//   const isEgyptian = nationality === 'Egyptian';
//   const verificationLabel = isEgyptian ? 'Verify your mobile number' : 'Verify your email address';
//   const verificationHelp = isEgyptian
//     ? "Choose the country code, enter your mobile number, and then use the 'Send' button to receive the verification code."
//     : "Enter your email address, and then use the 'Send' button to receive the verification code.";
//   const canVerify = verificationCode.trim().length === 6;
//   const canSendCode = isEgyptian ? phoneNumber.trim().length >= 7 : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress.trim());
//   const sendCode = () => { setCodeVisible(true); setVerified(false); setVerificationCode(''); };
//   const verifyCode = () => { if (canVerify) setVerified(true); };
//   const personalDetailsReady = Boolean(
//     personalInfo.firstName.trim() &&
//     personalInfo.middleName.trim() &&
//     personalInfo.lastName.trim() &&
//     (accountType === 'entertainment' || personalInfo.motherName.trim())
//   );
//   const continueRegistration = event => {
//     event.preventDefault();
//     if (!formRef.current?.reportValidity() || !verified) return;
//     setStep(3);
//   };
//   const attachDocument = (field, file) => {
//     if (!file) return;
//     if (!['image/jpeg', 'image/png'].includes(file.type)) {
//       setDocumentInfo(info => ({ ...info, [field]: null }));
//       setDocumentErrors(errors => ({ ...errors, [field]: 'Only JPG and PNG files are supported.' }));
//       return;
//     }
//     if (file.size > 5 * 1024 * 1024) {
//       setDocumentInfo(info => ({ ...info, [field]: null }));
//       setDocumentErrors(errors => ({ ...errors, [field]: 'The maximum file size is 5 MB.' }));
//       return;
//     }
//     setDocumentInfo(info => ({ ...info, [field]: file }));
//     setDocumentErrors(errors => ({ ...errors, [field]: '' }));
//   };
//   const documentsReady = /^\d{14}$/.test(documentInfo.nationalId) && documentInfo.idImage && documentInfo.personalPhoto;
//   return <>
//     {!registrationSubmitted && <AccountHeading title="Sign up for Tazkarti Account" />}
//     {!registrationSubmitted && <ol className="account-steps" aria-label={t("Registration steps")}>{[1, 2, 3, 4].map(number => <li className={number === step ? 'is-current' : number < step ? 'is-complete' : ''} key={number}><span>{number < step ? '✓' : number}</span></li>)}</ol>}
//     {step === 1 && <section className="registration-step"><h2>{t("Select Your Nationality")}</h2><p>{t("Specify if you are Egyptian or from another country.")}</p><div className="nationality-options">
//       {['Egyptian', 'Other Nationalities'].map(item => <button type="button" className="nationality-option" key={item} onClick={() => { setNationality(item); setCountry(item === 'Egyptian' ? 'Egypt' : ''); setCodeVisible(false); setVerified(false); setVerificationCode(''); setCity(''); setStep(2); }}><span className={`nationality-icon ${item === 'Egyptian' ? 'nationality-icon-egypt' : 'nationality-icon-globe'}`} aria-hidden="true">{item === 'Egyptian' ? <svg viewBox="0 0 72 72" role="img" aria-label=""><defs><clipPath id="egypt-flag-circle"><circle cx="36" cy="36" r="34" /></clipPath></defs><g clipPath="url(#egypt-flag-circle)"><path fill="#ce1126" d="M0 0h72v24H0z"/><path fill="#fff" d="M0 24h72v24H0z"/><path fill="#000" d="M0 48h72v24H0z"/><path fill="#c09300" d="M33 28h6v16h-6zM29 31h14v4H29zM30 39h12v3H30z"/><path fill="#c09300" d="m32 27 4 3 4-3-1 5h-6z"/></g><circle cx="36" cy="36" r="34" fill="none" stroke="#ffffff40" strokeWidth="2"/></svg> : '🌍'}</span><strong>{t(item)}</strong></button>)}
//     </div></section>}
//     {step === 2 && <form ref={formRef} className="account-form" onSubmit={continueRegistration}>
//       <section className="registration-step"><h2>{t("Contact Information")}</h2><p>{t("Make sure you provide your personal mobile number and email address.")}</p>
//         <div className="account-form-grid">
//           <label>{t("Country of Nationality*")}<select value={country} onChange={event => setCountry(event.target.value)} required disabled={isEgyptian}><option value="">{t("-- Select --")}</option>{countries.map(value => <option key={value} value={value}>{t(value)}</option>)}</select></label>
//           {isEgyptian && <>
//             <label>{t("City*")}<select required value={city} onChange={event => { setCity(event.target.value); setVerified(false); }}><option value="" disabled>{t("-- Select --")}</option>{cities.map(item => <option key={item} value={item}>{t(item)}</option>)}</select></label>
//             <label>{t("Region*")}<select required defaultValue="" disabled={!city}><option value="" disabled>{t("-- Select --")}</option>{(city === 'Cairo' ? ['Cairo', 'Nasr City', 'Heliopolis', 'Maadi', 'Other'] : city === 'Alexandria' ? ['Alexandria', 'Montaza', 'Sidi Gaber', 'Smouha', 'Other'] : [city, 'Other']).map(region => <option key={region} value={region}>{t(region)}</option>)}</select></label>
//           </>}
//           <label>{t("Language of communication")}<select defaultValue="Arabic"><option>{t("Arabic")}</option><option>{t("English")}</option><option>{t("French")}</option></select></label>
//           <label>{t("Date of birth*")}<input type="date" required /></label>
//           {isEgyptian && <label>{t("Email")}<input type="email" autoComplete="email" value={emailAddress} onChange={event => setEmailAddress(event.target.value)} /></label>}
//         </div>
//         <label className="account-checkbox"><input type="checkbox" required /> <span>{t("I have read and agree to the")} <button type="button" className="account-inline-link" onClick={() => setTermsOpen(true)}>{t("Terms & Conditions*")}</button></span></label>
//       </section>
//       <section className="registration-step verify-step"><h2>{t(verificationLabel)}</h2><p>{t(verificationHelp)}</p>
//         {isEgyptian
//           ? <div className="account-phone-row"><label>{t("Mobile number*")}<div className="account-phone-input"><select aria-label={t("Country code")} defaultValue="+20"><option value="+20">🇪🇬</option><option value="+971">🇦🇪</option><option value="+966">🇸🇦</option><option value="+1">🇺🇸</option><option value="+44">🇬🇧</option></select><input type="tel" autoComplete="tel-national" minLength={7} maxLength={15} value={phoneNumber} placeholder="+20" required onChange={event => { setPhoneNumber(event.target.value); setVerified(false); setCodeVisible(false); }} /></div></label><button type="button" className="account-secondary-button account-send-button" onClick={sendCode} disabled={!canSendCode}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h10v17H7zM10 6h4M10 18h4" /></svg>{t("Send")}</button></div>
//           : <div className="account-phone-row"><label>{t("Email*")}<input type="email" autoComplete="email" required value={emailAddress} onChange={event => { setEmailAddress(event.target.value); setVerified(false); setCodeVisible(false); }} placeholder="example@example.com" /></label><button type="button" className="account-secondary-button account-send-button" onClick={sendCode} disabled={!canSendCode}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h10v17H7zM10 6h4M10 18h4" /></svg>{t("Send")}</button></div>}
//         <div className="account-phone-row"><label>{t("Verification code*")}<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={verificationCode} placeholder="124356" disabled={!codeVisible} onChange={event => { setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 6)); setVerified(false); }} /></label><button type="button" className="account-secondary-button" onClick={verifyCode} disabled={!codeVisible || !canVerify}>{t("Verify")}</button></div>
//         {verified && <p className="verification-confirmation" role="status">{t("Verified")}</p>}
//       </section>
//       <section className="registration-step account-type-step"><h2>{t("Tazkarti Account Type*")}</h2><div className="account-type-options"><label><input type="radio" name="account-type-step-two" checked={accountType === 'entertainment'} onChange={() => setAccountType('entertainment')} />{t("Entertainment Account Only (instant activation)")}</label><label><input type="radio" name="account-type-step-two" checked={accountType === 'sports'} onChange={() => setAccountType('sports')} />{t("Sports and Entertainment Account")}</label></div></section>
//       <div className="account-form-actions"><button type="button" className="account-secondary-button" onClick={() => setStep(1)}>{t("Back")}</button><button type="submit" className="account-primary-button" disabled={!verified}>{t("Proceed")}</button></div>
//     </form>}
//     {step === 3 && <form className="personal-information-form" onSubmit={event => { event.preventDefault(); setPersonalSubmitted(true); if (personalDetailsReady) { setStep(4); if (accountType === 'entertainment') setRegistrationSubmitted(true); } }}>
//       <section className="registration-step personal-information-step"><h2>{t("Personal Information")}</h2><p>{t("Make sure you provide your correct personal information as stated in your National ID.")}</p>
//         <label className="personal-field-label">{t(accountType === 'sports' ? 'Name in Arabic*' : 'Name*')}
//           <div className="personal-name-fields">
//             <input dir={accountType === 'sports' ? 'rtl' : undefined} value={personalInfo.firstName} onChange={event => setPersonalInfo(value => ({ ...value, firstName: event.target.value }))} onBlur={() => setPersonalSubmitted(true)} placeholder={t(accountType === 'sports' ? 'First name in Arabic' : 'First Name')} required />
//             <input dir={accountType === 'sports' ? 'rtl' : undefined} value={personalInfo.middleName} onChange={event => setPersonalInfo(value => ({ ...value, middleName: event.target.value }))} onBlur={() => setPersonalSubmitted(true)} placeholder={t(accountType === 'sports' ? 'Middle name in Arabic' : 'Middle Name')} required />
//             <input dir={accountType === 'sports' ? 'rtl' : undefined} value={personalInfo.lastName} onChange={event => setPersonalInfo(value => ({ ...value, lastName: event.target.value }))} onBlur={() => setPersonalSubmitted(true)} placeholder={t(accountType === 'sports' ? 'Last name in Arabic' : 'Last Name')} required />
//           </div>
//           {personalSubmitted && !personalInfo.firstName.trim() && <span className="personal-field-error" role="alert">{t("This field is required.")}</span>}
//           {personalSubmitted && personalInfo.firstName.trim() && !personalInfo.middleName.trim() && <span className="personal-field-error" role="alert">{t("This field is required.")}</span>}
//           {personalSubmitted && personalInfo.middleName.trim() && !personalInfo.lastName.trim() && <span className="personal-field-error" role="alert">{t("This field is required.")}</span>}
//         </label>
//         {accountType === 'sports' && <label className="personal-field-label personal-mother-name">{t("Mother Name in Arabic*")}
//           <p>{t("To ensure that your data is not being used by someone else, enter your mother's name as stated in your birth certificate.")}</p>
//           <input dir="rtl" value={personalInfo.motherName} onChange={event => setPersonalInfo(value => ({ ...value, motherName: event.target.value }))} onBlur={() => setPersonalSubmitted(true)} placeholder={t("Enter your mother's name in Arabic")} required />
//           {personalSubmitted && !personalInfo.motherName.trim() && <span className="personal-field-error" role="alert">{t("This field is required.")}</span>}
//         </label>}
//         <div className="personal-select-fields">
//           <label className="personal-field-label">{t("Blood type")}<select value={personalInfo.bloodType} onChange={event => setPersonalInfo(value => ({ ...value, bloodType: event.target.value }))}>{['Prefer Not To Say', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(type => <option key={type}>{t(type)}</option>)}</select></label>
//           <label className="personal-field-label">{t("Gender")}<select value={personalInfo.gender} onChange={event => setPersonalInfo(value => ({ ...value, gender: event.target.value }))}>{['Prefer Not To Say', 'Male', 'Female'].map(gender => <option key={gender}>{t(gender)}</option>)}</select></label>
//         </div>
//       </section>
//       <div className="account-form-actions personal-form-actions"><button type="button" className="account-secondary-button" onClick={() => setStep(2)}>{t("Back")}</button><button type="submit" className="account-primary-button" disabled={!personalDetailsReady}>{t("Proceed")}</button></div>
//     </form>}
//     {step === 4 && accountType === 'sports' && !registrationSubmitted && <form className="personal-information-form documents-form" onSubmit={event => { event.preventDefault(); if (documentsReady) setRegistrationSubmitted(true); }}>
//       <section className="registration-step personal-information-step documents-step"><h2>{t("Documents")}</h2><p>{t("Make sure you provide the required information as stated in your National ID.")}</p>
//         <label className="personal-field-label document-id-label"><span className="document-id-label-row">{t("National ID number*")}<span className="document-digit-note">{t("14 digits")}</span></span><input inputMode="numeric" maxLength={14} value={documentInfo.nationalId} onChange={event => setDocumentInfo(info => ({ ...info, nationalId: event.target.value.replace(/\D/g, '').slice(0, 14) }))} placeholder="12345678901234" required /></label>
//         <div className="document-upload-grid">
//           <section className="document-upload-card"><div className="document-upload-heading"><span className="document-upload-icon" aria-hidden="true">▤</span><div><h3>{t("Image of National ID*")}</h3><p>{t("Attach a clear image of your national ID.")}</p></div></div>
//             <label className="document-file-control"><span className="document-file-name">{documentInfo.idImage?.name || t("Choose image")}</span><span className="document-file-action">{t("Attach image")}</span><input type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" onChange={event => attachDocument('idImage', event.target.files?.[0])} /></label>
//             <small>{t("Supported file types: JPG and PNG. Maximum file size: 5 MB.")}</small>{documentErrors.idImage && <span className="personal-field-error">{t(documentErrors.idImage)}</span>}
//             <div className="document-card-hint"><span aria-hidden="true">✓</span>{t("Make sure the full ID is visible and readable.")}</div>
//           </section>
//           <section className="document-upload-card"><div className="document-upload-heading"><span className="document-upload-icon" aria-hidden="true">▧</span><div><h3>{t("Image of Personal Photo*")}</h3><p>{t("Attach a recent, clear personal photo.")}</p></div></div>
//             <label className="document-file-control"><span className="document-file-name">{documentInfo.personalPhoto?.name || t("Choose image")}</span><span className="document-file-action">{t("Attach image")}</span><input type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" onChange={event => attachDocument('personalPhoto', event.target.files?.[0])} /></label>
//             <small>{t("Supported file types: JPG and PNG. Maximum file size: 5 MB.")}</small>{documentErrors.personalPhoto && <span className="personal-field-error">{t(documentErrors.personalPhoto)}</span>}
//             <div className="document-photo-guidance"><h4>{t("Photo requirements")}</h4><ul>{["Right-side-up and not rotated.", "No more than 12 months old.", "Face should take up 70–80% of the photo.", "No sunglasses, hats, or caps.", "Show only yourself with a neutral expression.", "The image must be clear and high quality."].map(rule => <li key={rule}>{t(rule)}</li>)}</ul></div>
//           </section>
//         </div>
//       </section>
//       <div className="account-form-actions document-form-actions"><button type="button" className="account-secondary-button" onClick={() => setStep(3)}>{t("Back")}</button><button type="submit" className="account-primary-button" disabled={!documentsReady}>{t("Proceed")}</button></div>
//     </form>}
//     {step === 4 && registrationSubmitted && <section className="registration-success"><h2>{t("Your request has been successfully submitted.")}</h2><span className="registration-success-icon" aria-hidden="true">✓</span><p>{t("You will receive your login information on your registered mobile number and email.")}</p><button type="button" className="account-primary-button" onClick={() => { setRegistrationSubmitted(false); setStep(1); }}>{t("Back")}</button></section>}
//     {termsOpen && <AccountTermsDialog onClose={() => setTermsOpen(false)} />}
//   </>;
// }
// function AccountTermsDialog({ onClose }) {
//   const { language, t } = useI18n();
//   const isArabic = language === 'ar';
//   useEffect(() => {
//     const handleKeyDown = event => { if (event.key === 'Escape') onClose(); };
//     document.addEventListener('keydown', handleKeyDown);
//     return () => document.removeEventListener('keydown', handleKeyDown);
//   }, [onClose]);
//   const sections = isArabic ? [
//     { title: 'مقدمة', paragraphs: [
//       'تعنى (سياسة الخصوصية) لدينا طريقة جمعنا وحفظنا واستخدامنا وطريقة حماية معلوماتك الشخصية ومن المهم أن تقوم بالاطلاع على سياسة الخصوصية هذه. ونقصد بالمعلومات الشخصية المعلومات التي ترتبط بشخص معين والتي تستخدم في التعريف به.',
//       'قد نقوم بتعديل (سياسة الخصوصية) في أي وقت وذلك من خلال الإعلان عن هذا التعديل بنشر النسخة المعدلة على الموقع. وتكون النسخة المعدلة من (سياسة الخصوصية) سارية المفعول اعتبارًا من تاريخ نشرها. في أعقاب النشر يعتبر استمرارك في استخدام الموقع موافقة منك بالشروط والبنود الواردة في النسخة المعدلة لطريقة معالجتنا وتعاملنا مع معلوماتك الشخصية التي كنت قد زودتنا بها.',
//       'إن قيامك بتسجيل بياناتك من خلال موقع تذكرتي أو القيام بأي من الخدمات التي يؤديها ويتيحها الموقع يؤكد على العلم اليقيني والموافقة النهائية منك على كافة الشروط والبنود التي تحكم علاقتك بالموقع وبالشركة.'
//     ] },
//     { title: 'أولاً: سياسة الخصوصية', subtitle: 'تغطي (سياسة الخصوصية) المواضيع التالية', bullets: ['جمعنا لمعلوماتك الشخصية', 'استخدامنا لمعلوماتك الشخصية'], subsections: [
//       { title: 'جمعنا لمعلوماتك الشخصية', paragraphs: [
//         'كجزء من التسجيل على الموقع أو استخدامه سوف يطلب منك تزويدنا بمعلومات شخصية محددة مثل اسمك وعنوان الإقامة وبريدك الإلكتروني و/أو رقم هاتفك ومعلومات أخرى مشابهة. إضافة إلى ذلك وبهدف توثيقنا لشخصيتك، نحتاج منك أن تقدم لنا رقم وصورة من إثبات شخصية ساري المفعول.',
//         'سوف يتم جمع معلومات عن أنشطتك على الموقع سواء كانت عملية شراء تذاكر أو إضافة مرافقين ...إلخ.',
//         'الرجاء ملاحظة أننا قد نستخدم عنوان برتوكول الإنترنت لتحليل أنشطتك لتحسين إدارة الموقع.',
//         'قد نجمع معلومات إضافية حول جهاز الكمبيوتر الخاص بك (على سبيل المثال نوع المتصفح) ومعلومات التصفح (على سبيل المثال الصفحات التي تزورها على الموقع) بالإضافة إلى عدد المرات والأوقات التي تستخدم خلالها الموقع.',
//         'قد نجمع معلومات إضافية عنك بطرق أخرى مثل الشكاوى المقدمة منك أو الاقتراحات.'
//       ] },
//       { title: 'استخدامنا لمعلوماتك الشخصية', paragraphs: [
//         'برغم حرصنا على خصوصيتك، إلا أننا قد نحتاج إلى الإفصاح عن معلوماتك الشخصية لأجهزة الأمن المختصة وجهات تنفيذ القانون والهيئات الحكومية أو الغير بأوامر من المحكمة أو غيرها من الدوائر القانونية.',
//         'لا نبيع أو نؤجر أيًا من معلوماتك الشخصية لأي من الغير ضمن نطاق عملنا المعتاد وسوف نشارك فقط معلوماتك الشخصية فقط وفق ما جاء في سياسة الخصوصية.',
//         'بمجرد تسجيلك في أو استخدامك للموقع تكون قد علمت ووافقت على كل ما سبق وأنك منحتنا تفويضًا واضحًا لتسلمك رسائل إلكترونية ترويجية حول خدماتنا إضافةً إلى رسائل إلكترونية بخصوص التغيرات والملامح الجديدة على الموقع.'
//       ] }
//     ] },
//     { title: 'ثانيًا: القواعد التنظيمية', paragraphs: ['يحق للشركة إلغاء الخدمة ومنع الدخول للحدث أو طلب مغادرة مكان الحدث في الحالات الآتية:'], bullets: [
//       'حالات تتعلق بالأمن والسلامة أو التراخيص؛',
//       'في حال تصرفك بطريقة أثرت أو قد تؤثر على استمتاع غيرك من الحضور بالحدث؛',
//       'في حال قيامك باستخدام لغة أو تصرفات قد تدل على العنف، التهديد، أذية الغير أو تهديد الأمن العام للحدث؛',
//       'إذا رأى منظمو الحدث أنك تحت تأثير الكحول أو العقاقير المخدرة؛',
//       'في حال عدم تمكنك من توفير إثبات شخصي أو عمري عندما يطلب منك ذلك؛',
//       'في حال رفضك للتفتيش الأمني؛',
//       'في حال خرقك للشروط والأحكام؛',
//       'في حال كون تذكرتك غير صحيحة؛'
//     ], paragraphsAfter: [
//       'لن يتم إعادة أي مبالغ مالية في حالة منعك من الدخول أو إخراجك من مكان الحدث؛',
//       'يحق للشركة إجراء التفتيش الأمني ومصادرة أي غرض قد يراه أي من العاملين بها أنه قد يشكل خطر أو أذية للحاضرين أو أي غرض يمنع إدخاله لأرض الحدث حسب الشرو، منها على سبيل المثال لا الحصر: المواد المحظورة قانونياً؛ أقلام الليزر؛ الحيوانات و/أو القوارض؛ الأطعمة والمشروبات من خارج أرض الحدث؛ و/أو أي غرض قد يستخدم كسلاح (بما في ذلك الأدوات الحادة والسكاكين)؛',
//       'لا تكون الشركة أو الجهة صاحبة الحدث أو صاحبة الحق في تنظيمه و/أو إدارته مسؤولة عن أي حالة ضياع، سرقة، أو تلف؛',
//       'ضرورة الالتزام بجميع التعليمات الموجهة من قبل منظمي الحدث ومن يتبع الشركة في حال وجود أي ملاحظة قبل أو أثناء الحدث، والتواصل مع أحد المنظمين أو مع موقع تذكرتي.',
//       'إصدار التذكرة المطلوبة يعنى موافقتك الكاملة على الظهور بشكل جزئي أو كامل بدون أي عائد مادي في أي محتوى مرئي أو بصري للاستخدام بأي شكل من الأشكال الإعلامية في أي وقت وفي أي مكان حول العالم بما في ذلك التصوير الذي من الممكن أن تقوم به جهات الأمن لضمان سلامة الحاضرين ومنع الجريمة.'
//     ] },
//     { title: 'ثالثًا: حدود المسؤولية', paragraphs: [
//       'لا تكون الشركة مسئولة عن أي أخطاء أو أعمال من جانب الغير ومنها على سبيل المثال لا الحصر الجهة صاحبة الحدث أو صاحبة الحق في تنظيمه و/أو إدارته أو الجهات الأمنية أو أي جهة حكومية يترتب عليها عدم قدرة العميل على التمتع بالخدمة وكذلك أي حوادث طبيعية أو أعمال شغب أو أحداث إرهابية يترتب عليها عدم تمكن العميل من الدخول إلى أرض الحدث أو التمتع بالخدمة. وفى جميع الأحوال تتحمل الجهة صاحبة الحدث أو صاحبة الحق في تنظيمه و/أو إدارته مسئولية تعويض العميل إما برد قيمة التذكرة أو بإعطائه تذكرة لحدث آخر قادم بنفس القيمة. وفى جميع الأحوال لا يحق للعميل الرجوع على الشركة لأي سبب كان أو بأي مطالبة أو تعويض كان، ما لم تكن الشركة قد تسببت بخطئها أو بإهمالها في حدوث هذه المخالفة وتحقق مسئوليتها. كما لا تتحمل الشركة مسئولية إلغاء الحدث أو تأجيله لأسباب خارجة عن إرادتها. كما لا تكون الشركة مسئولة عن أي تلف للتذكرة أو ضياعها، ولن تقوم بتعويض العميل عن ذلك ما لم يكن ذلك راجع إلى إهمال أحد مسئوليها.'
//     ] },
//     { title: 'رابعًا: الفصل في النزاعات والقانون الواجب التطبيق', paragraphs: [
//       'تخضع هذه الشروط والاحكام إلى كافة ما نصت عليه قوانين جمهورية مصر العربية، وتكون هذه القوانين هي المرجع في تفسير أي بند ورد بها، ويكون الفصل في أي خلاف أو نزاع يقوم بشأنها من اختصاص المحاكم المصرية وفقاً لقواعد الاختصاص المعمول بها.'
//     ] }
//   ] : [
//     { title: 'Introduction', paragraphs: [
//       'This Privacy Policy explains how we collect, store, use, and protect your personal information. Please read it carefully. Personal information means information relating to an identifiable person that can be used to identify them.',
//       'We may amend this Privacy Policy at any time by publishing a revised version on the site. The revised policy takes effect on its publication date. If you continue using the site after publication, you agree to the terms in the revised policy regarding how we process and handle the personal information you provided.',
//       'Registering your information on Tazkarti or using any service provided or made available through the site confirms your knowledge of and final acceptance of all terms governing your relationship with the site and the company.'
//     ] },
//     { title: 'First: Privacy Policy', subtitle: 'This Privacy Policy covers the following topics', bullets: ['Collection of your personal information', 'Use of your personal information'], subsections: [
//       { title: 'Collection of your personal information', paragraphs: [
//         'As part of registering for or using the site, you may be asked to provide specific personal information, such as your name, residential address, email address and/or phone number, and similar details. To verify your identity, we also need the number and a copy of a valid identity document.',
//         'Information about your activities on the site will be collected, such as purchasing tickets or adding companions, and so on.',
//         'Please note that we may use your Internet Protocol address to analyze activity and improve site management.',
//         'We may collect additional information about your computer, such as browser type, and browsing information, such as the pages you visit, as well as how often and when you use the site.',
//         'We may collect additional information about you in other ways, such as through complaints or suggestions you submit.'
//       ] },
//       { title: 'Use of your personal information', paragraphs: [
//         'Although we take care to protect your privacy, we may need to disclose your personal information to security authorities, law enforcement bodies, government agencies, or others when ordered by a court or another legal authority.',
//         'In the ordinary course of our business, we do not sell or rent your personal information to third parties. We share personal information only as described in this Privacy Policy.',
//         'By registering on or using the site, you acknowledge and agree to the above and authorize us to send promotional emails about our services, as well as emails about changes and new features on the site.'
//       ] }
//     ] },
//     { title: 'Second: Event Rules', paragraphs: ['The company may cancel a service, deny entry to an event, or ask an attendee to leave in the following cases:'], bullets: [
//       'Security, safety, or licensing concerns;',
//       'Conduct that has affected or may affect other attendees’ enjoyment of the event;',
//       'Language or conduct indicating violence, threats, harm to others, or a threat to public safety at the event;',
//       'If event organizers believe you are under the influence of alcohol or drugs;',
//       'Failure to provide proof of identity or age when requested;',
//       'Refusal to undergo a security check;',
//       'Breach of these terms and conditions;',
//       'An invalid ticket;'
//     ], paragraphsAfter: [
//       'No refund will be issued if you are denied entry or removed from the event venue;',
//       'The company may conduct security checks and confiscate any item that staff consider dangerous or harmful to attendees, or any item prohibited at the venue. Examples include illegal substances, laser pointers, animals or rodents, outside food and drinks, and anything that could be used as a weapon, including sharp objects and knives;',
//       'The company, event owner, or party entitled to organize and/or manage the event is not responsible for lost, stolen, or damaged belongings;',
//       'You must follow all instructions from event organizers and company staff before and during the event, and contact an organizer or Tazkarti if you have a concern.',
//       'By obtaining a ticket, you fully agree that you may appear, in part or in full and without compensation, in visual or audiovisual material used for media purposes anywhere in the world, including recordings made by security authorities to protect attendees and prevent crime.'
//     ] },
//     { title: 'Third: Limitation of Liability', paragraphs: [
//       'The company is not responsible for errors or actions by third parties, including the event owner or organizer, security authorities, or government agencies, that prevent the customer from using the service. This also applies to natural disasters, riots, or terrorist acts that prevent entry to or enjoyment of an event. In all cases, the event owner or the party entitled to organize and/or manage the event is responsible for compensating the customer, either by refunding the ticket price or providing a ticket to another upcoming event of the same value. The customer may not bring a claim for compensation against the company unless the company caused the breach through fault or negligence and is found responsible. The company is also not responsible for an event being cancelled or postponed for reasons beyond its control, or for a ticket being damaged or lost, unless that resulted from negligence by one of its representatives.'
//     ] },
//     { title: 'Fourth: Disputes and Governing Law', paragraphs: [
//       'These terms are governed by the laws of the Arab Republic of Egypt, which will be used to interpret their provisions. Any dispute arising from these terms will be heard by the Egyptian courts under the applicable jurisdiction rules.'
//     ] }
//   ];
//   return <div className="account-terms-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
//     <section className="account-terms-dialog" role="dialog" aria-modal="true" aria-labelledby="account-terms-title" dir={isArabic ? 'rtl' : 'ltr'}>
//       <header><h2 id="account-terms-title">{isArabic ? 'سياسة الخصوصية والشروط والأحكام (شركة تذكرتي)' : 'Tazkarti Privacy Policy and Terms & Conditions'}</h2></header>
//       {sections.map(section => <section className="account-terms-section" key={section.title}>
//         <h3>{section.title}</h3>
//         {section.subtitle && <h4>{section.subtitle}</h4>}
//         {section.paragraphs?.map((paragraph, index) => <p key={`${section.title}-p-${index}`}>{paragraph}</p>)}
//         {section.bullets && <ul>{section.bullets.map((item, index) => <li key={`${section.title}-li-${index}`}>{item}</li>)}</ul>}
//         {section.paragraphsAfter?.map((paragraph, index) => <p key={`${section.title}-after-${index}`}>{paragraph}</p>)}
//         {section.subsections?.map(subsection => <div className="account-terms-subsection" key={subsection.title}><h4>{subsection.title}</h4>{subsection.paragraphs.map((paragraph, index) => <p key={`${subsection.title}-${index}`}>{paragraph}</p>)}</div>)}
//       </section>)}
//       <div className="account-terms-actions"><button type="button" className="account-terms-close-button" onClick={onClose}>{isArabic ? 'إغلاق' : 'Close'}</button></div>
//     </section>
//   </div>;
// }
// function SignInForm() {
//   const { t } = useI18n();
//   return <><AccountHeading title="Sign in to your account" /><form className="account-form sign-in-form" onSubmit={event => event.preventDefault()}>
//     <label>{t("Tazkarti ID *")}<input autoComplete="username" inputMode="numeric" placeholder="12345678901234" required /><span className="account-field-recovery"><Link to="/account/forget-id">{t("Forgot Tazkarti ID?")}</Link></span></label>
//     <label>{t("Password *")}<div className="password-field"><input type="password" autoComplete="current-password" placeholder={t("Password")} required /></div><span className="account-field-recovery"><Link to="/account/forget-password">{t("Forgot Password?")}</Link></span></label>
//     <div className="sign-in-register"><span>{t("Do not have an account?")}</span><Link to="/register">{t("Register Now!")}</Link></div>
//     <button type="submit" className="account-primary-button">{t("Sign in")}</button>
//   </form></>;
// }
// function UpdateInformationForm() {
//   const { t } = useI18n();
//   const [ready, setReady] = useState(false);
//   return <><AccountHeading title="Update Information" /><form className="account-form update-form" onSubmit={event => event.preventDefault()} onInput={event => setReady(event.currentTarget.checkValidity())}>
//     <label>{t("Request Number*")}<input placeholder="XX1234" required /></label>
//     <label><span className="account-field-label-row">{t("National ID/Passport No.*")}<span className="field-hint">{t("Last 4 Digits")}</span></span><input inputMode="numeric" maxLength={4} required /></label>
//     <button type="submit" className="account-primary-button" disabled={!ready}>{t("Edit Request")}</button>
//   </form></>;
// }
// function AccountRecoveryPage({ mode }) {
//   const { t } = useI18n();
//   const password = mode === 'password';
//   const [identityNumber, setIdentityNumber] = useState('');
//   return <main className="account-page"><section className="account-card account-card-recovery">
//     <AccountHeading title={password ? "Reset Your Sports Account Password" : "Forgot Tazkarti ID?"} />
//     <form className="account-form" onSubmit={event => event.preventDefault()}>
//       {password ? <><label>{t("Tazkarti ID *")}<input inputMode="numeric" required /></label><label><span className="account-field-label-row">{t("National ID/Passport No. *")}<span className="field-hint">{t("Last 4 Digits")}</span></span><input inputMode="numeric" required /></label><button type="submit" className="account-primary-button">{t("Reset Password")}</button></> : <><label>{t("National ID/Passport No. *")}<input value={identityNumber} onChange={event => setIdentityNumber(event.target.value)} autoComplete="off" required /></label><button type="submit" className="account-primary-button" disabled={!identityNumber.trim()}>{t("Send")}</button></>}
//       <Link className="account-back-link" to="/login">{t("Back to Sign in")}</Link>
//     </form>
//   </section></main>;
// }
// function Faqs() {
//   const { t } = useI18n();
//   useHeroMotion();
//   const [query, setQuery] = useState('');
//   const [selectedCategory, setSelectedCategory] = useState(sportsData.categories[0]?.title || '');
//   const searchTerm = query.trim().toLocaleLowerCase();
//   const categories = sportsData.categories.map((category, categoryIndex) => ({
//     ...category,
//     categoryIndex,
//     items: category.items.filter(item => !searchTerm || `${t(item.question)} ${t(item.answer)}`.toLocaleLowerCase().includes(searchTerm))
//   })).filter(category => category.items.length > 0);
//   const visibleCategories = searchTerm ? categories : categories.filter(category => category.title === selectedCategory);
//   const topicId = title => `faq-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
//   return <main className="faq-page">
//     <section className="hero about-page-hero faq-page-hero" aria-labelledby="faq-title">
//       <div className="halo" aria-hidden="true"><div className="rim"><div className="scene" /></div></div>
//       <div className="intro"><h1 id="faq-title">{t("FAQs")}</h1></div>
//     </section>
//     <label className="faq-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t("Search questions and answers")} aria-label={t("Search questions and answers")} />{query && <button type="button" onClick={() => setQuery('')} aria-label={t("Clear search")}>×</button>}</label>
//     {!searchTerm && <nav className="faq-topic-nav" aria-label={t("Browse questions by topic")}>{sportsData.categories.map((category, index) => <button className={category.title === selectedCategory ? 'is-active' : ''} type="button" aria-pressed={category.title === selectedCategory} onClick={() => setSelectedCategory(category.title)} key={category.title}><span className="faq-topic-nav-index">{String(index + 1).padStart(2, '0')}</span>{t(category.title)}</button>)}</nav>}
//     {categories.length ? <div className="faq-topics">{visibleCategories.map(category => <section className="faq-topic" id={topicId(category.title)} key={category.title} aria-labelledby={`${topicId(category.title)}-title`}><div className="faq-topic-heading"><span className="about-card-index">{String(category.categoryIndex + 1).padStart(2, '0')}</span><h2 id={`${topicId(category.title)}-title`}>{t(category.title)}</h2></div><div className="faq-list">{category.items.map(item => <details className="faq-item" key={item.question}><summary>{t(item.question)}<span aria-hidden="true" /></summary><p>{t(item.answer)}</p></details>)}</div></section>)}</div> : <section className="faq-empty" role="status"><h2>{t("No answers found")}</h2><p>{t("Try another search term, or contact us and we’ll help you find the answer.")}</p><Link to="/contact">{t("Contact us")} <span aria-hidden="true">↗</span></Link></section>}
//   </main>;
// }
// function Sports() {
//   const {
//     t, language
//   } = useI18n();
//   useHeroMotion();
//   const track = useRef(null);
//   const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
//   const [filters, setFilters] = useState({
//     team: '',
//     stadium: '',
//     group: '',
//     stage: ''
//   });
//   const [draftFilters, setDraftFilters] = useState({ team: '', stadium: '', group: '', stage: '' });
//   const [groundIndex, setGroundIndex] = useState(0);
//   const sportsOutlets = sportsData.outlets.filter(outlet => outlet.dedicatedTo !== 'Entertainment');
//   const cities = [...new Set(sportsOutlets.map(outlet => outlet.city))];
//   const [city, setCity] = useState(cities[0]);
//   const [outletIndex, setOutletIndex] = useState(0);
//   const outlets = sportsOutlets.filter(outlet => outlet.city === city);
//   const selectedOutlet = outlets[outletIndex] ?? outlets[0];
//   const matches = sportsData.fixtures.filter(match => (!filters.team || [match.home, match.away].includes(filters.team)) && (!filters.stadium || match.stadium === filters.stadium) && (!filters.group || match.group === filters.group) && (!filters.stage || match.stage === filters.stage));
//   const teams = [...new Set(sportsData.fixtures.flatMap(match => [match.home, match.away]))].sort();
//   const groups = [...new Set(sportsData.fixtures.map(match => match.group))].sort();
//   const matchFaqQuestions = ["Can I buy a ticket on the same day of the match?", "How can I get my tickets?", "Can someone else collect my tickets?", "When do stadium gates open?"];
//   const matchFaqItems = matchFaqQuestions.map(question => sportsData.categories.flatMap(category => category.items).find(item => item.question === question)).filter(Boolean);
//   useScrollReveal('.sports .reveal-on-scroll', matches.map(match => match.id).join('|'));
//   function slide(direction) {
//     const element = track.current;
//     const firstCard = element?.querySelector('.fixture');
//     if (!element || !firstCard) return;
//     const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0;
//     const step = firstCard.getBoundingClientRect().width + gap;
//     element.scrollBy({ left: direction * step * (getComputedStyle(element).direction === 'rtl' ? -1 : 1), behavior: 'smooth' });
//   }
//   function updateFilter(key, value) {
//     setDraftFilters(current => ({ ...current, [key]: value }));
//     if (!window.matchMedia('(max-width: 650px)').matches) {
//       setFilters(current => ({ ...current, [key]: value }));
//     }
//   }
//   function toggleMatchFilters() {
//     setDraftFilters(filters);
//     setMobileFiltersOpen(open => !open);
//   }
//   function resetMatchFilters() {
//     const emptyFilters = { team: '', stadium: '', group: '', stage: '' };
//     setFilters(emptyFilters);
//     setDraftFilters(emptyFilters);
//   }
//   return <main className="sports" id="top">
//     <section className="hero hero-matches">
//       <div className="halo" aria-hidden="true"><div className="rim"><div className="scene" /></div></div>
//       <div className="intro">
//         <h1>{t("Matches")}</h1>
//       </div>
//     </section>
//     <div className="sport-wrap">
//       <button type="button" className="mobile-filter-toggle" aria-expanded={mobileFiltersOpen} aria-controls="match-filter-form" onClick={toggleMatchFilters}>{t("Filter")}<span className="filter-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M4 5h16l-6.2 7.1v5.1l-3.6 1.8v-6.9L4 5Z" /></svg></span></button>
//       <form id="match-filter-form" className={`finder mobile-filter-panel is-revealed${mobileFiltersOpen ? ' is-open' : ''}`} role="search" aria-label={t("Filter matches")} onSubmit={event => { event.preventDefault(); setFilters(draftFilters); setMobileFiltersOpen(false); }}>
//         <label>{t("Team")}<select value={draftFilters.team} onChange={event => updateFilter('team', event.target.value)}><option value="">{t("All teams")}</option>{teams.map(team => <option key={team} value={team}>{t(team)}</option>)}</select></label>
//         <label>{t("Stadium")}<select value={draftFilters.stadium} onChange={event => updateFilter('stadium', event.target.value)}><option value="">{t("All stadiums")}</option>{sportsData.stadiums.map(item => <option key={item.name} value={item.name}>{t(item.name)}</option>)}</select></label>
//         <label>{t("Group")}<select value={draftFilters.group} onChange={event => updateFilter('group', event.target.value)}><option value="">{t("All groups")}</option>{groups.map(group => <option key={group} value={group}>{t(group)}</option>)}</select></label>
//         <label>{t("Stage")}<select value={draftFilters.stage} onChange={event => updateFilter('stage', event.target.value)}><option value="">{t("All stages")}</option><option value="Regular season">{t("Regular season")}</option></select></label>
//         <button type="reset" onClick={resetMatchFilters}>{t("Reset filters")}</button>
//         <button type="submit" className="mobile-filter-apply">{t("Filter")}</button>
//       </form>
//       <section className="matches sport-panel reveal-on-scroll" aria-labelledby="match-heading"><div className="section-line"><div><h2 id="match-heading">{t("ORA League 2026/2027")}</h2></div><span id="match-count" role="status">{t(matches.length)} {t(matches.length === 1 ? 'match' : 'matches')}</span></div>
//         <div className="fixtures" ref={track} tabIndex="0" role="region" aria-label={t("Match cards")}>{matches.map(match => <article className="fixture" key={match.id}><div className="card-top"><small>{t("Group")} · {t(match.group)}</small><span className={`match-availability${match.availability ? ' is-available' : ''}`}><i aria-hidden="true" />{t(match.availability ? 'Available' : 'Not released yet')}</span><time dateTime={match.datetime}>{formatMatchDateTime(match.datetime, language)}</time></div><h3><span className="club"><img src={asset(match.homeLogo)} width="52" height="52" alt="" /><b>{t(match.home)}</b></span><em>{t("vs")}</em><span className="club"><img src={asset(match.awayLogo)} width="52" height="52" alt="" /><b>{t(match.away)}</b></span></h3><a className="card-ground" href={match.mapUrl} target="_blank" rel="noreferrer">{t(match.stadiumLabel)}</a>{match.availability ? <Link className="match-book-link" to={`/booking/match/${match.id}`}>{t("Book tickets")}</Link> : <span className="match-book-link is-unavailable">{t("Not released yet")}</span>}</article>)}</div>
//         <div className="deck-controls" dir={language === 'ar' ? 'rtl' : 'ltr'}><button className="slider-arrow is-previous" type="button" onClick={() => slide(-1)} aria-label={t("Previous matches")}><svg className="slider-arrow-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" /></svg></button><button className="slider-arrow is-next" type="button" onClick={() => slide(1)} aria-label={t("Next matches")}><svg className="slider-arrow-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" /></svg></button></div>
//         {matches.length === 0 && <p role="status">{t("No matches for this combination. Try another team, stadium group or stage.")}</p>}
//       </section>
//       <section className="grounds sport-panel reveal-on-scroll"><div className="venue-sign"><h2>{t("Stadium locations")}</h2><p className="venue-destination"><span>{t(sportsData.stadiums[groundIndex].name)}</span> · <small>{t(sportsData.stadiums[groundIndex].city)}</small></p></div><div className="ground-picker"><label htmlFor="ground">{t("Choose a stadium")}</label><ThemedSelect id="ground" value={groundIndex} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => setGroundIndex(Number(value))} options={sportsData.stadiums.map((item, index) => ({ value: index, label: `${t(item.name)} · ${t(item.city)}` }))} /><a id="ground-map" href={sportsData.stadiums[groundIndex].mapUrl} target="_blank" rel="noreferrer">{t("Get directions ↗")}</a></div></section>
//       <section className="store-panel sport-panel reveal-on-scroll" id="stores"><div className="store-heading"><h2>{t("Our stores")}</h2><p>{t("27 sports collection points across 9 cities.")}</p></div><div className="branch-picker"><label htmlFor="branch-city">{t("City")}</label><ThemedSelect id="branch-city" value={city} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => {
//             setCity(value);
//             setOutletIndex(0);
//           }} options={cities.map(item => ({ value: item, label: language === 'ar' ? (sportsOutlets.find(outlet => outlet.city === item)?.cityAr || t(item)) : item }))} /><label htmlFor="branch">{t("Outlet")}</label><ThemedSelect id="branch" value={outletIndex} dir={language === 'ar' ? 'rtl' : 'ltr'} onChange={value => setOutletIndex(Number(value))} options={outlets.map((item, index) => ({ value: index, label: language === 'ar' ? (item.nameAr || t(item.name)) : item.name }))} /><p>{language === 'ar' ? (selectedOutlet?.addressAr || t(selectedOutlet?.address)) : selectedOutlet?.address}</p><a className="live-link" href={selectedOutlet?.mapUrl} target="_blank" rel="noreferrer">{t("Find this address on Maps")}</a></div></section>
//       <section className="faq-panel sport-panel reveal-on-scroll"><h2>{t("Frequently Asked Questions")}</h2>{matchFaqItems.map(item => <details key={item.question}><summary>{t(item.question)}</summary><p>{t(item.answer)}</p></details>)}<Link className="faq-more" to="/faqs">{t("View all FAQs")}</Link></section>
//     </div>
//   </main>;
// }
// function LegacyCategory() {
//   const {
//     category
//   } = useParams();
//   return <Navigate to={`/events/${category}`} replace />;
// }
// export default function App() {
//   const location = useLocation();
//   const [theme, setTheme] = useState(() => {
//     let savedTheme = 'dark';
//     try { savedTheme = localStorage.getItem('tazkarti-theme') === 'light' ? 'light' : 'dark'; } catch { /* Storage can be disabled. */ }
//     document.documentElement.dataset.theme = savedTheme;
//     return savedTheme;
//   });
//   useLayoutEffect(() => {
//     document.documentElement.dataset.theme = theme;
//     try { localStorage.setItem('tazkarti-theme', theme); } catch { /* Storage can be disabled. */ }
//   }, [theme]);
//   const toggleTheme = () => setTheme(current => current === 'light' ? 'dark' : 'light');
//   useLayoutEffect(() => {
//     const root = document.documentElement;
//     const oldScrollBehavior = root.style.scrollBehavior;
//     root.style.scrollBehavior = 'auto';
//     if (location.hash) {
//       const anchor = document.getElementById(decodeURIComponent(location.hash.slice(1)));
//       if (anchor) anchor.scrollIntoView({ behavior: 'auto', block: 'start' });
//       else window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
//     } else {
//       window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
//     }
//     root.style.scrollBehavior = oldScrollBehavior;
//   }, [location.pathname, location.hash]);
//   const pageClass = location.pathname.startsWith('/matches') || location.pathname === '/sports.html' ? 'page-sports' : location.pathname.startsWith('/about') ? 'page-about' : location.pathname.startsWith('/contact') ? 'page-contact' : ['/register', '/login', '/account'].some(path => location.pathname.startsWith(path)) ? 'page-account' : location.pathname.startsWith('/faqs') ? 'page-faqs' : location.pathname.startsWith('/booking') ? 'page-booking' : location.pathname.startsWith('/events') ? 'page-events' : location.pathname.startsWith('/ticket') ? 'page-ticket' : 'page-home';
//   return <div className={pageClass}><Header theme={theme} onToggleTheme={toggleTheme} /><Routes><Route path="/" element={<Home />} /><Route path="/events" element={<Events />} /><Route path="/events.html" element={<Events />} /><Route path="/events/:categoryId" element={<EventCategory />} /><Route path="/events-:category.html" element={<LegacyCategory />} /><Route path="/ticket/:id" element={<Ticket />} /><Route path="/ticket-:id.html" element={<Ticket />} /><Route path="/booking/event/:id" element={<BookingPage type="event" />} /><Route path="/booking/match/:id" element={<BookingPage type="match" />} /><Route path="/matches" element={<Sports />} /><Route path="/sports.html" element={<Sports />} /><Route path="/about" element={<About />} /><Route path="/about.html" element={<About />} /><Route path="/contact" element={<Contact />} /><Route path="/contact.html" element={<Contact />} /><Route path="/register" element={<AccountPage mode="register" />} /><Route path="/login" element={<AccountPage mode="login" />} /><Route path="/account/update" element={<AccountPage mode="update" />} /><Route path="/account/forget-id" element={<AccountRecoveryPage mode="id" />} /><Route path="/account/forget-password" element={<AccountRecoveryPage mode="password" />} /><Route path="/faqs" element={<Faqs />} /><Route path="/faqs.html" element={<Faqs />} /><Route path="*" element={<Home />} /></Routes><Footer theme={theme} /></div>;
// }

