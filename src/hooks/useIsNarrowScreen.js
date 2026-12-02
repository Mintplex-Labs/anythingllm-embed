import { useEffect, useState } from "react";

const QUERY = "(max-width: 767px)";

/** True when the viewport is too narrow to show a docked sidebar. */
export default function useIsNarrowScreen() {
  const [isNarrow, setIsNarrow] = useState(
    () => window.matchMedia?.(QUERY).matches ?? false
  );

  useEffect(() => {
    const mql = window.matchMedia?.(QUERY);
    if (!mql) return;
    const onChange = (e) => setIsNarrow(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isNarrow;
}
