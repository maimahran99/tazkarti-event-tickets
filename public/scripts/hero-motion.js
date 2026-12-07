if (window.gsap) {
  gsap.from('.hero .halo', {
    yPercent: -20,
    scale: 1.06,
    duration: 1.35,
    ease: 'power3.out'
  });
  gsap.from('.hero .intro > *', {
    y: 18,
    opacity: 0,
    stagger: 0.12,
    duration: 0.7,
    delay: 0.18
  });
}
