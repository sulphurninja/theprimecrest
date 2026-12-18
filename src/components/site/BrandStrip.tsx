export type FeaturedBrand = { name: string; logo?: string; url?: string };

/**
 * "Our Featured Brands": a slow, endless strip of brand logos above the footer.
 * Managed in Admin -> Settings. A brand with no logo shows its name in serif.
 * The list is drawn twice so the loop is seamless; hovering pauses it, and
 * reduced-motion visitors get a still, wrapped row instead.
 */
export function BrandStrip({ brands }: { brands: FeaturedBrand[] }) {
  const list = brands.filter((b) => b.name || b.logo);
  if (!list.length) return null;
  // Repeat short lists so one copy is wider than the screen.
  const copies = Math.max(1, Math.ceil(8 / list.length));
  const row = Array.from({ length: copies }, () => list).flat();
  const seconds = Math.max(24, row.length * 4);

  const item = (brand: FeaturedBrand, key: string, hidden = false) => {
    const content = brand.logo ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={brand.logo}
        alt={hidden ? "" : brand.name}
        loading="lazy"
        className="h-10 w-auto max-w-[170px] object-contain opacity-70 grayscale transition duration-300 group-hover/brand:opacity-100 group-hover/brand:grayscale-0 sm:h-12"
      />
    ) : (
      <span className="whitespace-nowrap font-display text-[1.35rem] font-semibold text-ink/70 transition-colors group-hover/brand:text-ink">
        {brand.name}
      </span>
    );
    return (
      <li key={key} className="group/brand flex shrink-0 items-center px-8 sm:px-11" aria-hidden={hidden || undefined}>
        {brand.url ? (
          <a
            href={brand.url}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={hidden ? -1 : undefined}
            className="flex items-center no-underline"
          >
            {content}
          </a>
        ) : (
          content
        )}
      </li>
    );
  };

  return (
    <section aria-label="Our featured brands" className="-mb-20 mt-20 border-t border-ink/10 bg-surface">
      <div className="mx-auto flex max-w-[1320px] items-center gap-4 px-4 pt-8 sm:px-6">
        <h2 className="shrink-0 font-display text-[1.5rem] font-semibold text-ink">Our Featured Brands</h2>
        <span className="h-px flex-1 bg-gold/60" aria-hidden />
      </div>
      <div className="brand-marquee relative overflow-hidden py-8">
        <ul
          className="brand-track flex w-max items-center"
          style={{ animationDuration: `${seconds}s` }}
        >
          {row.map((brand, i) => item(brand, `a-${i}`))}
          {row.map((brand, i) => item(brand, `b-${i}`, true))}
        </ul>
      </div>
    </section>
  );
}
