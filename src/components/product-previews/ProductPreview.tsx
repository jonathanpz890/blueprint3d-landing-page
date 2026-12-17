import {
  lazy,
  Suspense,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { Product } from "../../types/product";
const MagicBoxPreview = lazy(() => import("./magic-box/MagicBoxPreview"));
export function ProductPreview({
  product,
  onSkip,
  he,
}: {
  product: Product;
  onSkip: () => void;
  he: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [navHeight, setNavHeight] = useState(0);
  useLayoutEffect(() => {
    if (!product.hasPreview || product.previewKey !== "magic-box") return;
    const header = frame.current
      ?.closest(".flex-grow-wrapper")
      ?.querySelector(".site-header");
    if (!header) return;
    const update = () => setNavHeight(header.getBoundingClientRect().height);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, [product.hasPreview, product.previewKey]);
  if (!product.hasPreview) return null;
  switch (product.previewKey) {
    case "magic-box":
      return (
        <div
          ref={frame}
          className="product-preview-frame"
          style={
            {
              marginTop: -navHeight,
              "--preview-nav-height": `${navHeight}px`,
            } as CSSProperties
          }
        >
          <Suspense
            fallback={
              <section className="preview-loading" role="status">
                <p>
                  {he
                    ? "טוען את תצוגת קופסת הקסם…"
                    : "Loading MagicBox preview…"}
                </p>
                <button onClick={onSkip}>
                  {he ? "דילוג להתאמה אישית" : "Skip preview"} ↓
                </button>
              </section>
            }
          >
            <MagicBoxPreview
              onSkip={onSkip}
              skipLabel={he ? "דילוג להתאמה אישית" : "Skip preview"}
              price={product.studio?.price}
            />
          </Suspense>
        </div>
      );
    default:
      return null;
  }
}
