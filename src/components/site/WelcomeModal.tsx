"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Wordmark } from "@/components/site/Logo";
import { NewsletterForm } from "@/components/site/NewsletterForm";
import { NEW_YEAR, seasonEndLocal } from "@/components/site/NewYear";
import { NewYearGreeting } from "@/components/site/NewYearClient";
import type { MagazineIssue } from "@/lib/magazines";

const SHOW_AFTER_MS = 7000;
const GREETING_AFTER_MS = 4000;
const PREVIEW_AFTER_MS = 1200;

/**
 * The once-a-session newsletter popup. Through 7 January 2027 (`newYear`, checked again against the
 * visitor's local date) it is the New Year greeting instead (no signup), and comes up
 * sooner. Add ?welcome to any page address to show it again (for previews).
 */
export function WelcomeModal({ latest, newYear = false }: { latest?: MagazineIssue; newYear?: boolean }) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [greeting, setGreeting] = useState(false);

  useEffect(() => {
    const preview = new URLSearchParams(window.location.search).has("welcome");
    if (!preview && sessionStorage.getItem("welcome-shown")) return;
    const season = newYear && Date.now() < seasonEndLocal();
    const t = setTimeout(
      () => {
        setGreeting(season);
        setOpen(true);
        sessionStorage.setItem("welcome-shown", "1");
      },
      preview ? PREVIEW_AFTER_MS : season ? GREETING_AFTER_MS : SHOW_AFTER_MS,
    );
    return () => clearTimeout(t);
  }, [newYear]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onEsc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onEsc);
      document.body.style.overflow = "";
    };
  }, [open]);

  function close() {
    setLeaving(true);
    setTimeout(() => {
      setOpen(false);
      setLeaving(false);
    }, 250);
  }

  if (!open) return null;

  if (greeting) {
    return (
      <div
        className={`fixed inset-0 z-[90] flex items-end justify-center p-4 sm:items-center transition-opacity duration-250 ${
          leaving ? "opacity-0" : "opacity-100"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={`Happy New Year ${NEW_YEAR} from PrimeCrest`}
      >
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={close} aria-hidden="true" />
        <div
          className={`relative w-full max-w-[500px] overflow-hidden bg-brand shadow-2xl transition-all duration-300 ${
            leaving ? "translate-y-3 opacity-0" : "animate-scale"
          }`}
        >
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/30 text-gold-soft transition-colors hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
          <NewYearGreeting />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-[90] flex items-end justify-center p-4 sm:items-center transition-opacity duration-250 ${
        leaving ? "opacity-0" : "opacity-100"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Newsletter invitation"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={close}
        aria-hidden="true"
      />

      {/* Card */}
      <div
        className={`relative grid w-full max-w-[760px] grid-cols-1 overflow-hidden bg-surface shadow-2xl transition-all duration-300 ${latest ? "sm:grid-cols-[250px_1fr]" : "max-w-[480px]"} ${
          leaving ? "translate-y-3 opacity-0" : "animate-scale"
        }`}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center text-muted transition-colors hover:text-ink"
        >
          <X className="h-5 w-5" />
        </button>

        {/* This month's cover */}
        {latest ? (
        <div className="hidden flex-col items-center justify-center gap-4 bg-brand px-8 py-10 sm:flex">
          <p className="label !tracking-[0.24em] text-gold-soft">This month&apos;s cover</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={latest.cover}
            alt={`PrimeCrest magazine cover: ${latest.name}`}
            className="w-full max-w-[170px] shadow-[0_24px_48px_-16px_rgba(0,0,0,0.8)]"
          />
          <p className="text-center font-display text-[1rem] font-semibold text-white">{latest.name}</p>
        </div>
        ) : null}

        <div className="px-7 py-9 sm:px-9">
          <Wordmark name="PrimeCrest" className="text-[1.4rem]" href={null} />
          <p className="label mt-6 !tracking-[0.24em] text-accent">The PrimeCrest Briefing</p>
          <h2 className="display-caps mt-3 text-[1.9rem] leading-[1.02]">
            Business intelligence, every morning
          </h2>
          <p className="mt-4 text-[0.95rem] leading-relaxed text-ink-soft">
            Each weekday morning, the leaders, companies and ideas moving global business, edited
            into one concise email. Free, and you can unsubscribe at any time.
          </p>
          <div className="mt-6">
            <NewsletterForm />
          </div>
          <button
            type="button"
            onClick={close}
            className="read-more mt-6 text-muted hover:text-ink"
          >
            Not now, continue reading
          </button>
        </div>
      </div>
    </div>
  );
}
