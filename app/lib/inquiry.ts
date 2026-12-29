import { BUDGET_CHOICES, NOT_SURE, SERVICES, START_CHOICES, STORE_BUILD, WHO_CHOICES } from "../content/services";

/** The most characters a field takes, in the form and on the server. */
export const LIMITS = { name: 100, email: 200, store: 300, likes: 500, message: 5000 } as const;
/** People never see this field. Programs that fill in every field do. */
export const TRAP_FIELD = "fax";

export type Inquiry = {
  need: string;
  name: string;
  email: string;
  store: string;
  who: string;
  budget: string;
  date: string;
  start: string;
  likes: string;
  message: string;
};
export type InquiryErrors = Partial<Record<"name" | "email", string>>;

const oneLine = (text: string) => text.replace(/\p{Cc}+/gu, " ").trim();

/** Reads the form as it was sent, which may be by something other than the page. */
export function readInquiry(form: FormData): { inquiry: Inquiry; errors: InquiryErrors; trapped: boolean } {
  const field = (name: string) => String(form.get(name) ?? "");
  const line = (name: keyof typeof LIMITS) => oneLine(field(name)).slice(0, LIMITS[name]);
  const choice = (name: string, choices: readonly string[], otherwise = "") =>
    choices.find((each) => each === field(name)) ?? otherwise;

  const need = choice("need", SERVICES.map((service) => service.name), NOT_SURE);
  const inquiry: Inquiry = {
    need,
    name: line("name"),
    email: line("email"),
    store: line("store"),
    who: choice("who", WHO_CHOICES),
    budget: choice("budget", BUDGET_CHOICES),
    date: /^\d{4}-\d{2}-\d{2}$/.test(field("date")) ? field("date") : "",
    start: need === STORE_BUILD ? choice("start", START_CHOICES) : "",
    likes: need === STORE_BUILD ? line("likes") : "",
    message: field("message").replace(/\r\n?/g, "\n").trim().slice(0, LIMITS.message),
  };

  const errors: InquiryErrors = {};
  if (!inquiry.name) errors.name = "Fill in your name.";
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(inquiry.email)) {
    errors.email = "Fill in an email address I can reply to, such as name@example.com.";
  }
  return { inquiry, errors, trapped: field(TRAP_FIELD) !== "" };
}

/** The email it becomes. Empty answers are left out. */
export function inquiryMail(inquiry: Inquiry): { subject: string; text: string } {
  const answers: [string, string][] = [
    ["Name", inquiry.name],
    ["Email", inquiry.email],
    ["Needs", inquiry.need],
    ["Store", inquiry.store],
    ["I am a", inquiry.who],
    ["Budget", inquiry.budget],
    ["Ideal launch date", inquiry.date],
    ["Starting from", inquiry.start],
    ["Stores I like", inquiry.likes],
  ];
  const lines = answers.filter(([, answer]) => answer).map(([label, answer]) => `${label}: ${answer}`);
  return {
    subject: `Project inquiry from ${inquiry.name}: ${inquiry.need}`,
    text: [lines.join("\n"), inquiry.message].filter(Boolean).join("\n\n"),
  };
}

/** Opens the same message in the visitor's own email app, for when the form cannot send it. */
export function mailtoLink(to: string, { subject, text }: { subject: string; text: string }): string {
  // Email apps cut very long addresses off.
  const body = text.length > 1500 ? `${text.slice(0, 1500)}…` : text;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, "\r\n"))}`;
}
