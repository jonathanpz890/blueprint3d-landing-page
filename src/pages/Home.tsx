import { Callback } from './home/Callback';
import type { FilamentColor as CatalogFilament } from '../hooks/useFilamentPalette';
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Box, Upload, ShieldCheck, Waves, Scan } from 'lucide-react';
import { useMotion } from './home/useMotion';
import { Preview, Comparison, Waves as WaveField } from './home/Graphics';
import { PrintTint } from './home/Accent';
import { useLanguage } from '../context/LanguageContext';

import { API_BASE } from '../utils/api';

interface HomeProps {
  setCurrentPage: (page: string) => void;
}

interface FilamentColor {
  nameEn: string;
  nameHe: string;
  hex: string;
  stock: boolean;
}

interface MaterialDetail {
  name: string;
  type: string;
  strength: string;
  flexibility: string;
  finish: string;
  cost: string;
  uses: string;
  colors: FilamentColor[];
}

const samples: Record<string, FilamentColor[]> = {
  PLA: [
    { nameEn: 'Solid Black', nameHe: 'שחור אטום', hex: '#111827', stock: true },
    { nameEn: 'Snow White', nameHe: 'לבן שלג', hex: '#ffffff', stock: true },
    { nameEn: 'Slate Gray', nameHe: 'אפור צפחה', hex: '#64748b', stock: true },
    { nameEn: 'Metallic Silver', nameHe: 'כסף מטאלי', hex: '#cbd5e1', stock: true },
    { nameEn: 'Silk Gold', nameHe: 'זהב משי', hex: '#eab308', stock: true },
    { nameEn: 'Silk Copper', nameHe: 'נחושת משי', hex: '#b45309', stock: true },
    { nameEn: 'Wood / Bamboo', nameHe: 'עץ / במבוק', hex: '#c89d7c', stock: true },
    { nameEn: 'Crimson Red', nameHe: 'אדום קרימזון', hex: '#ef4444', stock: true },
    { nameEn: 'Vibrant Orange', nameHe: 'כתום מרהיב', hex: '#f97316', stock: true },
    { nameEn: 'Sun Yellow', nameHe: 'צהוב שמש', hex: '#facc15', stock: true },
    { nameEn: 'Lime Green', nameHe: 'ירוק ליים', hex: '#84cc16', stock: true },
    { nameEn: 'Grass Green', nameHe: 'ירוק דשא', hex: '#22c55e', stock: true },
    { nameEn: 'Army Green', nameHe: 'ירוק צבא', hex: '#3f6212', stock: true },
    { nameEn: 'Teal / Cyan', nameHe: 'טורקיז', hex: '#06b6d4', stock: true },
    { nameEn: 'Royal Blue', nameHe: 'כחול רויאל', hex: '#2563eb', stock: true },
    { nameEn: 'Lilac Purple', nameHe: 'סגול לילך', hex: '#a78bfa', stock: true },
    { nameEn: 'Bubblegum Pink', nameHe: 'ורוד מסטיק', hex: '#f472b6', stock: true },
    { nameEn: 'Chocolate Brown', nameHe: 'חום שוקולד', hex: '#78350f', stock: true },
  ],
  PETG: [
    { nameEn: 'Solid Black', nameHe: 'שחור אטום', hex: '#111827', stock: true },
    { nameEn: 'Snow White', nameHe: 'לבן שלג', hex: '#ffffff', stock: true },
    { nameEn: 'Slate Gray', nameHe: 'אפור צפחה', hex: '#64748b', stock: true },
    { nameEn: 'Metallic Silver', nameHe: 'כסף מטאלי', hex: '#cbd5e1', stock: true },
    { nameEn: 'Silk Gold', nameHe: 'זהב משי', hex: '#eab308', stock: true },
    { nameEn: 'Silk Copper', nameHe: 'נחושת משי', hex: '#b45309', stock: true },
    { nameEn: 'Wood / Bamboo', nameHe: 'עץ / במבוק', hex: '#c89d7c', stock: true },
    { nameEn: 'Crimson Red', nameHe: 'אדום קרימזון', hex: '#ef4444', stock: true },
    { nameEn: 'Vibrant Orange', nameHe: 'כתום מרהיב', hex: '#f97316', stock: true },
    { nameEn: 'Sun Yellow', nameHe: 'צהוב שמש', hex: '#facc15', stock: true },
    { nameEn: 'Lime Green', nameHe: 'ירוק ליים', hex: '#84cc16', stock: true },
    { nameEn: 'Grass Green', nameHe: 'ירוק דשא', hex: '#22c55e', stock: true },
    { nameEn: 'Army Green', nameHe: 'ירוק צבא', hex: '#3f6212', stock: true },
    { nameEn: 'Teal / Cyan', nameHe: 'טורקיז', hex: '#06b6d4', stock: true },
    { nameEn: 'Royal Blue', nameHe: 'כחול רויאל', hex: '#2563eb', stock: true },
    { nameEn: 'Lilac Purple', nameHe: 'סגול לילך', hex: '#a78bfa', stock: true },
    { nameEn: 'Bubblegum Pink', nameHe: 'ורוד מסטיק', hex: '#f472b6', stock: true },
    { nameEn: 'Chocolate Brown', nameHe: 'חום שוקולד', hex: '#78350f', stock: true },
  ],
  TPU: [
    { nameEn: 'Flexible Black', nameHe: 'שחור גמיש', hex: '#111827', stock: true },
    { nameEn: 'Flexible White', nameHe: 'לבן גמיש', hex: '#ffffff', stock: true },
    { nameEn: 'Translucent Clear', nameHe: 'שקוף גמיש', hex: '#f1f5f9', stock: true },
    { nameEn: 'Flexible Red', nameHe: 'אדום גמיש', hex: '#ef4444', stock: true },
    { nameEn: 'Flexible Blue', nameHe: 'כחול גמיש', hex: '#2563eb', stock: true },
  ],
};

