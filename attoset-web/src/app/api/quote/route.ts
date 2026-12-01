import { NextResponse } from "next/server";
import { COLUMNS, EMAIL_RE, TEAM_SIZES, clean, submitLead } from "@/lib/attoset-leads";

/**
 * Pricing quote form → a record in the Attoset "Leads" table.
 *
 * Name, company, job title and team size go into their own columns. The
 * configured quote, the add-ons asked for and any notes go into Message.
 */

type Body = {
  email?: string;
  name?: string;
  company?: string;
  jobTitle?: string;
  teamSize?: string;
  summary?: unknown;
  website?: string; // honeypot: real visitors never fill this
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;

  if (clean(body.website, 200)) return NextResponse.json({ ok: true });

  const email = clean(body.email, 254);
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  const summary = Array.isArray(body.summary)
    ? body.summary.slice(0, 30).map((line) => clean(line, 1000))
    : [];
  const message = ["Official quote request from the pricing page", "", ...summary].join("\n");

  const values: [string, unknown][] = [
    // Name is required on the form; the email stands in if it's ever missing.
    [COLUMNS.name, clean(body.name, 160) || email],
    [COLUMNS.email, email],
    [COLUMNS.company, clean(body.company, 120) || null],
    [COLUMNS.jobTitle, clean(body.jobTitle, 120) || null],
    [COLUMNS.message, message.slice(0, 5000)],
  ];
  const teamSizeId = TEAM_SIZES[clean(body.teamSize, 20)];
  if (teamSizeId) values.push([COLUMNS.teamSize, teamSizeId]);

  try {
    await submitLead(values);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[quote] submit to Attoset failed", err);
    return NextResponse.json({ ok: false, error: "upstream" }, { status: 502 });
  }
}
