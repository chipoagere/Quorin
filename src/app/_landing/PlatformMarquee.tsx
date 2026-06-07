import { PLATFORM_LOGOS } from "./platform-logos";
import { BENCHLING, LABARCHIVES, type BrandMark } from "./brand-marks";

// One wall item: a 24x24 simple-icons glyph, a custom glyph + label, or a
// standalone wordmark (its own type already spells the name, so no label).
type Item =
  | { kind: "icon"; name: string; path: string }
  | { kind: "glyph"; name: string; mark: BrandMark }
  | { kind: "word"; name: string; mark: BrandMark };

// The electronic lab notebooks lead the wall — they're the core audience.
const ITEMS: Item[] = [
  { kind: "glyph", name: "Benchling", mark: BENCHLING },
  { kind: "word", name: "LabArchives", mark: LABARCHIVES },
  ...PLATFORM_LOGOS.map((l) => ({ kind: "icon" as const, name: l.name, path: l.path })),
];

// Split on parity so each row keeps a varied mix (and an ELN tool up front).
const ROW_A = ITEMS.filter((_, i) => i % 2 === 0);
const ROW_B = ITEMS.filter((_, i) => i % 2 === 1);

function BrandSvg({
  mark,
  name,
  className,
}: {
  mark: BrandMark;
  name: string;
  className: string;
}) {
  // Static, self-authored markup recoloured to currentColor (see brand-marks.ts).
  return (
    <svg
      viewBox={mark.viewBox}
      role="img"
      aria-label={name}
      className={className}
      dangerouslySetInnerHTML={{ __html: `<title>${name}</title>${mark.inner}` }}
    />
  );
}

function Chip({ item }: { item: Item }) {
  const label = (
    <span className="whitespace-nowrap text-[15px] font-medium tracking-tight">
      {item.name}
    </span>
  );
  return (
    <li className="shrink-0">
      <span
        title={item.name}
        className="flex items-center gap-2.5 px-7 text-muted opacity-60 transition duration-300 hover:text-fg hover:opacity-100"
      >
        {item.kind === "icon" && (
          <>
            <svg
              viewBox="0 0 24 24"
              role="img"
              aria-label={item.name}
              className="h-7 w-7 shrink-0 fill-current"
            >
              <title>{item.name}</title>
              <path d={item.path} />
            </svg>
            {label}
          </>
        )}
        {item.kind === "glyph" && (
          <>
            <BrandSvg
              mark={item.mark}
              name={item.name}
              className="h-7 w-auto shrink-0 fill-current"
            />
            {label}
          </>
        )}
        {item.kind === "word" && (
          <BrandSvg
            mark={item.mark}
            name={item.name}
            className="h-5 w-auto shrink-0 fill-current"
          />
        )}
      </span>
    </li>
  );
}

function Row({
  items,
  durSec,
  reverse,
}: {
  items: Item[];
  durSec: number;
  reverse?: boolean;
}) {
  return (
    <div className="q-marquee-row overflow-hidden">
      <ul
        className={`q-marquee items-center ${reverse ? "q-marquee--reverse" : ""}`}
        style={{ ["--marquee-dur" as string]: `${durSec}s` }}
      >
        {items.map((it) => (
          <Chip key={it.name} item={it} />
        ))}
        {/* Second copy completes the seamless -50% loop; hidden from a11y tree. */}
        {items.map((it) => (
          <Chip key={`${it.name}-dup`} item={it} />
        ))}
      </ul>
    </div>
  );
}

export function PlatformMarquee() {
  return (
    <section className="border-b border-border bg-surface py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-6">
        <p className="max-w-2xl text-[15px] leading-relaxed text-muted">
          Quorin's AI drafts the rules for any standard, so it watches the tools
          R&amp;D and engineering teams actually run, from electronic lab
          notebooks to scientific computing, ML, hardware design, and research
          data.
        </p>
      </div>

      {/* Edge fades dissolve the logos into the page as they scroll off. */}
      <div className="relative mt-8 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        <div className="space-y-3">
          <Row items={ROW_A} durSec={62} />
          <Row items={ROW_B} durSec={74} reverse />
        </div>
      </div>
    </section>
  );
}
