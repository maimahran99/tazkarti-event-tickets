import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n.jsx';
import '../styles/venues.css';

const venues = [
  { name: 'Cairo Opera House', location: 'Cairo', categoryId: '3' },
  { name: 'Gomhouria Theatre', location: 'Cairo', categoryId: '10' },
  { name: 'Damanhour Theatre', location: 'Damanhour', categoryId: '6' },
  { name: 'Arabic Music Institute', location: 'Cairo', categoryId: '11' },
  { name: 'Sayed Darwish Theatre', location: 'Alexandria', categoryId: '20' },
];

export default function VenueSection() {
  const { t, language } = useI18n();
  const track = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [position, setPosition] = useState({ first: 0, visible: 3 });

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) setActiveIndex(index => position.first + (index - position.first + 1 + position.visible) % position.visible);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [position.first, position.visible]);

  useEffect(() => {
    const element = track.current;
    const update = () => {
      const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0;
      const step = element.firstElementChild.getBoundingClientRect().width + gap;
      const visible = Math.max(1, Math.round((element.clientWidth + gap) / step));
      const first = Math.min(venues.length - visible, Math.round(Math.abs(element.scrollLeft) / step));
      setPosition(previous => previous.first === first && previous.visible === visible ? previous : { first, visible });
    };
    element.scrollTo({ left: 0, behavior: 'instant' });
    setActiveIndex(0);
    update();
    element.addEventListener('scroll', update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(element);
    return () => { element.removeEventListener('scroll', update); resize.disconnect(); };
  }, [language]);

  function slide(direction) {
    const element = track.current;
    const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0;
    const step = element.firstElementChild.getBoundingClientRect().width + gap;
    element.scrollBy({ left: direction * step * (language === 'ar' ? -1 : 1), behavior: 'smooth' });
  }

  return (
    <section id="venues" className="venue-showcase" aria-labelledby="venues-title">
      <div className="venue-showcase-heading">
        <h2 id="venues-title">{t('Explore venues')}</h2>
        <Link className="venue-directory-link" to="/events">{t('All venues')} <span aria-hidden="true">↗</span></Link>
      </div>
      <div className="venue-cards" ref={track} dir={language === 'ar' ? 'rtl' : 'ltr'} role="region" aria-label={t('Venue carousel')} tabIndex={0} onKeyDown={event => {
        if (event.target !== event.currentTarget || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        slide((event.key === 'ArrowRight' ? 1 : -1) * (language === 'ar' ? -1 : 1));
      }}>
        {venues.map((venue, index) => (
          <Link className={`venue-card${activeIndex === index ? ' is-featured' : ''}`} to={`/events/${venue.categoryId}`} key={venue.categoryId}
            onMouseEnter={() => setActiveIndex(index)} onFocus={() => setActiveIndex(index)} aria-label={`${t('View events')} - ${t(venue.name)}`}>
            <div className="venue-card-photo">
              <img src={`/assets/events/categories/category-${venue.categoryId}.webp`} alt={t(venue.name)} width="800" height="429" loading="lazy" />
            </div>
            <div className="venue-card-content">
              <p className="venue-card-location">{t(venue.location)}</p>
              <h3>{t(venue.name)}</h3>
              <div className="venue-card-action"><span>{t('View events')}</span><span className="venue-card-arrow" aria-hidden="true">↗</span></div>
            </div>
          </Link>
        ))}
      </div>
      <div className="venue-slider-controls" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <div>
          <button className="slider-arrow is-previous" type="button" onClick={() => slide(-1)} disabled={position.first === 0} aria-label={t('Previous venues')}><svg className="slider-arrow-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" /></svg></button>
          <button className="slider-arrow is-next" type="button" onClick={() => slide(1)} disabled={position.first + position.visible >= venues.length} aria-label={t('Next venues')}><svg className="slider-arrow-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" /></svg></button>
        </div>
      </div>
    </section>
  );
}
