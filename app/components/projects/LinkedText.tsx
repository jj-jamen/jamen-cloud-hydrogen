import { Fragment } from "react";

type LinkedTextProps = { children: string; person?: { name: string; href: string } };

/** Text in which every mention of a person links to them. */
export function LinkedText({ children, person }: LinkedTextProps) {
  if (!person) return children;
  return children.split(person.name).map((part, at) => (
    <Fragment key={at}>
      {at > 0 ? (
        <a className="jj-link" href={person.href} target="_blank" rel="noopener">
          {person.name}
          <span className="jj-hidden"> (opens in a new tab)</span>
        </a>
      ) : null}
      {part}
    </Fragment>
  ));
}
