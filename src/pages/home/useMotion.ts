import { useEffect } from 'react';

export function useMotion() {
  useEffect(() => {
    const home = document.querySelector<HTMLElement>('.bp-home')!;
    const process = home.querySelector<HTMLElement>('.bp-steps')!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add('bp-visible');
            observer.unobserve(entry.target);
          }
      },
      { threshold: 0.06 },
    );
    home.querySelectorAll('[data-rise]').forEach((el) => observer.observe(el));
    let frame = 0;
    function update() {
      frame = 0;
      const box = process.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (innerHeight * 0.96 - box.top) / (innerHeight * 0.46)));
      process.style.setProperty('--draw', String(motion.matches ? 0 : 1 - progress));
    }
    const tick = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    if(location.hash==="#materials") document.getElementById("materials")?.scrollIntoView({behavior:"instant"});
    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    motion.addEventListener('change', tick);
    const size = new ResizeObserver(tick);
    size.observe(home);
    return () => {
      size.disconnect();
      observer.disconnect();
      window.removeEventListener('scroll', tick);
      window.removeEventListener('resize', tick);
      motion.removeEventListener('change', tick);
      cancelAnimationFrame(frame);
    };
  }, []);
}
