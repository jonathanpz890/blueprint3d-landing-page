import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { useLanguage } from "../context/LanguageContext";
import { API_BASE } from "../utils/api";
import { useFilamentPalette } from "../hooks/useFilamentPalette";
import type { Product } from "../types/product";
import { defaultStudio } from "../types/productStudio";
import "../components/product-studio/product-studio.css";
import "./product-detail.css";

const ProductViewer = lazy(() => import("../components/product-studio/ProductViewer")
  .then(module => ({ default: module.ProductViewer })));

interface ProductDetailProps {
  slug: string;
  setCurrentPage: (page: string) => void;
}

export function ProductDetail({ slug }: ProductDetailProps) {
  const { language, direction } = useLanguage();
  const he = language === "he";
  const [result, setResult] = useState<{ slug: string; product: Product | null } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE}/products/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error(String(response.status));
        const { data } = await response.json();
        if (!data) throw new Error("Missing product");
        if (!controller.signal.aborted) setResult({ slug, product: data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ slug, product: null });
      });
    return () => controller.abort();
  }, [slug]);
  const product = result?.slug === slug ? result.product : null;
  const loading = result?.slug !== slug;
  if (loading)
    return (
      <section className="container mx-auto px-6 py-24" role="status">
        {he ? "טוען מוצר…" : "Loading product…"}
      </section>
    );
  if (!product)
    return (
      <section className="container mx-auto px-6 py-24 text-center">
        <h1>{he ? "לא ניתן לטעון את המוצר" : "Unable to load this product"}</h1>
        <a href="/products">{he ? "חזרה למוצרים" : "Back to products"}</a>
      </section>
    );
  return (
    <>
      <div className="bp-product" dir={direction}>
        <ProductDesign key={product.id || slug} product={product} he={he} />
      </div>
    </>
  );
}

