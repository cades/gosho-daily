"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Loads the page again when the reader comes back to it, such as from Telegram. */
export function RefreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () =>
      document.removeEventListener("visibilitychange", refreshWhenVisible);
  }, [router]);
  return null;
}
