import { useEffect, useRef, useState } from "react";

/** Lazy loading: src ustawiany dopiero, gdy obraz zbliża się do viewportu. */
export default function LazyImage({ src, alt }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); io.disconnect(); }
    }, { rootMargin: "200px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`img-wrap ${loaded ? "loaded" : "skeleton"}`}>
      {visible && src && (
        <img src={src} alt={alt} loading="lazy" decoding="async" onLoad={() => setLoaded(true)} onError={() => setLoaded(true)} />
      )}
    </div>
  );
}
