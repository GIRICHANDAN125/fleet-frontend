import { useEffect, useRef, useState } from "react";

function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function Reveal({
  children,
  delayMs = 0,
  className = "",
  as = "div",
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(
    () =>
      prefersReducedMotion() ||
      typeof IntersectionObserver === "undefined"
  );

  useEffect(() => {
    if (visible || !ref.current) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [visible]);

  const Tag = as;
  return (
    <Tag
      ref={ref}
      style={
        delayMs && !prefersReducedMotion()
          ? { transitionDelay: `${delayMs}ms` }
          : undefined
      }
      className={`reveal-section ${visible ? "is-visible" : ""} ${className}`}
    >
      {children}
    </Tag>
  );
}