export const Home: React.FC<HomeProps> = ({ setCurrentPage }) => {
  const { t, language } = useLanguage();
  useMotion();
  const he = language === 'he';
  const [material, setMaterial] = useState('PETG');
  const [chosen, choose] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<Record<string, FilamentColor[]>>({});
  const live = !!catalog[material]?.length;
  const materialColors = live ? catalog : samples;
  useEffect(() => {
    const controller = new AbortController();
    const fetchColors = async () => {
      try {
        const res = await fetch(`${API_BASE}/filaments`, { signal: controller.signal });
        if (!res.ok) throw new Error('Failed to fetch filaments catalog');
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          // Filter by active === true (visible in storefront)
          const activeFilaments = (json.data as CatalogFilament[]).filter(
            (f) => f.active && /^#[a-f0-9]{6}$/i.test(f.hex),
          );

          const grouped: Record<string, FilamentColor[]> = {
            PLA: [],
            PETG: [],
            TPU: [],
          };

          activeFilaments.forEach((f) => {
            const mats = Array.isArray(f.material) ? f.material : [f.material];
            mats.forEach((m: string) => {
              if (Object.hasOwn(grouped, m)) {
                grouped[m].push({
                  nameEn: f.nameEn,
                  nameHe: f.nameHe,
                  hex: f.hex,
                  stock: f.stock,
                });
              }
            });
          });

          // Only update state if we received at least some colors to avoid clearing catalog on transient db empty states
          if (grouped.PLA.length > 0 || grouped.PETG.length > 0 || grouped.TPU.length > 0) {
            setCatalog(grouped);
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) console.error('Failed to load dynamic filament catalog:', err);
      }
    };
    fetchColors();
    return () => controller.abort();
  }, []);

  const materials: Record<string, MaterialDetail> =
    language === 'he'
      ? {
          PLA: {
            name: 'Polylactic Acid (PLA)',
            type: 'פילמנט FDM',
            strength: 'בינונית (קשיחות גבוהה)',
            flexibility: 'נמוכה',
            finish: 'מט עד מבריק, פירוט קצוות חד',
            cost: 'ידידותי לתקציב ($)',
            uses: 'אבי טיפוס ראשוניים, מודלים דקורטיביים, פרויקטים חינוכיים, חלקים בעלי עומס נמוך.',
            colors: materialColors.PLA,
          },
          PETG: {
            name: 'Polyethylene Terephthalate Glycol (PETG)',
            type: 'פילמנט FDM',
            strength: 'גבוהה (עמיד מאוד בפני מכות)',
            flexibility: 'בינונית-נמוכה',
            finish: 'חצי-מבריק, אפשרויות שקיפות',
            cost: 'משתלם ($$)',
            uses: 'חלקים מכניים פונקציונליים, מתקנים לתנאי חוץ, תושבות, מוצרים עמידים במים.',
            colors: materialColors.PETG,
          },
          TPU: {
            name: 'Thermoplastic Polyurethane (TPU)',
            type: 'פילמנט FDM',
            strength: 'גבוהה (עמיד מאוד לקריעה)',
            flexibility: 'גבוהה מאוד (אלסטי דמוי גומי)',
            finish: 'גומי, מט/משי',
            cost: 'פרימיום ($$$)',
            uses: 'מגיני טלפון, אטמים, משככי זעזועים, ידיות אחיזה רכות, חלקים עם צירים גמישים.',
            colors: materialColors.TPU,
          },
        }
      : {
          PLA: {
            name: 'Polylactic Acid (PLA)',
            type: 'FDM (Filament)',
            strength: 'Moderate (High Rigidity)',
            flexibility: 'Low',
            finish: 'Matte to Glossy, sharp detail',
            cost: 'Budget-friendly ($)',
            uses: 'Prototyping, decorative models, educational projects, low-stress parts.',
            colors: materialColors.PLA,
          },
          PETG: {
            name: 'Polyethylene Terephthalate Glycol (PETG)',
            type: 'FDM (Filament)',
            strength: 'High (Impact Resistant)',
            flexibility: 'Medium-Low',
            finish: 'Semi-glossy, translucent options',
            cost: 'Affordable ($$)',
            uses: 'Functional mechanical parts, outdoor containers, brackets, waterproof objects.',
            colors: materialColors.PETG,
          },
          TPU: {
            name: 'Thermoplastic Polyurethane (TPU)',
            type: 'FDM (Filament)',
            strength: 'High (Tear Resistant)',
            flexibility: 'Very High (Rubber-like)',
            finish: 'Rubbery, matte/satin',
            cost: 'Premium ($$$)',
            uses: 'Phone cases, gaskets, vibration dampeners, soft grips, flexible hinge parts.',
            colors: materialColors.TPU,
          },
        };

  const mat = materials[material];
  const colors = mat.colors;
  const brandOrange = '#f97316';
  const selected = colors.find(c => c.hex.toLowerCase() === (chosen ?? brandOrange).toLowerCase());
  const accent = selected?.hex ?? brandOrange;
  const quote = (
    <button className="bp-action" onClick={() => setCurrentPage('quote')}>
      <Upload size={19} />
      {he ? 'העלאת קובץ וקבלת מחיר' : 'Upload for a quote'}
    </button>
  );
  const steps = he
    ? [
        ['העלאת קובץ', 'מעלים קובץ STL ובודקים את הדגם בתצוגת תלת־ממד.'],
        ['בחירת חומר', 'בוחרים חומר, צבע ורמת גימור לפי השימוש בחלק.'],
        ['הצעת מחיר', 'מקבלים מחיר לפי כמות החומר וזמן ההדפסה.'],
        ['אישור והדפסה', 'נבדוק את הקובץ ונתאם איתכם תשלום ואספקה לפני ההדפסה.'],
      ]
    : [
        ['Upload your file', 'Upload an STL and inspect your model in 3D.'],
        ['Choose a material', 'Pick a filament, color and finish for your part.'],
        ['Get a quote', 'See the price based on print time and material use.'],
        ['Review and print', 'We’ll review your file and agree on payment and delivery with you before printing.'],
      ];
  const photos = [
    ['vase', 'אגרטל ספירלי', 'Twisted vase'],
    ['bracket', 'תושבת למדף', 'Shelf bracket'],
    ['lamp', 'מנורת שולחן', 'Table lamp'],
  ];
  return (
    <div className="bp-content" data-tint={accent.toLowerCase() !== brandOrange}>
      <PrintTint hex={accent} />
      <section className="bp-width bp-hero">
        <h1>
          {he ? (
            <>
              הדפסת <br />
              תלת־ממד
              <br />
              לפי דרישה
            </>
          ) : (
            <>
              3D printing <br />
              on demand
            </>
          )}
        </h1>
        <p>
          {he
            ? 'מאב טיפוס ראשון ועד חלקים מוכנים לשימוש. העלו דגם, בחרו חומר וצבע וקבלו הצעת מחיר מיידית.'
            : 'From a first prototype to a finished part. Upload your model, choose a material and color, and get an instant quote.'}
        </p>
        <Preview color={accent} />
        <div className="bp-actions">
          {quote}
          <button className="bp-action bp-secondary" onClick={() => setCurrentPage('showcase')}>
            {he ? 'לגלריה' : 'Gallery'}
            <ArrowLeft size={18} />
          </button>
        </div>
      </section>
      <section className="bp-width bp-section" data-rise="">
        <div className="bp-heading">
          <h2>{he ? 'גלריית הדפסות' : 'Print gallery'}</h2>
          <p>
            {he
              ? 'דוגמאות להמחשה, מתאורה לבית ועד חלקים מכניים.'
              : 'Illustrative examples, from home lighting to mechanical parts.'}
          </p>
        </div>
        <div className="bp-photos">
          {photos.map(([key, heName, name]) => (
            <a
              href="/showcase"
              key={key}
              onPointerMove={(e) => {
                if (e.pointerType !== 'mouse') return;
                const el = e.currentTarget,
                  r = el.getBoundingClientRect();
                el.style.setProperty('--rx', ((e.clientY - r.top) / r.height - 0.5) * -6 + 'deg');
                el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 8 + 'deg');
              }}
            >
              <img src={'/home/' + key + '.webp'} alt={he ? heName : name} loading="lazy" />
            </a>
          ))}
        </div>
      </section>
      <section className="bp-width bp-section" data-rise="">
        <div className="bp-heading">
          <h2>{t('homeProcessTitle')}</h2>
          <p>
            {he
              ? 'ארבעה שלבים מהקובץ שלכם ועד המוצר המודפס.'
              : 'Four steps from your file to a finished print.'}
          </p>
        </div>
        <div className="bp-steps">
          <svg viewBox="0 0 1000 130" preserveAspectRatio="none" aria-hidden="true">
            <path
              pathLength="1"
              d="M-5 89C95 -90 144 197 255 68S415 182 511 59S646 197 755 69S910 169 1005 30"
              fill="none"
              stroke="var(--fire)"
              strokeWidth="5"
            />
          </svg>
          {steps.map(([title, body], i) => (
            <article key={i}>
              <b>{i + 1}</b>
              <div className="bp-icon" style={{ backgroundPosition: ((3 - i) * 100) / 3 + '% center' }} />
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="bp-width bp-section bp-materials" id="materials" data-rise="">
        <div className="bp-heading">
          <h2>{he ? 'חומרים וצבעים' : 'Materials & colors'}</h2>
          <p>
            {he
              ? 'בחרו צבע כדי לראות אותו על הדגם ובכל העמוד.'
              : 'Pick a color to preview it on the boat and across the page.'}
          </p>
        </div>
        <div className="bp-split">
          <div className="bp-panel">
            <div className="bp-tabs">
              {['PETG', 'PLA', 'TPU'].map((name) => (
                <button
                  key={name}
                  aria-pressed={material === name}
                  onClick={() => {
                    setMaterial(name);
                    choose(null);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="bp-spec" key={material}>
              <h3 title={mat.name}>{material}</h3>
              <p>{mat.uses}</p>
              <dl>
                {(
                  [
                    [ShieldCheck, t('homeMatStrength'), mat.strength],
                    [Waves, t('homeMatFlexibility'), mat.flexibility],
                    [Scan, t('homeMatFinish'), mat.finish],
                  ] as const
                ).map(([Icon, title, value]) => (
                  <div key={title}>
                    <dt>
                      <Icon />
                      {title}
                    </dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="bp-choice">
                <strong>
                  {live ? (he ? 'צבעי החומר' : 'Filament colors') : he ? 'צבעים להמחשה' : 'Sample colors'}
                </strong>
                <span aria-live="polite">
                  {selected
                    ? he
                      ? selected.nameHe
                      : selected.nameEn
                    : he
                      ? 'בחרו צבע'
                      : 'Choose a color'}
                  {selected && !selected.stock && (he ? ' (אזל)' : ' (out of stock)')}
                </span>
              </div>
              <div className="bp-swatches">
                {colors.map((c, i) => {
                  const label =
                    (he ? c.nameHe : c.nameEn) + (c.stock ? '' : he ? ' (אזל)' : ' (out of stock)');
                  return (
                    <button
                      key={i}
                      title={label}
                      aria-label={label}
                      aria-pressed={selected === c}
                      className={c.stock ? '' : 'bp-out'}
                      style={{ backgroundColor: c.hex }}
                      onClick={() => choose(c.hex)}
                    />
                  );
                })}
              </div>
            </div>
          </div>
          <Preview material={material} color={accent} />
        </div>
      </section>
      <section className="bp-width bp-section bp-split bp-model" data-rise="">
        <div>
          <h2>{he ? 'אין לכם מודל?' : 'Need a model?'}</h2>
          <p>
            {he
              ? 'שלחו לנו סקיצה, תמונה או מידות. נתכנן עבורכם דגם תלת־ממדי שמוכן להדפסה.'
              : 'Send a sketch, photo or measurements. We’ll design a 3D model ready for printing.'}
          </p>
          <button className="bp-action" onClick={() => setCurrentPage('modeling')}>
            <Box size={20} />
            {he ? 'שירותי מידול' : 'Modeling services'}
          </button>
        </div>
        <Comparison />
      </section>
      <section className="bp-cta">
        <WaveField />
        <div className="bp-width">
          <h2>{he ? 'העלו קובץ, קבלו מחיר והתחילו להדפיס' : 'Upload your file and get a print quote'}</h2>
          <Callback>{quote}</Callback>
        </div>
      </section>
    </div>
  );
};
