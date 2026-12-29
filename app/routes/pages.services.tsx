import { withStorefrontRateLimit } from "@shopify/hydrogen";
import { useEffect, useState } from "react";
import { data } from "react-router";

import { SplitPage, splitPageLinks } from "~/components/home/SplitPage";
import { InquiryForm, type InquiryResult } from "~/components/services/InquiryForm";
import { ServiceList } from "~/components/services/ServiceList";
import { EMAIL, LIVE_SITE, SERVICES_PATH } from "~/content/home";
import { NEXT_STEPS, NOT_SURE, QUESTIONS } from "~/content/services";
import { envContext } from "~/lib/env";
import { loadFooterPosts } from "~/lib/footer-posts";
import { inquiryMail, mailtoLink, readInquiry } from "~/lib/inquiry";
import { sendMail } from "~/lib/send-mail";

import type { Route } from "./+types/pages.services";

const HEADLINE = ["Work with me"];
const TITLE = "Shopify Developer for Stores, Themes and Apps | JJ Jamen";
const DESCRIPTION =
  "Shopify store builds, custom theme sections and apps from a former Shopify Technical Merchant Specialist. Fixed quotes, clear timelines, and work for merchants and agencies.";
const FORM = "jj-inquiry";

// This page brings its own header and footer, so the root leaves the store ones out.
export const handle = { ownChrome: true };

export const links: Route.LinksFunction = () => splitPageLinks;

export const meta: Route.MetaFunction = () => [
  { title: TITLE },
  { name: "description", content: DESCRIPTION },
  { property: "og:title", content: TITLE },
  { property: "og:description", content: DESCRIPTION },
  { property: "og:type", content: "website" },
  { tagName: "link", rel: "canonical", href: `${LIVE_SITE}${SERVICES_PATH}` },
];

export const loader = withStorefrontRateLimit(async ({ context }: Route.LoaderArgs) => ({
  posts: await loadFooterPosts(context),
}));

export async function action({ request, context }: Route.ActionArgs) {
  const { inquiry, errors, trapped } = readInquiry(await request.formData());
  if (Object.keys(errors).length > 0) {
    return data<InquiryResult>({ sent: false, inquiry, errors }, { status: 400 });
  }
  const mail = inquiryMail(inquiry);
  try {
    if (!trapped) await sendMail(context.get(envContext).HOSTINGER_MAIL_TOKEN, EMAIL, mail);
    return data<InquiryResult>({ sent: true, name: inquiry.name });
  } catch (error) {
    console.error("The inquiry form could not send:", error);
    return data<InquiryResult>(
      { sent: false, inquiry, errors, mailto: mailtoLink(EMAIL, mail) },
      { status: 502 },
    );
  }
}

/** Without a connection there is no answer. The page then keeps what was written, as for any failure. */
export async function clientAction({ request, serverAction }: Route.ClientActionArgs) {
  const written = request.clone();
  try {
    return await serverAction();
  } catch (error) {
    console.error(error);
    const { inquiry } = readInquiry(await written.formData());
    // An error status, so that React Router does not load the page's data again, which would fail too.
    return data<InquiryResult>(
      { sent: false, inquiry, errors: {}, mailto: mailtoLink(EMAIL, inquiryMail(inquiry)) },
      { status: 503 },
    );
  }
}

export default function Services({ loaderData, actionData }: Route.ComponentProps) {
  const [picked, setPicked] = useState(
    actionData && !actionData.sent ? actionData.inquiry.need : NOT_SURE,
  );

  // A choice made before the page was ready, or put back by the browser.
  useEffect(() => {
    const choice = document.querySelector<HTMLInputElement>('.jj-offer input[name="need"]:checked');
    if (choice) setPicked(choice.value);
  }, []);

  const offer = (
    <>
      <p className="jj-hero__tagline">Pick the one that fits, or tell me what you need.</p>
      <ServiceList form={FORM} picked={picked} onPick={setPicked} />
    </>
  );

  return (
    <SplitPage headline={HEADLINE} hero={offer} posts={loaderData.posts}>
      <section className="jj-section jj-inquiry" id="start" aria-label="Start a project">
        <InquiryForm id={FORM} path={SERVICES_PATH} picked={picked} result={actionData} />
      </section>

      <section className="jj-section jj-section--ruled" aria-labelledby="jj-next-title">
        <h2 id="jj-next-title" className="jj-title-l">
          What happens next
        </h2>
        <ol className="jj-steps" role="list">
          {NEXT_STEPS.map((step) => (
            <li key={step.title}>
              <h3 className="jj-title-s">{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="jj-section jj-section--ruled" aria-labelledby="jj-questions-title">
        <h2 id="jj-questions-title" className="jj-title-l">
          Questions
        </h2>
        <div className="jj-questions">
          {QUESTIONS.map(({ question, answer }) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </SplitPage>
  );
}
