import { useLanguage } from "../../../context/LanguageContext";
import React, { useState, useEffect, useEffectEvent, useRef } from "react";



interface FeaturesCarouselProps {
  features: { title: string; content: string }[];
  onIndexChange?: (index: number) => void;
}

export const FeaturesCarousel: React.FC<FeaturesCarouselProps> = ({
  features,
  onIndexChange,
}) => {
  const { language, direction } = useLanguage();
  const he = language === "he";
  const [activeIndex, setActiveIndex] = useState(0);

  const [isPaused, setIsPaused] = useState(false);

  const [isInView, setIsInView] = useState(false);
  const carouselRef = useRef<HTMLDivElement>(null);

  // Sync internal state changes to parent
  const handleIndexChange = (index: number) => {
    setActiveIndex(index);
    if (onIndexChange) onIndexChange(index);
  };

  const handleNext = () => {
    const nextIndex = (activeIndex + 1) % features.length;
    handleIndexChange(nextIndex);
  };

  const handlePrev = () => {
    const prevIndex = (activeIndex - 1 + features.length) % features.length;
    handleIndexChange(prevIndex);
  };

  const changeIndexFromEffect = useEffectEvent(handleIndexChange);

  // Intersection Observer to handle visibility
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            changeIndexFromEffect(0); // Reset to beginning
          } else {
            setIsInView(false);
          }
        });
      },
      { threshold: 0.2 }, // Trigger when 20% visible
    );

    const carousel = carouselRef.current;
    if (carousel) observer.observe(carousel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isPaused && isInView) {
      const interval = setInterval(() => {
        const nextIndex = (activeIndex + 1) % features.length;
        changeIndexFromEffect(nextIndex);
      }, 5000); // 5 seconds

      return () => clearInterval(interval);
    }
  }, [activeIndex, features.length, isPaused, isInView]);

  return (
    <div className="features-carousel" ref={carouselRef} dir="ltr">
      <div
        className="carousel-slide-container"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {features.map((feature, idx) => (
          <div key={idx} className="carousel-item" dir={direction}>
            <h2>{feature.title}</h2>
            <p>{feature.content}</p>
          </div>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "row-reverse",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "2px",
          marginTop: "2rem",
        }}
      >
        <div className="carousel-controls">
          <button
            className="carousel-arrow"
            onClick={handlePrev}
            aria-label={he ? "לתכונה הקודמת" : "Previous feature"}
          >
            &larr;
          </button>
          <button
            className="carousel-arrow"
            onClick={handleNext}
            aria-label={he ? "לתכונה הבאה" : "Next feature"}
          >
            &rarr;
          </button>
        </div>

        <div className="carousel-indicators">
          {features.map((_, idx) => (
            <button
              key={idx}
              className={`carousel-dot ${idx === activeIndex ? "active" : ""}`}
              onClick={() => handleIndexChange(idx)}
              aria-label={
                he ? `מעבר לתכונה ${idx + 1}` : `Go to slide ${idx + 1}`
              }
            />
          ))}
          <button
            onClick={() => setIsPaused(!isPaused)}
            style={{
              background: "none",
              border: "none",
              color: "rgba(255, 255, 255, 0.5)",
              cursor: "pointer",
              fontSize: "1.2rem",
              marginLeft: "0.5rem",
              padding: 0,
              lineHeight: 1,
              display: "flex",
              alignItems: "center",
            }}
            aria-label={
              isPaused
                ? he
                  ? "המשך מעבר אוטומטי"
                  : "Resume auto-scroll"
                : he
                  ? "השהיית מעבר אוטומטי"
                  : "Pause auto-scroll"
            }
          >
            {isPaused ? "▶" : "⏸"}
          </button>
        </div>
      </div>
    </div>
  );
};
