/* the live pictures of the highlights; they stand still when they are out of sight or when reduced motion is asked for */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = (el, on, off) => new IntersectionObserver(([e]) => (e.isIntersecting ? on : off)(), { threshold: .1 }).observe(el);
  const wafer = document.getElementById('wafer'), x = wafer.getContext('2d');
  let t = 1.2, last = 0, frame = 0;
  const paint = () => Wafer.draw(x, wafer.width, wafer.height, t);
  const tick = now => { t += Math.min(.05, (now - (last || now)) / 1000); last = now; paint(); frame = requestAnimationFrame(tick); };
  paint();
  let mode = 'broadcast';
  const grid = MIMD.grid(document.getElementById('grid'), { from: 2, onEnd: () => { mode = mode === 'broadcast' ? 'shift' : 'broadcast'; grid.set(mode); } });
  const handoff = Handoff.scene(document.getElementById('handoff'), { from: 5600 });
  const edge = Edge.scene(document.getElementById('edge'), { from: 2800 });
  const coral = Coral.race(document.getElementById('coral'), { from: 0 });
  if (still) { grid.finish(); edge.finish(); coral.finish(); return; }
  seen(wafer, () => { cancelAnimationFrame(frame); last = 0; frame = requestAnimationFrame(tick); }, () => cancelAnimationFrame(frame));
  seen(document.getElementById('grid'), grid.play, grid.pause);
  seen(document.getElementById('handoff'), () => handoff.play(), () => handoff.pause());
  seen(document.getElementById('edge'), () => edge.play(), () => edge.pause());
  seen(document.getElementById('coral'), () => coral.play(), () => coral.pause());
})();