function ProductDesign({ product, he }: { product: Product; he: boolean }) {
  const viewerMount = useRef<HTMLDivElement>(null);
  const [viewerVisible, setViewerVisible] = useState(false);
  const [previewMode, setPreviewMode] = useState<"photos" | "3d">("photos");
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const [failedPhotos, setFailedPhotos] = useState<string[]>([]);
  useEffect(() => {
    if (previewMode !== "3d" || !viewerMount.current) return;
    const observer = new IntersectionObserver(
      (entries) => setViewerVisible(entries.some((e) => e.isIntersecting)),
      { rootMargin: "100px" },
    );
    if (viewerMount.current) observer.observe(viewerMount.current);
    return () => observer.disconnect();
  }, [previewMode]);
  const studio = product.studio || defaultStudio(product.slug);
  const photos = Array.from(new Set([...(product.imageUrls || []), product.imageUrl]))
    .filter((url): url is string => Boolean(url && !failedPhotos.includes(url)));
  const photoIndex = Math.min(selectedPhoto, Math.max(0, photos.length - 1));
  const name = he ? product.nameHe : product.nameEn;
  const description = he ? product.descriptionHe : product.descriptionEn;
  const rawPrice = studio.price.trim();
  const numericPrice = /^\d[\d,.]*$/.test(rawPrice);
  const displayPrice = numericPrice ? `₪${rawPrice}` : rawPrice;
  const [presetIndex, setPreset] = useState(0);
  const [spin, setSpin] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const palette = useFilamentPalette();
  const [chosenMaterial, setMaterial] = useState("");
  const materials = Array.from(
    new Set(palette.colors.flatMap((f) => f.material)),
  );
  const savedDefaultMaterial = studio.options
    .map((option, index) => {
      const savedHex =
        option.previewColor || option.colors[0] || palette.colors[index]?.hex;
      if (!savedHex) return undefined;
      const filament = palette.colors.find(
        (f) => f.hex.toLowerCase() === savedHex.toLowerCase(),
      );
      return filament?.material.find((candidate) => materials.includes(candidate));
    })
    .find((candidate): candidate is string => Boolean(candidate));
  const material = materials.includes(chosenMaterial)
    ? chosenMaterial
    : savedDefaultMaterial || palette.colors[0]?.material[0] || "";
  const availableColors = palette.colors.filter((f) =>
    f.material.includes(material),
  );
  const [selections, setSelections] = useState<Record<string, string>>({});
  const savedDefaultFor = (optionId: string) => {
    const optionIndex = studio.options.findIndex(
      (candidate) => candidate.id === optionId,
    );
    const option = studio.options[optionIndex];
    const savedHex =
      option?.previewColor || option?.colors[0] || palette.colors[optionIndex]?.hex;
    if (!savedHex) return undefined;
    const normalizedHex = savedHex.toLowerCase();
    const saved =
      palette.colors.find((f) => f.hex.toLowerCase() === normalizedHex) || {
        id: `saved-default-${option.id}`,
        nameEn: "Saved default",
        nameHe: "צבע ברירת מחדל",
        hex: normalizedHex,
        material: [],
        stock: true,
        active: true,
      };
    // On first load preserve each zone's saved color even when its filament
    // uses a different material. Once the shopper chooses a material, honor
    // that choice and use the first matching filament where needed.
    return !chosenMaterial || saved.material.includes(material) ? saved : undefined;
  };
  const selected = Object.fromEntries(
    studio.options.map((o) => {
      const customerSelection = availableColors.find(
        (f) => f.id === selections[o.id],
      );
      return [
        o.id,
        customerSelection || savedDefaultFor(o.id) || availableColors[0],
      ];
    }),
  );
  const colorsForOption = (optionId: string) => {
    const savedDefault = savedDefaultFor(optionId);
    if (savedDefault && !availableColors.some((f) => f.id === savedDefault.id)) {
      return [savedDefault, ...availableColors];
    }
    return availableColors;
  };
  const colors = Object.fromEntries(
    studio.options.map((o) => [o.id, selected[o.id]?.hex || "#d6d5cf"]),
  );
  const viewerStudio = {
    ...studio,
    options: studio.options.map((o) => ({
      ...o,
      colors: availableColors.map((f) => f.hex),
    })),
  };
  const unavailable =
    studio.options.length > 0 &&
    (palette.loading || palette.error || !availableColors.length);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");
  const preset =
    studio.presets[presetIndex] ||
    studio.presets[0] ||
    defaultStudio("").presets[0];
  const presetLabel = (id: string, label: string) =>
    he
      ? {
          closed: "סגור",
          open: "פתוח",
          overview: "סקירה",
          front: "מבט קדמי",
          inside: "מבט פנימה",
          back: "מבט אחורי",
        }[label.toLowerCase().trim()] ||
        {
          overview: "סקירה",
          front: "מבט קדמי",
          inside: "מבט פנימה",
          back: "מבט אחורי",
        }[id] ||
        label
      : {
          סגור: "Closed",
          פתוח: "Open",
          סקירה: "Overview",
          "מבט קדמי": "Front",
          "מבט פנימה": "Inside",
          "מבט אחורי": "Back",
        }[label] || label;
  const optionLabel = (id: string, label: string) =>
    he
      ? { exterior: "צבע חיצוני", interior: "צבע פנימי", accent: "צבע הדגשה" }[
          label.toLowerCase().trim()
        ] ||
        { exterior: "צבע חיצוני", interior: "צבע פנימי", accent: "צבע הדגשה" }[
          id
        ] ||
        label
      : {
          "אזור צבע חדש": "New color section",
          "צבע חיצוני": "Exterior",
          "צבע פנימי": "Interior",
          "צבע הדגשה": "Accent",
        }[label] || label;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || unavailable) return;
    const data = new FormData(event.currentTarget);
    setSending(true);
    setError("");
    setSent("");
    try {
      const response = await fetch(`${API_BASE}/product-inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug: product.slug,
          material,
          configuration: Object.fromEntries(
            studio.options.map((o) => [o.id, selected[o.id]?.id]),
          ),
          name: String(data.get("name")).trim(),
          email: String(data.get("email")).trim(),
          phone: String(data.get("phone")).trim(),
          notes: String(data.get("notes")).trim(),
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.data?.id) throw new Error("Unable to submit");
      setSent(json.data.id);
    } catch {
      setError(
        he
          ? "הבקשה לא נשלחה. נסו שוב; הפרטים שלכם עדיין כאן."
          : "Your request was not sent. Please try again; your details are still here.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="studio-container">
      <div className="studio-breadcrumb">
        <a href="/products">{he ? "כל המוצרים" : "All products"}</a>
        <span>/</span>
        <span>{name}</span>
      </div>
      <div className="studio-layout">
        <section
          className="studio-gallery"
          aria-label={he ? "תמונות ותצוגת מוצר" : "Product photos and 3D preview"}
        >
          <div className="media-mode-switch" role="group" aria-label={he ? "מצב תצוגה" : "Preview mode"}>
            <button type="button" className={previewMode === "photos" ? "active" : ""} onClick={() => setPreviewMode("photos")} aria-pressed={previewMode === "photos"}>
              {he ? "תמונות" : "Photos"}
            </button>
            {studio.model && <button type="button" className={previewMode === "3d" ? "active" : ""} onClick={() => setPreviewMode("3d")} aria-pressed={previewMode === "3d"}>
              {he ? "תצוגת 3D" : "3D model"}
            </button>}
          </div>
          {previewMode === "photos" ? (
            <div className="product-photo-stage">
              {photos.length > 0 ? <img
                src={photos[photoIndex]}
                alt={name}
                onError={() => {
                  const failedUrl = photos[photoIndex];
                  setFailedPhotos((previous) => previous.includes(failedUrl) ? previous : [...previous, failedUrl]);
                  setSelectedPhoto(0);
                }}
              /> : <div className="product-photo-empty">
                <span aria-hidden="true">◇</span>
                <strong>{he ? "תמונות המוצר יופיעו כאן" : "Product photos will appear here"}</strong>
                <small>{he ? "אפשר עדיין לצפות במודל התלת ממדי." : "You can still explore the 3D model."}</small>
              </div>}
              {photos.length > 1 && <span className="photo-count" aria-live="polite">{photoIndex + 1} / {photos.length}</span>}
            </div>
          ) : (
            <div className="model-stage" ref={viewerMount}>
              {viewerVisible && (
                <Suspense fallback={<p role="status">{he ? "טוען מודל…" : "Loading 3D model…"}</p>}>
                  <ProductViewer product={viewerStudio} preset={preset} colors={colors} spin={spin} />
                </Suspense>
              )}
              <div className="stage-bottom">
                <span className="stage-instruction">{he ? "גררו לסיבוב · גללו להגדלה" : "Drag to explore · Scroll to zoom"}</span>
                <button type="button" onClick={() => setSpin(!spin)} aria-pressed={spin}>
                  {spin ? he ? "Ⅱ עצירת סיבוב" : "Ⅱ Pause rotation" : he ? "↻ סיבוב אוטומטי" : "↻ Auto rotate"}
                </button>
              </div>
            </div>
          )}
          {previewMode === "photos" && photos.length > 0 && <div className="photo-thumbnails" aria-label={he ? "תמונות נוספות" : "More product photos"}>
            {photos.map((photo, index) => <button
              type="button"
              key={photo}
              className={previewMode === "photos" && photoIndex === index ? "selected" : ""}
              onClick={() => { setSelectedPhoto(index); setPreviewMode("photos"); }}
              aria-label={he ? `תמונה ${index + 1} מתוך ${photos.length}` : `Photo ${index + 1} of ${photos.length}`}
              aria-pressed={previewMode === "photos" && photoIndex === index}
            ><img src={photo} alt="" loading="lazy" onError={() => setFailedPhotos((previous) => previous.includes(photo) ? previous : [...previous, photo])} /></button>)}
          </div>}
          {previewMode === "3d" && <>
            <div className="preset-list" aria-label={he ? "זוויות צפייה" : "Product views"}>
              {studio.presets.map((p, i) => <button type="button" key={p.id} className={i === presetIndex ? "selected" : ""} aria-pressed={i === presetIndex} onClick={() => { setPreset(i); setSpin(false); }}>
                <span className="preset-index">{String(i + 1).padStart(2, "0")}</span><span className="view-symbol" aria-hidden="true">◇</span><span>{presetLabel(p.id, p.label)}</span>
              </button>)}
            </div>
            <p className="preview-note">{he ? "כל פרט, מכל זווית. הבחירות שלכם מתעדכנות במודל בזמן אמת." : "A closer look, from every angle. Your selections update the model in real time."}</p>
          </>}
        </section>
        <section className="studio-details">
          <p className="product-category">
            {he ? product.categoryHe : product.categoryEn}
          </p>
          <h1>{name}</h1>
          <p className="studio-description">{description}</p>
          <div className="studio-price">
            <span className="price-prefix">{rawPrice ? he ? "החל מ־" : "From" : he ? "מחיר" : "Price"}</span>
            <div className="price-main"><strong>{displayPrice || (he ? "לפי בקשה" : "On request")}</strong></div>
            {rawPrice && <span className="price-caption">
              {he ? "המחיר הסופי יאושר לאחר קבלת הבקשה" : "Final price confirmed after your request"}
            </span>}
          </div>
          <div className="studio-divider" />
          {studio.options.length > 0 && (
            <section className="studio-customization" aria-labelledby="product-customization">
              <div className="customization-heading">
                <span className="customization-step">01</span>
                <div>
                  <h2 id="product-customization" tabIndex={-1}>
                    {he ? "בחרו את הגימור שלכם" : "Choose your finish"}
                  </h2>
              <p className="palette-caption">
                {he
                  ? "בחרו מתוך צבעי הפילמנט הזמינים להדפסה."
                  : "Choose from our available printing filament colors."}
              </p>
                </div>
              </div>
              {palette.loading && (
                <p role="status">
                  {he ? "טוען צבעים זמינים…" : "Loading available colors…"}
                </p>
              )}
              {!palette.loading &&
                (palette.error || !palette.colors.length) && (
                  <p role="alert">
                    {palette.error
                      ? he
                        ? "לא ניתן לטעון את הצבעים כרגע."
                        : "Unable to load colors right now."
                      : he
                        ? "אין כרגע צבעים זמינים להדפסה."
                        : "No printing colors are currently available."}{" "}
                    <button type="button" onClick={palette.reload}>
                      {he ? "נסו שוב" : "Try again"}
                    </button>
                  </p>
                )}
              {materials.length > 0 && (
                <label className="studio-material">
                  {he ? "חומר להדפסה" : "Printing material"}
                  <select
                    value={material}
                    onChange={(e) => {
                      setMaterial(e.target.value);
                      setSent("");
                    }}
                  >
                    {materials.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </label>
              )}
              {studio.options.map((o) => (
                <fieldset
                  className="color-field"
                  key={o.id}
                  disabled={palette.loading}
                >
                  <legend>
                    {optionLabel(o.id, o.label)}
                    <span>
                      {he ? selected[o.id]?.nameHe : selected[o.id]?.nameEn}
                    </span>
                  </legend>
                  <div className="swatches">
                    {colorsForOption(o.id).map((f) => (
                      <button
                        type="button"
                        key={f.id}
                        style={{ background: f.hex }}
                        className={selected[o.id]?.id === f.id ? "active" : ""}
                        title={f.material.length
                          ? `${he ? f.nameHe : f.nameEn} · ${f.material.join(" / ")}`
                          : `${optionLabel(o.id, o.label)}: ${he ? f.nameHe : f.nameEn}`}
                        aria-label={`${optionLabel(o.id, o.label)}: ${he ? f.nameHe : f.nameEn} (${f.material.join(" / ")})`}
                        aria-pressed={selected[o.id]?.id === f.id}
                        onClick={() => {
                          setSelections({ ...selections, [o.id]: f.id });
                          if (f.material.length && !f.material.includes(material)) {
                            setMaterial(f.material[0] || "");
                          }
                          setSent("");
                          if (studio.model) setPreviewMode("3d");
                        }}
                      >
                        {selected[o.id]?.id === f.id ? "✓" : ""}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </section>
          )}
          <div className="request-note">
            <strong>
              {he ? "מיוצר לפי הבחירות שלכם" : "Made to your specifications"}
            </strong>
            <p>
              {he
                ? "שלחו בקשה ונחזור אליכם לאישור הפרטים והמחיר. ללא תשלום מראש."
                : "Send your design. We’ll confirm the details and pricing with you. No payment required."}
            </p>
          </div>
          <form className="request-form" onSubmit={submit}>
            <h2
              id={studio.options.length ? undefined : "product-customization"}
              tabIndex={-1}
            >
              {he ? "פרטי יצירת קשר" : "Your details"}
            </h2>
            <label>
              {he ? "שם מלא" : "Name"}
              <input name="name" autoComplete="name" required maxLength={120} />
            </label>
            <label>
              {he ? "אימייל" : "Email"}
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
              />
            </label>
            <label>
              {he ? "טלפון (לא חובה)" : "Phone (optional)"}
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                maxLength={40}
              />
            </label>
            <label>
              {he ? "פרטים נוספים (לא חובה)" : "Anything else? (optional)"}
              <textarea name="notes" rows={3} maxLength={2000} />
            </label>
            <button
              className="studio-submit"
              disabled={sending || Boolean(sent) || unavailable}
            >
              {sending
                ? he
                  ? "שולח…"
                  : "Sending…"
                : he
                  ? "שליחת בקשה · ללא תשלום"
                  : "Send request · no payment"}
            </button>
            {sent && (
              <p className="studio-success" role="status">
                {he
                  ? "הבקשה התקבלה. נחזור אליכם לאישור הפרטים."
                  : "Request received. We’ll contact you to confirm the details."}{" "}
                <span dir="ltr">#{sent.slice(-8)}</span>
              </p>
            )}
            {error && (
              <p className="studio-error" role="alert">
                {error}
              </p>
            )}
          </form>
        </section>
      </div>
      {studio.sections.length > 0 && (
        <section className="studio-specs">
          <h2>{he ? "כל הפרטים" : "It’s all in the details."}</h2>
          <div>
            {studio.sections.map((s) => (
              <details key={s.id}>
                <summary>
                  {s.title}
                  <span>+</span>
                </summary>
                <p>{s.content}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
