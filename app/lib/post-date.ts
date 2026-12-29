// The store's own day, so that the server and every browser write the same date.
const format = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "Asia/Manila" });

export const postDate = (iso: string) => format.format(new Date(iso));
