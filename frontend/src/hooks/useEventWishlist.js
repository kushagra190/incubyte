import { useCallback, useEffect, useState } from "react";
import api from "../api/client";
import { getApiErrorMessage } from "../utils/format";

export default function useEventWishlist(isAuthenticated) {
  const [wishlistIds, setWishlistIds] = useState(() => new Set());
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setWishlistIds(new Set());
      setError(null);
      return undefined;
    }

    let active = true;
    api.get("/wishlist")
      .then(({ data }) => {
        if (active) setWishlistIds(new Set(data.map((event) => event.id)));
      })
      .catch((requestError) => {
        if (active) {
          setError(getApiErrorMessage(requestError, "Could not load your wishlist"));
        }
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const toggleWishlist = useCallback(async (event) => {
    if (!isAuthenticated) return false;
    const saved = wishlistIds.has(event.id);
    setError(null);
    try {
      if (saved) {
        await api.delete(`/wishlist/${event.id}`);
        setWishlistIds((current) => {
          const next = new Set(current);
          next.delete(event.id);
          return next;
        });
      } else {
        await api.post(`/wishlist/${event.id}`);
        setWishlistIds((current) => new Set(current).add(event.id));
      }
      return true;
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Could not update your wishlist"));
      return false;
    }
  }, [isAuthenticated, wishlistIds]);

  return { wishlistIds, error, toggleWishlist };
}
