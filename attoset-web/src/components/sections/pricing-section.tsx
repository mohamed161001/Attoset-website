"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Info,
  Minus,
  Plus,
  X,
} from "lucide-react";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";
import {
  platformPlans,
  platformLimitLabels,
  platformFeatureLabels,
  coreFeatures,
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
const HIGHLIGHT = /^(Included|Unlimited|Automated|Advanced|Premium)$/;

/** Marks something not shipped yet, next to its name. */
function SoonTag() {
  return (
    <span className="rounded-full bg-warm px-1.5 py-px text-[9.5px] font-medium leading-tight text-muted ring-1 ring-inset ring-line">
      Soon
    </span>
  );
}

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
      <span className="flex min-w-0 items-center gap-1 text-muted">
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
        Core features
      </p>
      <div className="border-b border-line">
        {coreFeatures.map((f) => (
          <CompareRow
            key={f.label}
            label={f.label}
            info={f.info}
            value={f.values?.[plan.id] ?? "Included"}
          />
        ))}
      </div>
      <p className="mt-3 mb-0.5 text-[11.5px] font-semibold text-ink">
        Advanced features
      </p>
      <div>
        {(Object.keys(platformFeatureLabels) as PlatformFeature[])
          .filter((k) => !platformFeatureLabels[k].soon)
          .map((k) => (
            <CompareRow
              key={k}
              label={platformFeatureLabels[k].label}
              info={platformFeatureLabels[k].info}
              value={plan.features[k]}
            />
          ))}
      </div>
      <p className="mt-2 mb-0.5 text-[11px] font-medium text-muted">
        Coming soon
      </p>
      <div>
        {(Object.keys(platformFeatureLabels) as PlatformFeature[])
          .filter((k) => platformFeatureLabels[k].soon)
          .map((k) => (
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

/** Matches the team-size choices in the Attoset "Leads" table. */
const TEAM_SIZES = ["1–10", "11–50", "51–200", "200+"] as const;

const teamSizeFor = (people: number) =>
  people <= 10 ? "1–10" : people <= 50 ? "11–50" : people <= 200 ? "51–200" : "200+";

/** What the buyer tells us about themselves in the second step. */
type QuoteDetails = {
  email: string;
  name: string;
  company: string;
  jobTitle: string;
  teamSize: string;
  addOns: string[];
  notes: string;
};

type QuotePayload = QuoteDetails & {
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
  /** Honeypot: real visitors never fill it. */
  website: string;
};

/** One add-on the buyer can ask for, with its reminder text and any listed price. */
type AddOnOption = { label: string; info?: string; price?: string; soon?: boolean };

const field =
  "h-10 w-full rounded-lg border border-line bg-white px-3 text-[14px] text-ink placeholder:text-faint focus:border-ink focus:outline-none";

/**
 * The quote panel shows one button. It opens a form window that asks who the
 * buyer is and which add-ons they want. Posts to the Attoset form; falls back
 * to a prefilled mail so a request is never lost.
 */
function QuoteRequest({
  build,
  addOns,
  defaultTeamSize,
  planName,
  totalText,
}: {
  build: (details: QuoteDetails) => QuotePayload;
  /** Add-ons the selected tier can buy; empty hides the group. */
  addOns: AddOnOption[];
  defaultTeamSize: string;
  planName: string;
  /** e.g. "$650 / mo · $7,800 / yr · 60 people" */
  totalText: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [teamSize, setTeamSize] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const open = () => dialog.current?.showModal();
  const close = () => dialog.current?.close();

  const toggle = (label: string) =>
    setPicked((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label],
    );
  // Only add-ons the current tier offers, in case the tier changed meanwhile.
  const chosen = picked.filter((l) => addOns.some((a) => a.label === l));

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...build({
        email,
        name,
        company,
        jobTitle,
        teamSize: teamSize ?? defaultTeamSize,
        addOns: chosen,
        notes,
      }),
      website,
    };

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

    const body = [
      `Quote request from ${name} (${email}), ${company}`,
      "",
      ...payload.summary,
    ].join("\n");
    window.location.assign(
      `mailto:${quoteEmail}?subject=${encodeURIComponent(
        "Official quote request",
      )}&body=${encodeURIComponent(body)}`,
    );
    setSent(true);
  };

  const label = "mb-1.5 block text-[12.5px] font-medium text-ink";
  const optional = <span className="font-normal text-faint">(optional)</span>;

  return (
    <>
      {sent ? (
        <p className="flex items-center gap-2 text-[13px] text-white/70">
          <Check className="size-4 shrink-0 text-orange" strokeWidth={2.5} />
          Quote requested. We&apos;ll email {email}.
        </p>
      ) : (
        <button
          type="button"
          onClick={open}
          className="group inline-flex h-10 items-center gap-1.5 rounded-lg bg-white px-5 text-[13.5px] font-semibold text-ink transition-colors hover:bg-white/90"
        >
          Request official quote
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </button>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="quote-title"
        onClick={(e) => {
          // A click on the dimmed backdrop lands on the dialog itself.
          if (e.target === e.currentTarget) close();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100%-2rem))] overflow-y-auto rounded-2xl bg-white p-0 text-ink shadow-card backdrop:bg-ink/50 backdrop:backdrop-blur-[2px]"
      >
        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="quote-title"
                className="font-display text-xl font-semibold tracking-display"
              >
                {sent ? "Quote requested" : "Request an official quote"}
              </h2>
              <p className="mt-1 text-[13.5px] text-muted">
                {planName} platform · {totalText}
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="-mr-2 -mt-1 flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-warm hover:text-ink"
            >
              <X className="size-4.5" strokeWidth={1.75} />
            </button>
          </div>

          {sent ? (
            <div className="mt-6">
              <p className="flex items-start gap-2 text-[14.5px] leading-relaxed text-ink-soft">
                <Check
                  className="mt-0.5 size-4.5 shrink-0 text-orange"
                  strokeWidth={2.5}
                />
                Thanks{name ? `, ${name.split(" ")[0]}` : ""}. We&apos;ll send
                your official quote to {email}.
              </p>
              <button
                type="button"
                onClick={close}
                className="mt-6 inline-flex h-10 items-center rounded-lg bg-ink px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-ink/90"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={send} className="mt-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="quote-email" className={label}>
                    Work email
                  </label>
                  <input
                    id="quote-email"
                    type="email"
                    required
                    autoFocus
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={field}
                  />
                </div>
                <div>
                  <label htmlFor="quote-name" className={label}>
                    Name
                  </label>
                  <input
                    id="quote-name"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={field}
                  />
                </div>
                <div>
                  <label htmlFor="quote-company" className={label}>
                    Company
                  </label>
                  <input
                    id="quote-company"
                    required
                    autoComplete="organization"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className={field}
                  />
                </div>
                <div>
                  <label htmlFor="quote-job" className={label}>
                    Job title {optional}
                  </label>
                  <input
                    id="quote-job"
                    autoComplete="organization-title"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className={field}
                  />
                </div>
                <div>
                  <label htmlFor="quote-size" className={label}>
                    Company size
                  </label>
                  <select
                    id="quote-size"
                    value={teamSize ?? defaultTeamSize}
                    onChange={(e) => setTeamSize(e.target.value)}
                    className={field}
                  >
                    {TEAM_SIZES.map((t) => (
                      <option key={t} value={t}>
                        {t} people
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {addOns.length > 0 && (
                <fieldset className="mt-5">
                  <legend className={label}>
                    Add-ons you&apos;re interested in {optional}
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {addOns.map((a) => {
                      const on = chosen.includes(a.label);
                      return (
                        <label
                          key={a.label}
                          className={cn(
                            "flex cursor-pointer gap-2.5 rounded-xl border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange/40",
                            on
                              ? "border-ink bg-warm"
                              : "border-line hover:border-line-strong",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => toggle(a.label)}
                            className="sr-only"
                          />
                          <span
                            aria-hidden
                            className={cn(
                              "mt-px flex size-4 shrink-0 items-center justify-center rounded border transition-colors",
                              on
                                ? "border-ink bg-ink text-white"
                                : "border-line-strong bg-white",
                            )}
                          >
                            {on && <Check className="size-3" strokeWidth={3} />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className="flex items-center gap-1.5 text-[13.5px] font-medium text-ink">
                                {a.label}
                                {a.soon && <SoonTag />}
                              </span>
                              {a.price && (
                                <span className="shrink-0 text-[12px] font-medium text-muted">
                                  {a.price}
                                </span>
                              )}
                            </span>
                            {a.info && (
                              <span className="mt-1 block text-[12px] leading-snug text-muted">
                                {/* The Soon tag already says it. */}
                                {a.soon
                                  ? a.info.replace(/^Coming soon\.\s*/, "")
                                  : a.info}
                              </span>
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              <div className="mt-5">
                <label htmlFor="quote-notes" className={label}>
                  Anything else? {optional}
                </label>
                <textarea
                  id="quote-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Timeline, number of data set tables, where you'd host on-premise…"
                  className="w-full rounded-lg border border-line bg-white px-3 py-2 text-[14px] text-ink placeholder:text-faint focus:border-ink focus:outline-none"
                />
              </div>

              {/* Honeypot: hidden from people, filled by bots. */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="hidden"
              />

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[12px] text-faint">
                  No commitment. We&apos;ll email you a formal quote.
                </p>
                <button
                  type="submit"
                  disabled={busy}
                  className="group inline-flex h-10 items-center gap-1.5 rounded-lg bg-orange px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-orange/90 disabled:opacity-60"
                >
                  {busy ? "Sending…" : "Send quote request"}
                  {!busy && (
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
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

  // Anything the tier sells as an add-on (priced or quoted) can be requested.
  const isAddOn = (v: string | null) => !!v && /^(Add-on|\$)/.test(v);
  // "Add-on · $10k / yr" → "$10k / yr"; a bare "Add-on" has no listed price.
  const priceOf = (v: string) =>
    v === "Add-on" ? undefined : v.replace(/^Add-on · /, "");
  const addOns: AddOnOption[] = [
    ...(Object.keys(platformFeatureLabels) as PlatformFeature[])
      .filter((k) => isAddOn(plan.features[k]))
      .map((k) => ({
        ...platformFeatureLabels[k],
        price: priceOf(plan.features[k]!),
      })),
    ...(Object.keys(supportLabels) as SupportItem[])
      .filter((k) => isAddOn(plan.support[k]))
      .map((k) => ({ ...supportLabels[k], price: priceOf(plan.support[k]!) })),
  ];

  const buildPayload = (details: QuoteDetails): QuotePayload => {
    const totalMonth = platformYear / 12 + seatsMonth;
    const totalYear = platformYear + seatsYear;
    return {
      ...details,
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
        ...(details.addOns.length
          ? ["", `Add-ons requested: ${details.addOns.join(", ")}`]
          : []),
        ...(details.notes.trim() ? ["", `Notes: ${details.notes.trim()}`] : []),
      ],
      submittedAt: new Date().toISOString(),
      website: "",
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
                <QuoteRequest
                  build={buildPayload}
                  addOns={addOns}
                  defaultTeamSize={teamSizeFor(people)}
                  planName={plan.name}
                  totalText={`${money(shownMonth)} / mo · ${money(shownYear)} / yr · ${peopleText}`}
                />
              </div>
            </div>
          </Reveal>
        )}
      </Container>
    </section>
  );
}
