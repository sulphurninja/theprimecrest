"use client";

import { useEffect, useState } from "react";
import { api } from "@/components/admin/api";
import { AdminLoader, useToast } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/MediaPicker";

type Brand = { name: string; logo: string; url: string };

type Settings = {
  siteName: string;
  tagline: string;
  description: string;
  issueLabel: string;
  ticker: string;
  magazineLink: string;
  magazineCover: string;
  magazinePdf: string;
  contactEmail: string;
  advertiseEmail: string;
  footerBlurb: string;
  copyright: string;
  featuredBrands?: Brand[];
  socials: {
    twitter: string;
    instagram: string;
    linkedin: string;
    facebook: string;
    youtube: string;
  };
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast, element } = useToast();

  useEffect(() => {
    api<{ settings: Settings }>("/api/admin/settings").then((d) => setSettings(d.settings));
  }, []);

  async function save() {
    if (!settings) return;
    setBusy(true);
    try {
      await api("/api/admin/settings", { method: "PUT", body: JSON.stringify(settings) });
      toast("Settings saved.");
    } finally {
      setBusy(false);
    }
  }

  if (!settings) return <AdminLoader />;

  const set = (patch: Partial<Settings>) => setSettings({ ...settings, ...patch });
  const brands = settings.featuredBrands || [];

  return (
    <div>
      {element}
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="headline text-[1.9rem]">Settings</h1>
          <p className="mt-1 font-sans text-[0.875rem] text-muted">
            The identity and plumbing of the journal.
          </p>
        </div>
        <button type="button" onClick={save} disabled={busy} className="btn-primary disabled:opacity-60">
          {busy ? "Saving…" : "Save settings"}
        </button>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 border border-rule bg-white p-6">
          <h2 className="section-title">Identity</h2>
          <label>
            <span className="admin-label">Publication name</span>
            <input
              value={settings.siteName}
              onChange={(e) => set({ siteName: e.target.value })}
              className="admin-input"
            />
          </label>
          <label>
            <span className="admin-label">Tagline</span>
            <input
              value={settings.tagline}
              onChange={(e) => set({ tagline: e.target.value })}
              className="admin-input"
            />
          </label>
          <label>
            <span className="admin-label">Description (SEO)</span>
            <textarea
              value={settings.description}
              onChange={(e) => set({ description: e.target.value })}
              rows={3}
              className="admin-input resize-none"
            />
          </label>
          <label>
            <span className="admin-label">Breaking ticker (leave empty to hide)</span>
            <input
              value={settings.ticker}
              onChange={(e) => set({ ticker: e.target.value })}
              placeholder="A short line pinned above the masthead"
              className="admin-input"
            />
          </label>
          <label>
            <span className="admin-label">Digital Magazine link (Folio URL)</span>
            <input
              value={settings.magazineLink || ""}
              onChange={(e) => set({ magazineLink: e.target.value })}
              placeholder="https://folio.yoursite.com/m/issue-slug"
              className="admin-input"
            />
          </label>
          <label>
            <span className="admin-label">Magazine cover image URL</span>
            <input
              value={settings.magazineCover || ""}
              onChange={(e) => set({ magazineCover: e.target.value })}
              placeholder="https://res.cloudinary.com/... (portrait magazine cover)"
              className="admin-input"
            />
          </label>
          <label>
            <span className="admin-label">Magazine PDF download URL</span>
            <input
              value={settings.magazinePdf || ""}
              onChange={(e) => set({ magazinePdf: e.target.value })}
              placeholder="https://res.cloudinary.com/.../magazine.pdf"
              className="admin-input"
            />
          </label>
        </section>

        <section className="space-y-4 border border-rule bg-white p-6">
          <h2 className="section-title">Contact & footer</h2>
          <label>
            <span className="admin-label">Editorial email</span>
            <input
              value={settings.contactEmail}
              onChange={(e) => set({ contactEmail: e.target.value })}
              className="admin-input"
            />
          </label>
          <label>
            <span className="admin-label">Advertising email</span>
            <input
              value={settings.advertiseEmail}
              onChange={(e) => set({ advertiseEmail: e.target.value })}
              className="admin-input"
            />
          </label>
          <label>
            <span className="admin-label">Footer blurb</span>
            <textarea
              value={settings.footerBlurb}
              onChange={(e) => set({ footerBlurb: e.target.value })}
              rows={3}
              className="admin-input resize-none"
            />
          </label>
          <label>
            <span className="admin-label">Copyright holder</span>
            <input
              value={settings.copyright}
              onChange={(e) => set({ copyright: e.target.value })}
              className="admin-input"
            />
          </label>
        </section>

        <section className="space-y-4 border border-rule bg-white p-6 lg:col-span-2">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="section-title">Our Featured Brands</h2>
              <p className="mt-1 font-sans text-[0.78rem] text-muted">
                The moving strip of brand logos above the footer, in this order. Use logos with a
                transparent or white background. A brand without a logo shows its name.
              </p>
            </div>
            <button
              type="button"
              onClick={() => set({ featuredBrands: [...brands, { name: "", logo: "", url: "" }] })}
              className="btn-outline !px-3 !py-1.5"
            >
              Add brand
            </button>
          </div>
          {brands.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {brands.map((brand, index) => {
                const update = (patch: Partial<Brand>) =>
                  set({ featuredBrands: brands.map((b, i) => (i === index ? { ...b, ...patch } : b)) });
                const move = (to: number) => {
                  const next = [...brands];
                  next.splice(to, 0, next.splice(index, 1)[0]);
                  set({ featuredBrands: next });
                };
                return (
                  <div key={index} className="space-y-3 border border-rule bg-paper-2 p-4">
                    <div className="flex items-center gap-2">
                      <span className="w-6 font-sans text-[0.78rem] font-semibold tabular-nums text-muted">
                        {index + 1}
                      </span>
                      <input
                        value={brand.name}
                        onChange={(e) => update({ name: e.target.value })}
                        placeholder="Brand name"
                        className="admin-input flex-1"
                      />
                    </div>
                    <ImageField label="Logo" value={brand.logo} onChange={(url) => update({ logo: url })} />
                    <input
                      value={brand.url}
                      onChange={(e) => update({ url: e.target.value })}
                      placeholder="Link (optional), https://"
                      className="admin-input"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => move(index - 1)}
                        disabled={index === 0}
                        className="btn-outline !px-2.5 !py-1 disabled:opacity-30"
                        aria-label="Move earlier"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index + 1)}
                        disabled={index === brands.length - 1}
                        className="btn-outline !px-2.5 !py-1 disabled:opacity-30"
                        aria-label="Move later"
                      >
                        →
                      </button>
                      <button
                        type="button"
                        onClick={() => set({ featuredBrands: brands.filter((_, i) => i !== index) })}
                        className="ml-auto font-sans text-[0.78rem] font-medium text-accent hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="font-sans text-[0.82rem] text-muted">
              No brands yet. The strip stays hidden until you add one.
            </p>
          )}
        </section>

        <section className="space-y-4 border border-rule bg-white p-6 lg:col-span-2">
          <h2 className="section-title">Social profiles</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(["twitter", "instagram", "linkedin", "facebook", "youtube"] as const).map((key) => (
              <label key={key}>
                <span className="admin-label capitalize">{key}</span>
                <input
                  value={settings.socials?.[key] || ""}
                  onChange={(e) =>
                    set({ socials: { ...settings.socials, [key]: e.target.value } })
                  }
                  placeholder="https://"
                  className="admin-input"
                />
              </label>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
