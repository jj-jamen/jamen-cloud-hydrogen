import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { extname } from "node:path";
import test from "node:test";

// Resolve the app's extensionless sibling imports, as Vite does.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const sibling = /^\.\.?\//.test(specifier) && !extname(specifier);
    return nextResolve(sibling && context.parentURL?.includes("/app/") ? `${specifier}.ts` : specifier, context);
  },
});
const { inquiryMail, mailtoLink, readInquiry } = await import("../app/lib/inquiry.ts");
const { sendMail } = await import("../app/lib/send-mail.ts");

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}
const filled = { name: "Ana Cruz", email: "ana@example.com", need: "Custom sections" };

test("a name and an email address are enough", () => {
  const { errors, inquiry, trapped } = readInquiry(form(filled));
  assert.deepEqual(errors, {});
  assert.equal(trapped, false);
  assert.equal(inquiryMail(inquiry).text, "Name: Ana Cruz\nEmail: ana@example.com\nNeeds: Custom sections");
});

test("a missing name and a wrong email address are named", () => {
  assert.deepEqual(Object.keys(readInquiry(form({})).errors), ["name", "email"]);
  for (const email of ["ana", "ana@example", "a na@example.com", "a@b.com,c@d.com"]) {
    assert.ok(readInquiry(form({ ...filled, email })).errors.email, email);
  }
});

test("line breaks cannot add lines to the subject or the answers", () => {
  const { inquiry } = readInquiry(form({ ...filled, name: "Ana\r\nBcc: x@y.z", store: "a\nEmail: x@y.z" }));
  const mail = inquiryMail(inquiry);
  assert.equal(mail.subject, "Project inquiry from Ana Bcc: x@y.z: Custom sections");
  assert.match(mail.text, /^Store: a Email: x@y\.z$/m);
});

test("only answers the form offers are taken", () => {
  const { inquiry } = readInquiry(form({ ...filled, need: "Free work", who: "Hacker", budget: "Not sure", date: "soon" }));
  assert.deepEqual([inquiry.need, inquiry.who, inquiry.budget, inquiry.date], ["Not sure yet", "", "Not sure", ""]);
});

test("the starting point only counts for a store build", () => {
  const start = "I need a brand kit";
  assert.equal(readInquiry(form({ ...filled, start })).inquiry.start, "");
  assert.equal(readInquiry(form({ ...filled, need: "Store builds", start })).inquiry.start, start);
});

test("the message keeps its lines and has a limit", () => {
  const { inquiry } = readInquiry(form({ ...filled, message: " one\r\ntwo " }));
  assert.equal(inquiry.message, "one\ntwo");
  assert.equal(readInquiry(form({ ...filled, message: "x".repeat(9000) })).inquiry.message.length, 5000);
});

test("the hidden field gives programs away", () => {
  assert.equal(readInquiry(form({ ...filled, fax: "1" })).trapped, true);
});

test("the email link carries the message", () => {
  const link = new URL(mailtoLink("me@x.y", { subject: "A & B", text: "one\ntwo?" }));
  assert.equal(link.pathname, "me@x.y");
  assert.equal(link.searchParams.get("subject"), "A & B");
  assert.equal(link.searchParams.get("body"), "one\r\ntwo?");
});

function api(answers: Response[]) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const send = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    return answers.shift();
  }) as unknown as typeof fetch;
  return { calls, send };
}
const account = () => Response.json({ data: { mailboxes: [{ resourceId: "AC1", address: "hello@x.y" }] } });
const mail = { subject: "S", text: "T" };

test("the message goes out through the token's mailbox", async () => {
  const { calls, send } = api([account(), new Response(null, { status: 202 })]);
  await sendMail("secret", "me@x.y", mail, send);
  assert.equal(calls[1]?.url, "https://api.mail.hostinger.com/api/v1/mailboxes/AC1/send");
  assert.equal(new Headers(calls[1]?.init?.headers).get("Authorization"), "Bearer secret");
  assert.deepEqual(JSON.parse(String(calls[1]?.init?.body)), { to: ["me@x.y"], displayName: "Portfolio form", ...mail });
});

test("every way it can fail is an error, never a silent loss", async () => {
  await assert.rejects(sendMail(undefined, "me@x.y", mail, api([]).send), /not set/);
  await assert.rejects(sendMail("t", "me@x.y", mail, api([new Response(null, { status: 401 })]).send), /401/);
  await assert.rejects(sendMail("t", "me@x.y", mail, api([Response.json({ data: { mailboxes: [] } })]).send), /no mailbox/);
  await assert.rejects(sendMail("t", "me@x.y", mail, api([account(), new Response(null, { status: 429 })]).send), /429/);
});
