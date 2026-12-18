"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AdminIcon } from "./admin-ui";

export function useAdminFeedback() {
  const [notice, setNotice] = useState<{
    message: string;
    error: boolean;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const notify = useCallback((message: string, error = false) => {
    if (timer.current) clearTimeout(timer.current);
    setNotice({ message, error });
    timer.current = setTimeout(() => setNotice(null), error ? 7000 : 4000);
  }, []);
  const feedback = notice && (
    <div
      className="cms-toast"
      role={notice.error ? "alert" : "status"}
      aria-live={notice.error ? "assertive" : "polite"}
    >
      <AdminIcon name={notice.error ? "alert" : "check"} />
      <span>{notice.message}</span>
      <button
        type="button"
        onClick={() => setNotice(null)}
        aria-label="Tutup pemberitahuan"
        className="-my-2 -mr-2 flex min-h-11 min-w-11 items-center justify-center rounded-lg text-xl hover:bg-white/5"
      >
        ×
      </button>
    </div>
  );
  return { notify, feedback };
}
