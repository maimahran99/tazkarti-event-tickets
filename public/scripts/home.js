const carousel = document.querySelector('.carousel');
const cards = [...document.querySelectorAll('.poster')];
const dots = [...document.querySelectorAll('.dots button')];
let current = 0;
let timer;
function schedule() {
  clearTimeout(timer);
  if (!document.hidden) {
    timer = setTimeout(() => select(current + 1), 2000);
  }
}
function select(index) {
  current = (index + cards.length) % cards.length;
  cards.forEach((card, i) => {
    const offset = (i - current + cards.length) % cards.length;
    card.className = 'poster ' + ['current', 'next', 'prev'][offset];
    card.tabIndex = offset === 0 ? 0 : -1;
    dots[i].setAttribute('aria-current', String(offset === 0));
  });
  schedule();
}
dots.forEach((dot, i) => dot.onclick = () => select(i));
document.querySelectorAll('[data-step]').forEach(button => button.onclick = () => select(current + Number(button.dataset.step)));
cards.forEach((card, i) => card.onclick = event => {
  if (i !== current) { event.preventDefault(); select(i); }
});
carousel.onkeydown = event => {
  if (['ArrowLeft','ArrowRight'].includes(event.key)) {
    const rtl = document.documentElement.dir === 'rtl';
    const step = event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : (rtl ? -1 : 1);
    event.preventDefault(); select(current + step); dots[current].focus();
  }
};
let startX, startY, swiped = false;
carousel.addEventListener('touchstart', e => {startX = e.touches[0].clientX; startY = e.touches[0].clientY; swiped = false;},{passive:true});
carousel.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - startX;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY-startY)) {
    const rtl = document.documentElement.dir === 'rtl';
    const step = dx < 0 ? (rtl ? -1 : 1) : (rtl ? 1 : -1);
    swiped = true; select(current + step);
  }
},{passive:true});
carousel.addEventListener('click', e => { if(swiped){e.preventDefault();e.stopPropagation();swiped=false;} },true);
document.addEventListener('visibilitychange', schedule);
select(0);
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  {
    const ticket = document.querySelector('.about-preview');
    const joinTicket = gsap.timeline({
      defaults: { duration: 0.95, ease: 'power3.out' },
      scrollTrigger: { trigger: ticket, start: 'top 92%', once: true }
    });
    joinTicket.from('.ticket-copy', { xPercent: -12, rotation: -1.5 }, 0)
      .from('.about-stub', { xPercent: 42, rotation: 3 }, 0);
    const stage = document.querySelector('.stage');
    const wide = () => window.innerWidth >= 1280;
    gsap.fromTo(stage, {
      scale: .8, rotationX: () => wide() ? 10 : 15,
      y: () => Math.min(110, window.innerHeight * .12),
      opacity: .34, filter: 'saturate(0.12) brightness(0.65)',
      transformPerspective: 1200, transformOrigin: '50% 50%'
    }, {
      scale: 1, rotationX: 0, y: 0, opacity: 1, filter: 'saturate(1) brightness(1)', ease: 'none',
      scrollTrigger: {
        trigger: '.carousel', start: () => Math.max(0, window.scrollY + carousel.getBoundingClientRect().top - window.innerHeight), end: () => wide() ? 'top 27%' : 'top 35%',
        scrub: true, invalidateOnRefresh: true
      }
    });
  }
}
