"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiFailure } from "@/lib/api";
import type { RoomView } from "@/lib/types";

type State =
  | { status: "loading" }
  | { status: "ready"; view: RoomView }
  | { status: "error"; message: string; httpStatus: number };

/** Loads the room and keeps it fresh while the tab is visible. */
export function useRoom(code: string, pollMs = 15000) {
  const [state, setState] = useState<State>({ status: "loading" });
  const alive = useRef(true);

  const reload = useCallback(async () => {
    try {
      const view = await api<RoomView>(`/api/rooms/${code}`);
      if (alive.current) setState({ status: "ready", view });
    } catch (e) {
      const err = e as ApiFailure;
      if (!alive.current) return;
      setState((prev) =>
        // Keep showing the room if a background refresh fails.
        prev.status === "ready" && err.status !== 404 ? prev : { status: "error", message: err.message, httpStatus: err.status ?? 0 },
      );
    }
  }, [code]);

  useEffect(() => {
    alive.current = true;
    const first = window.setTimeout(() => void reload(), 0);
    const t = window.setInterval(() => {
      if (!document.hidden) void reload();
    }, pollMs);
    const onFocus = () => void reload();
    window.addEventListener("focus", onFocus);
    return () => {
      alive.current = false;
      window.clearTimeout(first);
      window.clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [reload, pollMs]);

  const setView = useCallback((view: RoomView) => setState({ status: "ready", view }), []);

  return { state, reload, setView };
}
