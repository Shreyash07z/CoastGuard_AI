import { useEffect, useState } from "react";
import { demo } from "./demo";
const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export async function api(path, options) {
  if (!BASE) return demo(path, options);
  const res = await fetch(BASE + path, options).catch(() => {
    throw new Error(
      "Cannot reach the server. Check that the backend is running.",
    );
  });
  const data = await res.json().catch(() => null);
  if (!res.ok)
    throw new Error(
      typeof data?.detail === "string"
        ? data.detail
        : `Request failed (${res.status}).`,
    );
  return data;
}

export function useApi(path, version = 0) {
  const [state, set] = useState({ data: null, error: "" });
  useEffect(() => {
    let live = true;
    set((s) => ({ ...s, error: "" }));
    api(path)
      .then((data) => live && set({ data, error: "" }))
      .catch((e) => live && set({ data: null, error: e.message }));
    return () => {
      live = false;
    };
  }, [path, version]);
  return state;
}

export const level = (score) =>
  score < 25 ? "low" : score < 50 ? "medium" : score < 75 ? "high" : "critical";
export const COLORS = {
  low: "#4f7d5c",
  medium: "#b98a1f",
  high: "#c2602f",
  critical: "#9e2b2b",
};
export const nice = (s) => s.replaceAll("_", " ");
