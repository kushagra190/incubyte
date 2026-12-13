import { useEffect, useState } from "react";
import { posterPathForCategory } from "../utils/posters";

export default function PosterImage({
  event,
  alt,
  className,
  loading = "lazy",
  fetchPriority,
}) {
  const fallback = posterPathForCategory(event.category);
  const [src, setSrc] = useState(event.image_url || fallback);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(event.image_url || fallback);
    setFailed(false);
  }, [event.image_url, fallback]);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={`${alt} unavailable`}
        className={`flex items-center justify-center bg-surface-raised p-4 text-center text-sm text-content-secondary ${className ?? ""}`}
      >
        Poster unavailable
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      fetchPriority={fetchPriority}
      decoding="async"
      className={className}
      onError={() => {
        if (src !== fallback) {
          setSrc(fallback);
        } else {
          setFailed(true);
        }
      }}
    />
  );
}
