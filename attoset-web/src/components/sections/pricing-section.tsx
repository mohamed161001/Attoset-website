"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Info,
  Minus,
  Plus,
} from "lucide-react";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";
import {
  platformPlans,
  platformLimitLabels,
  platformFeatureLabels,
  supportLabels,
  defaultPlatformId,
  seatTypes,
  maxSeats,
  showPrices,
  pricesProvisional,
  pricingMeetingMode,
  monthlyBillingAvailable,
  quoteEndpoint,
  quoteEmail,
  type BillingTerm,
  type PlatformPlan,
  type PlatformFeature,
  type PlatformLimit,
  type SupportItem,
} from "@/lib/content";
import { cn } from "@/lib/utils";

/** "$17", "$7.50", "$333.33", "$7,840": cents only when there are any. */
const money = (value: number) => {
  const n = Math.round(value * 100) / 100;
  return `$${n.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const plural = (n: number, name: string) =>
  `${n.toLocaleString("en-US")} ${name.toLowerCase()}${n === 1 ? "" : "s"}`;

/** One of the two things you pay for, numbered so the pairing reads at a glance. */
function StepHeading({
  step,
  title,
  note,
  aside,
  onTitleDoubleClick,
}: {
  step: number;
  title: string;
  note: string;
  aside?: React.ReactNode;
  onTitleDoubleClick?: () => void;
}) {
  return (
    <Reveal>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ink font-display text-[12px] font-bold text-white">
          {step}
        </span>
        <h2
          onDoubleClick={onTitleDoubleClick}
          className="font-display text-lg font-semibold text-ink"
        >
          {title}
        </h2>
        <span className="text-[13px] text-muted">{note}</span>
        {aside && <div className="ml-auto">{aside}</div>}
      </div>
    </Reveal>
  );
}

function Stepper({
  label,
  value,
  min,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  onChange: (n: number) => void;
}) {
  const clamp = (n: number) => Math.max(min, Math.min(maxSeats, Math.round(n)));
  const btn =
    "flex size-7 items-center justify-center rounded-md border border-line text-muted transition-colors hover:border-line-strong hover:text-ink";
  return (
    <div
      className="mt-auto flex items-center gap-1.5 pt-3"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={() => onChange(clamp(value - 1))}
        aria-label={`Fewer: ${label}`}
        className={btn}
      >
        <Minus className="size-3.5" strokeWidth={2} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        min={min}
        max={maxSeats}
        aria-label={label}
        onChange={(e) => onChange(clamp(Number(e.target.value) || 0))}
        className="w-12 rounded-md border border-line bg-transparent py-1 text-center font-display text-[14px] font-semibold text-ink [appearance:textfield] focus:border-line-strong focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => onChange(clamp(value + 1))}
        aria-label={`More: ${label}`}
        className={btn}
      >
        <Plus className="size-3.5" strokeWidth={2} />
      </button>
    </div>
  );
}

/** Values that read as a yes get the accent; plain figures stay ink. */
const HIGHLIGHT = /^(Included|Unlimited|Automated|Advanced)$/;

function CompareRow({
  label,
  info,
  value,
}: {
  label: string;
  info?: string;
  value: string | null;
}) {
  return (
    <div className="group/row relative flex items-center justify-between gap-3 border-b border-line py-1.5 last:border-b-0">
      <span className="flex items-center gap-1 text-muted">
        {label}
        {info && (
          <>
            <Info
              aria-hidden
              className="size-3 shrink-0 text-faint transition-colors group-hover/row:text-orange"
              strokeWidth={1.75}
            />
            <span
              role="tooltip"
              className="pointer-events-none absolute inset-x-0 bottom-full z-20 mb-1 rounded-lg bg-ink px-2.5 py-2 text-[11px] font-normal leading-snug text-white opacity-0 shadow-card transition-opacity group-hover/row:opacity-100"
            >
              {info}
            </span>
          </>
        )}
      </span>
      {value == null ? (
        <span className="text-faint">
          <span aria-hidden>–</span>
          <span className="sr-only">Not included</span>
        </span>
      ) : (
        <span
          className={cn(
            "whitespace-nowrap text-right",
            HIGHLIGHT.test(value)
              ? "font-semibold text-orange"
              : "font-medium text-ink",
          )}
        >
          {value}
        </span>
      )}
    </div>
  );
}

function CompareBlock({ plan }: { plan: PlatformPlan }) {
  return (
    <div className="mt-3 w-full text-[12px] leading-snug">
      <div className="border-b border-line">
        {(Object.keys(platformLimitLabels) as PlatformLimit[]).map((k) => (
          <CompareRow
            key={k}
            label={platformLimitLabels[k]}
            value={plan.limits[k]}
          />
        ))}
      </div>
      <p className="mt-3 mb-0.5 text-[11.5px] font-semibold text-ink">
        Advanced features
      </p>
      <div>
        {(Object.keys(platformFeatureLabels) as PlatformFeature[]).map((k) => (
          <CompareRow
            key={k}
            label={platformFeatureLabels[k].label}
            info={platformFeatureLabels[k].info}
            value={plan.features[k]}
          />
        ))}
      </div>
      <p className="mt-3 mb-0.5 border-t border-line pt-3 text-[11.5px] font-semibold text-ink">
        Support
      </p>
      <div>
        {(Object.keys(supportLabels) as SupportItem[]).map((k) => (
          <CompareRow
            key={k}
            label={supportLabels[k].label}
            info={supportLabels[k].info}
            value={plan.support[k]}
          />
        ))}
      </div>
    </div>
  );
}

type QuotePayload = {
  email: string;
  plan: string;
  term: BillingTerm;
  currency: string;
  /** Platform fee per month. */
  platform: number;
  /** Per month, platform plus paid seats. */
  total: number;
  /** Per year, platform plus paid seats. */
  totalYearly: number;
  seats: Record<string, number>;
  summary: string[];
  submittedAt: string;
};

/**
 * Email capture for a formal quote. Posts to the Attoset form when an endpoint
 * is configured; falls back to a prefilled mail so a request is never lost.
 */
function QuoteRequest({ build }: { build: (email: string) => QuotePayload }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  if (sent) {
    return (
      <p className="flex items-center gap-2 text-[13px] text-white/70">
        <Check className="size-4 shrink-0 text-orange" strokeWidth={2.5} />
        We&apos;ll send the official quote to {email}.
      </p>
    );
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = build(email);

    if (quoteEndpoint) {
      setBusy(true);
      try {
        const res = await fetch(quoteEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          setSent(true);
          return;
        }
      } catch {
        // fall through to mail so the request still reaches us
      } finally {
        setBusy(false);
      }
    }

    const body = [`Quote request from ${email}`, "", ...payload.summary].join(
      "\n",
    );
    window.location.href = `mailto:${quoteEmail}?subject=${encodeURIComponent(
      "Official quote request",
    )}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <form onSubmit={send} className="flex w-full flex-wrap gap-2 sm:w-auto">
      <label htmlFor="quote-email" className="sr-only">
        Email for an official quote
      </label>
      <div className="flex w-full flex-wrap gap-2 sm:w-auto">
        <input
          id="quote-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email for an official quote"
          className="h-9 min-w-[220px] flex-1 rounded-lg border border-white/20 bg-transparent px-3 text-[13.5px] text-white placeholder:text-white/35 focus:border-white/50 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="group inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-white/90 disabled:opacity-60"
        >
          {busy ? "Sending…" : "Request official quote"}
          {!busy && (
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          )}
        </button>
      </div>
    </form>
  );
}

function QuoteItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-1.5 text-[12px] text-white/60">{label}</p>
      <p className="font-display text-[14px] font-semibold text-white">
        {value}
      </p>
    </div>
  );
}

export function PricingSection() {
  const [planId, setPlanId] = useState(defaultPlatformId);
  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(seatTypes.map((s) => [s.id, s.defaultCount])),
  );
  const [term, setTerm] = useState<BillingTerm>("yearly");
  const [compare, setCompare] = useState(false);
  const [pricesHidden, setPricesHidden] = useState(pricingMeetingMode);

  const togglePrices = useCallback(() => {
    if (pricingMeetingMode) setPricesHidden((v) => !v);
  }, []);

  useEffect(() => {
    if (!pricingMeetingMode) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea")) return;
      if (e.key.toLowerCase() === "p") togglePrices();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [togglePrices]);

  const effectiveTerm: BillingTerm = monthlyBillingAvailable ? term : "yearly";
  const plan = platformPlans.find((p) => p.id === planId) ?? platformPlans[0];

  // Platform tiers are priced per year; seats per user per month.
  const platformYear = plan[effectiveTerm];
  const paid = seatTypes.filter((s) => !s.free);
  const free = seatTypes.filter((s) => s.free);
  const seatsMonth = paid.reduce(
    (sum, s) => sum + s[effectiveTerm] * counts[s.id],
    0,
  );
  const seatsYear = paid.reduce(
    (sum, s) => sum + s[effectiveTerm] * 12 * counts[s.id],
    0,
  );
  const masked = pricesHidden && plan.symbol !== "0";
  const shownMonth = (pricesHidden ? 0 : platformYear / 12) + seatsMonth;
  const shownYear = (pricesHidden ? 0 : platformYear) + seatsYear;
  const freeCount = free.reduce((n, s) => n + counts[s.id], 0);
  const people = seatTypes.reduce((n, s) => n + counts[s.id], 0);
  const peopleText = `${people.toLocaleString("en-US")} ${
    people === 1 ? "person" : "people"
  }`;

  const setCount = (id: string, n: number) =>
    setCounts((prev) => ({ ...prev, [id]: n }));

  const buildPayload = (email: string): QuotePayload => {
    const totalMonth = platformYear / 12 + seatsMonth;
    const totalYear = platformYear + seatsYear;
    return {
      email,
      plan: plan.name,
      term: effectiveTerm,
      currency: "USD",
      platform: Math.round((platformYear / 12) * 100) / 100,
      total: Math.round(totalMonth * 100) / 100,
      totalYearly: Math.round(totalYear * 100) / 100,
      seats: { ...counts },
      summary: [
        `${plan.name} platform: ${money(platformYear)} / year`,
        ...seatTypes.map(
          (s) =>
            `${plural(counts[s.id], s.name)}: ${
              s.free
                ? "free"
                : `${money(s[effectiveTerm] * 12 * counts[s.id])} / year`
            }`,
        ),
        `Total: ${money(totalMonth)} per month, ${money(totalYear)} per year, ${peopleText}`,
        `USD excluding VAT, ${effectiveTerm} rates`,
      ],
      submittedAt: new Date().toISOString(),
    };
  };

  return (
    <section className="pb-4">
      <Container className="max-w-5xl">
        <StepHeading
          step={1}
          title="Seats"
          note="How many people you need"
          aside={
            showPrices && monthlyBillingAvailable ? (
              <div className="flex rounded-full border border-line bg-white p-0.5 text-[12.5px]">
                {(["yearly", "monthly"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTerm(t)}
                    aria-pressed={term === t}
                    className={cn(
                      "rounded-full px-3 py-1 font-medium capitalize transition-colors",
                      term === t
                        ? "bg-ink text-white"
                        : "text-muted hover:text-ink",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            ) : null
          }
        />

        <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {seatTypes.map((seat, i) => (
            <Reveal key={seat.id} delay={i * 0.05}>
              <div className="flex h-full flex-col rounded-xl border border-line bg-white p-3.5">
                <h3 className="font-display text-[14px] font-semibold text-ink">
                  {seat.name}
                </h3>
                {seat.free ? (
                  <p className="mt-1.5 font-display text-[21px] font-bold leading-none tracking-display text-orange">
                    Free
                  </p>
                ) : (
                  showPrices && (
                    <>
                      <p className="mt-1.5 flex flex-wrap items-end gap-x-1.5">
                        <span className="font-display text-[21px] font-bold leading-none tracking-display text-ink">
                          {money(seat[effectiveTerm])}
                        </span>
                        <span className="text-[12.5px] text-faint">
                          / user / mo
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-faint">
                        {money(seat[effectiveTerm] * 12)} / user / yr
                      </p>
                    </>
                  )
                )}
                <p className="mt-1.5 text-[12px] leading-snug text-muted">
                  {seat.desc}
                </p>
                <Stepper
                  label={`${seat.name}s`}
                  value={counts[seat.id]}
                  min={seat.minCount}
                  onChange={(n) => setCount(seat.id, n)}
                />
              </div>
            </Reveal>
          ))}
        </div>

        <div className="mt-8">
          <StepHeading
            step={2}
            title="Platform"
            note="What platform tier you need"
            onTitleDoubleClick={togglePrices}
          />
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {platformPlans.map((p, i) => {
            const selected = p.id === plan.id;
            const year = p[effectiveTerm];
            return (
              <Reveal key={p.id} delay={i * 0.05}>
                <button
                  type="button"
                  onClick={() => setPlanId(p.id)}
                  aria-pressed={selected}
                  className={cn(
                    "flex h-full w-full flex-col rounded-xl border bg-white p-3.5 text-left transition-colors",
                    selected
                      ? "border-orange shadow-card"
                      : "border-line hover:border-line-strong",
                  )}
                >
                  <div className="flex w-full items-center gap-1.5">
                    <h3 className="font-display text-[14px] font-semibold text-ink">
                      {p.name}
                    </h3>
                    {p.badge && (
                      <span className="text-[10px] font-medium text-faint">
                        {p.badge}
                      </span>
                    )}
                    {selected && (
                      <Check
                        className="ml-auto size-3.5 shrink-0 text-orange"
                        strokeWidth={2.5}
                      />
                    )}
                  </div>

                  {showPrices &&
                    (pricesHidden ? (
                      <p className="mt-1.5 font-display text-[21px] font-bold leading-none tracking-display text-ink">
                        {p.symbol}
                      </p>
                    ) : (
                      <>
                        {/* Monthly leads, like the seat cards; rounded to the dollar. */}
                        <p className="mt-1.5 flex items-end gap-1.5">
                          <span className="font-display text-[21px] font-bold leading-none tracking-display text-ink">
                            {money(Math.round(year / 12))}
                          </span>
                          <span className="text-[12.5px] text-faint">/ mo</span>
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-faint">
                          {money(year)} / yr, billed yearly
                        </p>
                      </>
                    ))}

                  <p className="mt-1.5 line-clamp-2 min-h-[2lh] text-[12px] leading-snug text-muted">
                    {p.blurb}
                  </p>

                  {compare && <CompareBlock plan={p} />}
                </button>
              </Reveal>
            );
          })}
        </div>

        <Reveal>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13px] text-muted">
            <button
              type="button"
              onClick={() => setCompare((v) => !v)}
              aria-expanded={compare}
              className="inline-flex items-center gap-1 font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink"
            >
              {compare ? "Hide comparison" : "Compare plans"}
              <ChevronDown
                className={cn(
                  "size-3.5 transition-transform",
                  compare && "rotate-180",
                )}
              />
            </button>
          </div>
        </Reveal>

        {/* The quote: every seat plus the platform, live. */}
        {showPrices && (
          <Reveal delay={0.1}>
            <div
              id="quote"
              className="mt-6 scroll-mt-24 rounded-xl bg-ink px-5 py-5 text-white sm:px-6"
            >
              <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                {paid.map((s) => (
                  <QuoteItem
                    key={s.id}
                    label={`${s.name}s`}
                    value={`${counts[s.id].toLocaleString("en-US")} × ${money(
                      s[effectiveTerm],
                    )}`}
                  />
                ))}
                <QuoteItem
                  label="Visitors & external"
                  value={`${freeCount.toLocaleString("en-US")} × $0`}
                />
                <QuoteItem
                  label={`${plan.name} platform`}
                  value={pricesHidden ? plan.symbol : money(platformYear / 12)}
                />

                <div aria-live="polite" className="ml-auto text-right">
                  <p className="text-[12px] text-white/60">Per month</p>
                  <p className="font-display text-[30px] font-bold leading-none tracking-display">
                    {money(shownMonth)}
                    {masked && ` + ${plan.symbol}`}
                  </p>
                  <p className="mt-1.5 text-[12px] text-white/60">
                    {masked && "Seats "}
                    {money(shownYear)} per year · {peopleText}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-white/15 pt-4">
                <p className="text-[11.5px] leading-relaxed text-white/45">
                  Visitors and external seats are free.{" "}
                  {effectiveTerm === "yearly" ? "Yearly" : "Monthly"} rates, USD
                  excl. VAT
                  {pricesProvisional && ", provisional until February 2027"}.
                </p>
                <QuoteRequest build={buildPayload} />
              </div>
            </div>
          </Reveal>
        )}
      </Container>
    </section>
  );
}
