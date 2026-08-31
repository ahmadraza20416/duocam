/**
 * useGestureNav — swipe gesture → React Router navigation with cooldown.
 */
import { useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useGestureStore } from "../store/gestureStore";

const ROUTES = ["/", "/gallery", "/effects", "/settings"];
const COOLDOWN_MS = 800;

export function useGestureNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const lastNavRef = useRef(0);
  const swipeDirection = useGestureStore((s) => s.swipeDirection);
  const setSwipe = useGestureStore((s) => s.setSwipe);

  useEffect(() => {
    if (!swipeDirection) return;

    const now = Date.now();
    if (now - lastNavRef.current < COOLDOWN_MS) {
      setSwipe(null);
      return;
    }

    const currentIndex = ROUTES.indexOf(location.pathname);
    if (currentIndex === -1) {
      setSwipe(null);
      return;
    }

    let nextIndex: number;
    if (swipeDirection === "RIGHT") {
      nextIndex = (currentIndex + 1) % ROUTES.length;
    } else {
      nextIndex = (currentIndex - 1 + ROUTES.length) % ROUTES.length;
    }

    const nextRoute = ROUTES[nextIndex];
    if (nextRoute) {
      lastNavRef.current = now;
      navigate(nextRoute);
    }

    setSwipe(null);
  }, [swipeDirection, location.pathname, navigate, setSwipe]);
}
