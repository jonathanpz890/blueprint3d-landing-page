import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { MagicBoxScene } from "./MagicBoxScene";
import { FeaturesCarousel } from "./FeaturesCarousel";
import { PRODUCT_FEATURES } from "./productFeatures";
import { sections as sectionsEn, sectionsHe, featuresHe } from "./content";
import { useLanguage } from "../../../context/LanguageContext";
import "./magic-box-preview.css";

interface Props {
  onSkip: () => void;
  skipLabel: string;
  price?: string;
}
class PreviewBoundary extends Component<
  { children: ReactNode; onSkip: () => void; he: boolean },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="magic-preview-error">
        <p>
          {this.props.he
            ? "לא ניתן לטעון את התצוגה המקדימה."
            : "The preview could not be loaded."}
        </p>
        <button onClick={this.props.onSkip}>
          {this.props.he ? "המשך להתאמה אישית" : "Continue to customization"} ↓
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}

/** The original product-shop story, with its own isolated snap-scroll container. */
export default function MagicBoxPreview({ onSkip, skipLabel, price }: Props) {
  const { language } = useLanguage();
  const he = language === "he";
  const sections = he ? sectionsHe : sectionsEn;
  const root = useRef<HTMLElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const [currentSection, setSection] = useState(0);
  const [activeFeatureIndex, setFeature] = useState(0);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => setVisible(entries.some((e) => e.isIntersecting)),
      { rootMargin: "100px" },
    );
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  const colors = {
    primary: "#9ca3af",
    secondary: "#ffffff",
    accent: "#8b5cf6",
    accentEnabled: true,
  };
  return (
    <section
      ref={root}
      className="magic-box-preview"
      aria-label={he ? "תצוגה מקדימה של קופסת הקסם" : "MagicBox preview"}
      dir="ltr"
      data-section={currentSection}
    >
      <PreviewBoundary onSkip={onSkip} he={he}>
        <div className="visual-layer">
          {visible && (
            <MagicBoxScene
              currentSection={currentSection}
              customColors={colors}
              isCustomOpen
              activeFeatureIndex={activeFeatureIndex}
            />
          )}
        </div>
        <div
          className="content-layer snap-container"
          ref={scroll}
          tabIndex={0}
          aria-label={
            he ? "פרקי הסיפור של קופסת הקסם" : "MagicBox story sections"
          }
          onScroll={(e) => {
            const element = e.currentTarget;
            setSection(
              Math.min(
                sections.length - 1,
                Math.round(element.scrollTop / element.clientHeight),
              ),
            );
          }}
        >
          {sections.map((section, index) => {
            const even = index % 2 === 0;
            return (
              <section
                className="snap-section"
                key={section.id}
                aria-label={section.title}
                style={{
                  alignItems: index === 0 ? "flex-start" : "center",
                  paddingTop:
                    index === 0 ? "calc(var(--header-height) + 4rem)" : 0,
                }}
              >
                <div
                  className="container"
                  style={{
                    display: "flex",
                    justifyContent: even ? "flex-start" : "flex-end",
                    paddingLeft: "var(--spacing-sm)",
                    paddingRight: "var(--spacing-sm)",
                    pointerEvents: "none",
                  }}
                >
                  <div
                    className="section-content"
                    dir={he ? "rtl" : "ltr"}
                    style={{
                      maxWidth: 500,
                      textAlign: he ? "right" : even ? "left" : "right",
                      pointerEvents: "auto",
                    }}
                  >
                    {index === 1 ? (
                      <FeaturesCarousel
                        features={
                          (he ? featuresHe : PRODUCT_FEATURES)["magic-box"]
                        }
                        onIndexChange={setFeature}
                      />
                    ) : (
                      <>
                        <h2>{section.title}</h2>
                        <p>{section.content}</p>
                        {index === 0 && price && (
                          <div className="price-tag">{price}</div>
                        )}
                      </>
                    )}
                    {index === sections.length - 1 && (
                      <button className="preview-continue" onClick={onSkip}>
                        {he ? "בחרו את הצבעים שלכם" : "Choose your colors"} ↓
                      </button>
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
        <div className="preview-scroll-hint" aria-hidden="true">
          {currentSection === sections.length - 1
            ? he
              ? "גללו להתאמה אישית ↓"
              : "Scroll to customize ↓"
            : he
              ? "גללו להמשך הסיור ↓"
              : "Scroll to explore ↓"}
        </div>
        <button className="skip-preview" onClick={onSkip}>
          {skipLabel} ↓
        </button>
      </PreviewBoundary>
    </section>
  );
}
