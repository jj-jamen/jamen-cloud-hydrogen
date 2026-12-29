const API = "https://api.mail.hostinger.com/api/v1";
const PATIENCE_MS = 8000;

type Account = { data?: { mailboxes?: { resourceId: string }[] } };

/**
 * Sends a message from the mailbox the token opens, through Hostinger's mail API. Throws when it
 * cannot. The API has no reply-to address, so the visitor's one has to be in the text.
 */
export async function sendMail(
  token: string | undefined,
  to: string,
  mail: { subject: string; text: string },
  send: typeof fetch = fetch,
): Promise<void> {
  if (!token) throw new Error("HOSTINGER_MAIL_TOKEN is not set");
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };

  const account = await send(`${API}/me`, { headers, signal: AbortSignal.timeout(PATIENCE_MS) });
  if (!account.ok) throw new Error(`The mail API answered ${account.status} for the account`);
  const { data } = (await account.json()) as Account;
  const mailbox = data?.mailboxes?.[0];
  if (!mailbox) throw new Error("The mail token opens no mailbox");

  const sent = await send(`${API}/mailboxes/${encodeURIComponent(mailbox.resourceId)}/send`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ to: [to], displayName: "Portfolio form", ...mail }),
    signal: AbortSignal.timeout(PATIENCE_MS),
  });
  if (!sent.ok) throw new Error(`The mail API answered ${sent.status} for the message`);
}
