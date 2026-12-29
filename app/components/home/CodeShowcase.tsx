import { useRef, useState, type KeyboardEvent } from "react";

import { CODE_TABS } from "~/content/home";
import { highlight } from "~/lib/highlight";

import { BundleDemo } from "./BundleDemo";

const TABS = CODE_TABS.map((tab) => ({ ...tab, lines: highlight(tab.code) }));

export function CodeShowcase() {
  const [active, setActive] = useState(0);
  const [demo, setDemo] = useState(false);
  const [picked, setPicked] = useState<readonly string[]>([]);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const demoButton = useRef<HTMLButtonElement>(null);

  const onKeyDown = (event: KeyboardEvent) => {
    const last = TABS.length - 1;
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  const closeDemo = () => {
    setDemo(false);
    demoButton.current?.focus({ preventScroll: true });
  };

  return (
    <div className="jj-code">
      <div className="jj-code__head">
        <h2 className="jj-title-m">Your idea. Working code.</h2>
        <button
          ref={demoButton}
          type="button"
          className="jj-button"
          aria-expanded={demo}
          aria-controls={demo ? "jj-demo" : undefined}
          onClick={() => (demo ? closeDemo() : setDemo(true))}
        >
          <span className="jj-button__light" aria-hidden="true" />
          {demo ? "Hide live demo" : "Show live demo"}
          <span className="jj-button__count" aria-hidden="true">
            {picked.length}
          </span>
        </button>
      </div>

      <div className="jj-code__frame">
        <div className="jj-code__tabs" role="tablist" aria-label="Files of the bundle builder" onKeyDown={onKeyDown}>
          {TABS.map((tab, index) => (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`jj-tab-${tab.id}`}
              aria-selected={index === active}
              aria-controls={`jj-panel-${tab.id}`}
              tabIndex={index === active ? 0 : -1}
              onClick={() => setActive(index)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {TABS.map((tab, index) => (
          <div
            key={tab.id}
            id={`jj-panel-${tab.id}`}
            className="jj-code__panel"
            role="tabpanel"
            aria-labelledby={`jj-tab-${tab.id}`}
            tabIndex={0}
            hidden={index !== active}
          >
            <p className="jj-code__file">{tab.file}</p>
            <pre>
              <code>
                {tab.lines.map((line, number) => (
                  <span key={number} className="jj-code__line">
                    <span>
                      {line.map((token, at) =>
                        token.kind ? (
                          <span key={at} className={`jj-token-${token.kind}`}>
                            {token.text}
                          </span>
                        ) : (
                          token.text
                        ),
                      )}
                      {"\n"}
                    </span>
                  </span>
                ))}
              </code>
            </pre>
          </div>
        ))}
      </div>

      {demo ? <BundleDemo picked={picked} onPick={setPicked} onClose={closeDemo} /> : null}
    </div>
  );
}
