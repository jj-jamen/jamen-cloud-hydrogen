import { SERVICES } from "~/content/services";

type ServiceListProps = {
  /** The form these choices belong to, which is elsewhere on the page. */
  form: string;
  picked: string;
  onPick: (name: string) => void;
};

/** What I offer. It is also the form's first question: the open service is the one asked about. */
export function ServiceList({ form, picked, onPick }: ServiceListProps) {
  return (
    <fieldset className="jj-offer" id="offer">
      <legend className="jj-hidden">What do you need?</legend>
      {SERVICES.map((service, index) => (
        <div className="jj-offer__item" key={service.name}>
          <label>
            <input
              type="radio"
              name="need"
              value={service.name}
              form={form}
              checked={service.name === picked}
              onChange={() => onPick(service.name)}
              aria-describedby={`jj-offer-${index}`}
            />
            <span className="jj-offer__name">{service.name}</span>
            {service.price ? <span className="jj-offer__price">{service.price}</span> : null}
          </label>
          <div className="jj-offer__more" id={`jj-offer-${index}`}>
            <div>
              <p>{service.for}</p>
              {service.includes ? <p>{service.includes}</p> : null}
              {service.timeline ? <p className="jj-offer__time">{service.timeline}</p> : null}
              <a className="jj-offer__ask" href="#start">
                Ask about this
              </a>
            </div>
          </div>
        </div>
      ))}
    </fieldset>
  );
}
