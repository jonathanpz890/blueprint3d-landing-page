import { useEffect, useRef, useState } from 'react';
import { Pause, Play, ChevronsLeftRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { mountStudio } from './studio';

type Studio = ReturnType<typeof mountStudio>;

export function Preview({ color, material }: { color: string; material?: string }) {
  const { language } = useLanguage();
  const he = language === 'he';
  const boat = !material;
  const canvas = useRef<HTMLCanvasElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const engine = useRef<Studio | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const drag = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const el = canvas.current!;
    let disposed = false;
    const fail = () => setReady(false);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        import('./studio')
          .then(({ mountStudio }) => {
            if (!disposed)
              engine.current = mountStudio(el, boat ? 'boat' : 'spool', () => setReady(true), fail);
          })
          .catch(fail);
      },
      { rootMargin: '450px' },
    );
    observer.observe(el);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const pause = () => setPlaying(false);
    motion.addEventListener('change', pause);
    el.addEventListener('webglcontextlost', fail);
    return () => {
      disposed = true;
      observer.disconnect();
      motion.removeEventListener('change', pause);
      el.removeEventListener('webglcontextlost', fail);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [boat]);
  useEffect(() => {
    if (!ready) return;
    if (boat)
      engine.current?.spin(playing, (v) => {
        if (slider.current) slider.current.value = String(v);
      });
  }, [ready, boat, playing]);
  useEffect(() => {
    engine.current?.select(color, matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [ready, color, material]);
  return (
    <div className={boat ? 'bp-view' : 'bp-reel'} dir="ltr">
      <div className="bp-stage">
        {!ready &&
          (boat ? (
            <img src="/home/boat.webp" alt="3DBenchy" fetchPriority="high" />
          ) : (
            <div className="bp-icon" style={{ backgroundPosition: '66.667% center' }} />
          ))}
        <canvas
          ref={canvas}
          style={{ opacity: ready ? 1 : 0 }}
          aria-label={boat ? '3DBenchy' : material}
          onPointerDown={(e) => {
            if (!boat || !ready) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setPlaying(false);
            drag.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            engine.current?.orbit(e.clientX - d.x, e.clientY - d.y);
            d.x = e.clientX;
            d.y = e.clientY;
          }}
          onLostPointerCapture={() => (drag.current = null)}
        />
        {boat && (
          <svg
            className="bp-draft"
            viewBox="0 0 600 480"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
          >
            <defs>
              <marker
                id="tick"
                viewBox="0 0 8 8"
                refX="4"
                refY="4"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path fill="currentColor" d="M0 0L8 4 0 8Z" />
              </marker>
            </defs>
            <g strokeDasharray="3 4" opacity=".7">
              <path d="M45 54H191M45 410H167M121 417V466M466 409V466M513 378L580 405" />
            </g>
            <g markerStart="url(#tick)" markerEnd="url(#tick)">
              <path d="M60 55V409" />
              <path d="M122 450H465" />
              <path d="M485 441L558 401" />
            </g>
            <g stroke="none" fill="currentColor" textAnchor="middle">
              <text x="46" y="236" transform="rotate(-90 46 236)">
                48.0 mm
              </text>
              <text x="293" y="474">
                60.0 mm
              </text>
              <text x="540" y="449">
                31.0 mm
              </text>
            </g>
            <g transform="translate(458 22)" strokeWidth="1.55">
              <path d="M0 53L9 65H78L95 42Q77 50 62 50H12ZM18 50V20H60V49M14 20Q40 14 65 20M31 17V1H42V17M25 48V33A8 8 0 0 1 41 33V48M48 27H55V38H48Z" />
              <circle cx="81" cy="51" r="2.5" />
              <path
                d="M3 84Q51 65 95 95Q51 125 3 106Z M22 82H58V108H22Z M-6 95H110M38 -5V117"
                strokeDasharray="4 2"
              />
              <circle cx="38" cy="95" r="6" />
            </g>
            <path
              className="bp-orbit"
              d="M102 235C-120 352 166 372 408 277Q655 182 512 168"
              strokeWidth="2"
              markerEnd="url(#tick)"
            />
          </svg>
        )}
      </div>
      {boat && (
        <div className="bp-controls" style={{ visibility: ready ? 'visible' : 'hidden' }}>
          <button
            type="button"
            aria-label={
              playing ? (he ? 'השהיית סיבוב' : 'Pause rotation') : he ? 'הפעלת סיבוב' : 'Play rotation'
            }
            onClick={() => setPlaying(!playing)}
          >
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <input
            type="range"
            min="0"
            max="360"
            step="0.1"
            ref={slider}
            aria-label={he ? 'זווית הדגם' : 'Model angle'}
            onInput={(e) => {
              setPlaying(false);
              engine.current?.seek(+e.currentTarget.value);
            }}
          />
          <span dir={he ? 'rtl' : 'ltr'}>{he ? 'סיבוב 360°' : '360° rotation'}</span>
        </div>
      )}
    </div>
  );
}

export function Comparison() {
  const { language } = useLanguage();
  const box = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(50);
  const manual = useRef(false);
  useEffect(() => {
    const el = box.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    function update() {
      if (manual.current) return;
      const { top, height } = el.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (innerHeight - top) / (innerHeight * 0.45 + height * 0.5)));
      setSplit(motion.matches ? 50 : Math.round(96 - 46 * (1 - (1 - progress) ** 2)));
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  return (
    <div className="bp-compare" ref={box} dir="ltr">
      <img src="/home/gear.webp" alt="" loading="lazy" />
      <div className="bp-blueprint" style={{ clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' }}>
        <svg viewBox="0 0 500 250" fill="none" stroke="currentColor">
          <defs>
            <pattern
              id="gridPart"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="skewX(-6)"
            >
              <path d="M7 0H0V7" strokeWidth=".75" />
            </pattern>
          </defs>
          <rect width="500" height="250" fill="url(#gridPart)" />
          {Array.from({ length: 14 }, (_, i) => (
            <ellipse
              key={i}
              cx={218 + 4 * i}
              cy={87 + 2 * i}
              rx={71 + 10 * Math.cos(i / 5)}
              ry={85 + 4 * Math.cos(i / 5)}
              strokeWidth=".62"
            />
          ))}
          {Array.from({ length: 8 }, (_, i) => (
            <ellipse key={i} cx={60} cy={188 + i * 1.8} rx={21} ry={11} />
          ))}
          <path
            d="M0 214L500 190M120 213L197 70M156 203L150 85M300 85L370 204M353 110L419 199M0 219L500 195M0 238L500 214"
            strokeWidth="1.8"
          />
        </svg>
      </div>
      <span style={{ left: split + '%' }}>
        <ChevronsLeftRight />
      </span>
      <input
        type="range"
        value={split}
        min={0}
        max={100}
        aria-label={language === 'he' ? 'השוואה בין שרטוט להדפסה' : 'Compare wireframe and print'}
        onChange={(e) => {
          manual.current = true;
          setSplit(+e.target.value);
        }}
      />
    </div>
  );
}

export function Waves() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!,
      parent = el.parentElement!,
      ctx = el.getContext('2d')!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let x = 0.3,
      y = 0.48,
      tx = x,
      ty = y,
      frame = 0,
      active = false;
    function draw(t: number) {
      frame = 0;
      if (!active) return;
      const w = el.width,
        h = el.height;
      x += (tx - x) * 0.085;
      y += (ty - y) * 0.085;
      const phase = motion.matches ? 0 : t * 0.00065;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = w / 1650;
      for (let i = 0; i < 64; i++) {
        const k = i / 64;
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(159,233,255,' + (0.22 + 0.56 * Math.pow(Math.cos(k * 5 + phase), 6)) + ')';
        for (let j = 0; j <= 240; j++) {
          const u = j / 240;
          const a =
            0.48 +
            0.35 * k +
            0.32 * Math.sin(u * 8 - phase * 0.6 + k * 1.9 - 2) +
            0.17 * Math.cos(u * 16 + phase + k) +
            (y - 0.5) * Math.exp(-26 * (u - x) ** 2);
          ctx.lineTo(u * w, h * a);
        }
        ctx.stroke();
      }
      if (!motion.matches) frame = requestAnimationFrame(draw);
    }
    const move = (e: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      tx = (e.clientX - rect.left) / rect.width;
      if (document.documentElement.dir === 'ltr') tx = 1 - tx;
      ty = (e.clientY - rect.top) / rect.height;
    };
    const reset = () => {
      tx = 0.3;
      ty = 0.48;
    };
    const start = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const watch = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      start();
    });
    const size = new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio, 2);
      el.width = el.clientWidth * ratio;
      el.height = el.clientHeight * ratio;
      start();
    });
    watch.observe(el);
    size.observe(el);
    motion.addEventListener('change', start);
    parent.addEventListener('pointermove', move);
    parent.addEventListener('pointerleave', reset);
    return () => {
      watch.disconnect();
      size.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', start);
      parent.removeEventListener('pointermove', move);
      parent.removeEventListener('pointerleave', reset);
    };
  }, []);
  return <canvas ref={canvas} aria-hidden="true" />;
}
