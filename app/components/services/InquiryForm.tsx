import { type ReactNode, useEffect, useRef } from "react";
import { Form, Link, useNavigation } from "react-router";

import { EMAIL } from "~/content/home";
import { BUDGET_CHOICES, SERVICES, START_CHOICES, STORE_BUILD, WHO_CHOICES } from "~/content/services";
import { type Inquiry, type InquiryErrors, LIMITS, TRAP_FIELD } from "~/lib/inquiry";

/** What the page answers after the form is sent. */
export type InquiryResult =
  | { sent: true; name: string }
  | { sent: false; inquiry: Inquiry; errors: InquiryErrors; mailto?: string };

type FieldProps = { id: string; label: string; wide?: boolean; error?: string; children: ReactNode };

function Field({ id, label, wide, error, children }: FieldProps) {
  return (
    <div className={wide ? "jj-field jj-field--wide" : "jj-field"}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <p className="jj-field__error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

type ChoiceProps = { id: string; name: string; choices: readonly string[]; value?: string };

function Choice({ id, name, choices, value }: ChoiceProps) {
  return (
    <select id={id} name={name} defaultValue={value ?? ""}>
      <option value="">Choose one</option>
      {choices.map((choice) => (
        <option key={choice}>{choice}</option>
      ))}
    </select>
  );
}

type InquiryFormProps = { id: string; path: string; picked: string; result?: InquiryResult };

export function InquiryForm({ id, path, picked, result }: InquiryFormProps) {
  const sending = useNavigation().formAction?.startsWith(path) ?? false;
  const answer = useRef<HTMLDivElement>(null);
  const service = SERVICES.find((each) => each.name === picked);

  // Brings the answer to the reader, wherever the button was.
  useEffect(() => {
    if (result) answer.current?.focus();
  }, [result]);

  if (result?.sent) {
    return (
      <div className="jj-answer" ref={answer} tabIndex={-1} role="status">
        <h2 className="jj-title-l">Thanks, {result.name}. I’ve got your details.</h2>
        <p>I’ll reply within one business day with next steps.</p>
        <Link className="jj-link" to={path} preventScrollReset>
          Send another message
        </Link>
      </div>
    );
  }

  const filled = result?.inquiry;
  const errors = result?.errors ?? {};
  const invalid = (field: keyof InquiryErrors) =>
    errors[field] ? { "aria-invalid": true, "aria-describedby": `${id}-${field}-error` } : {};

  return (
    <>
      <h2 className="jj-title-l">Start a project</h2>
      <p className="jj-inquiry__intro">Tell me a bit about what you need. It takes about 2 minutes.</p>

      <p className="jj-inquiry__about">
        <span className="jj-inquiry__picked" key={picked}>
          <span>Service</span>
          <strong>{picked}</strong>
          {service?.price ? <span>{service.price}</span> : null}
        </span>
        <a className="jj-link" href="#offer">
          Change
        </a>
      </p>

      {result ? (
        <div className="jj-answer jj-answer--problem" ref={answer} tabIndex={-1} role="alert">
          {result.mailto ? (
            <>
              <p>
                Your message could not be sent from here, and nothing you wrote is lost. Send it from your own
                email instead:
              </p>
              <a className="jj-button" href={result.mailto}>
                Open it as an email
              </a>
              <p>
                Or write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
              </p>
            </>
          ) : (
            <p>Check the marked fields, then send it again.</p>
          )}
        </div>
      ) : null}

      <Form method="post" action={path} id={id} className="jj-form" preventScrollReset>
        <Field id={`${id}-name`} label="Name (required)" error={errors.name}>
          <input
            id={`${id}-name`}
            name="name"
            autoComplete="name"
            required
            maxLength={LIMITS.name}
            defaultValue={filled?.name}
            {...invalid("name")}
          />
        </Field>
        <Field id={`${id}-email`} label="Email (required)" error={errors.email}>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={LIMITS.email}
            defaultValue={filled?.email}
            {...invalid("email")}
          />
        </Field>
        <Field id={`${id}-store`} label="Store URL, if you have one" wide>
          <input
            id={`${id}-store`}
            name="store"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={LIMITS.store}
            defaultValue={filled?.store}
          />
        </Field>
        {picked === STORE_BUILD ? (
          <>
            <Field id={`${id}-start`} label="Where are you starting from?" wide>
              <Choice id={`${id}-start`} name="start" choices={START_CHOICES} value={filled?.start} />
            </Field>
            <Field id={`${id}-likes`} label="Links to 1 or 2 stores you like" wide>
              <input
                id={`${id}-likes`}
                name="likes"
                autoCapitalize="off"
                spellCheck={false}
                maxLength={LIMITS.likes}
                defaultValue={filled?.likes}
              />
            </Field>
          </>
        ) : null}
        <Field id={`${id}-who`} label="I am a">
          <Choice id={`${id}-who`} name="who" choices={WHO_CHOICES} value={filled?.who} />
        </Field>
        <Field id={`${id}-budget`} label="Budget range">
          <Choice id={`${id}-budget`} name="budget" choices={BUDGET_CHOICES} value={filled?.budget} />
        </Field>
        <Field id={`${id}-date`} label="Ideal launch date" wide>
          <input id={`${id}-date`} name="date" type="date" defaultValue={filled?.date} />
        </Field>
        <Field id={`${id}-message`} label="Anything else I should know?" wide>
          <textarea
            id={`${id}-message`}
            name="message"
            rows={5}
            maxLength={LIMITS.message}
            defaultValue={filled?.message}
          />
        </Field>
        <div className="jj-form__trap" aria-hidden="true">
          <label htmlFor={`${id}-trap`}>Leave this empty</label>
          <input id={`${id}-trap`} name={TRAP_FIELD} tabIndex={-1} autoComplete="off" />
        </div>
        <div className="jj-form__send">
          <button type="submit" className="jj-button" disabled={sending}>
            {sending ? "Sending" : "Send project details"}
          </button>
          <p>
            Or email me at <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </p>
        </div>
      </Form>
    </>
  );
}
