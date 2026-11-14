"use client";
import { useCallback, useEffect, useState } from "react";

const KEY = "acm.solved";

function read(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function useSolved() {
  const [solved, setSolved] = useState<Set<string>>(new Set());
  useEffect(() => {
    setSolved(new Set(read()));
    const onStorage = () => setSolved(new Set(read()));
    window.addEventListener("storage", onStorage);
    window.addEventListener("acm-progress", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("acm-progress", onStorage);
    };
  }, []);
  const markSolved = useCallback((id: string) => {
    const next = new Set(read());
    next.add(id);
    try {
      localStorage.setItem(KEY, JSON.stringify([...next]));
    } catch {}
    setSolved(next);
    window.dispatchEvent(new Event("acm-progress"));
  }, []);
  return { solved, markSolved };
}

export const draftKey = (id: string) => `acm.code.${id}`;
export function loadDraft(id: string): string | null {
  try {
    return localStorage.getItem(draftKey(id));
  } catch {
    return null;
  }
}
export function saveDraft(id: string, code: string) {
  try {
    localStorage.setItem(draftKey(id), code);
  } catch {}
}
export function clearDraft(id: string) {
  try {
    localStorage.removeItem(draftKey(id));
  } catch {}
}

export interface OrgStatus {
  connected: boolean;
  username?: string;
  orgType?: string;
  host?: string;
}

export function useOrg() {
  const [org, setOrg] = useState<OrgStatus | null>(null);
  const refresh = useCallback(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then(setOrg)
      .catch(() => setOrg({ connected: false }));
  }, []);
  useEffect(refresh, [refresh]);
  return { org, refresh, setOrg };
}
