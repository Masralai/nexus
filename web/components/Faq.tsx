"use client";

import { useId, useState } from "react";
import { FAQ } from "@/lib/content";

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();

  return (
    <section id="faq" className="section zone-light relative bg-[var(--surface)]">
      <div className="container-x">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div className="lg:sticky lg:top-[calc(var(--nav-h)+3rem)] lg:self-start">
            <p className="eyebrow mb-4 flex items-center gap-3">
              <span className="inline-block h-px w-8 bg-[var(--saffron)]" aria-hidden="true" />
              Questions
            </p>
            <h2 className="display display-lg">
              <span className="mask">
                <span className="mask-inner block">Plain</span>
              </span>
              <span className="mask">
                <span className="mask-inner block">answers.</span>
              </span>
            </h2>
            <p className="lede mt-5 max-w-[34ch]">
              If something here is still unclear, open an issue. The source is the
              documentation.
            </p>
          </div>

          <div>
            {FAQ.map((item, i) => {
              const isOpen = open === i;
              const panelId = `${baseId}-panel-${i}`;
              const btnId = `${baseId}-btn-${i}`;
              return (
                <div key={item.q} className="faq-item" data-open={isOpen}>
                  <h3>
                    <button
                      type="button"
                      id={btnId}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpen(isOpen ? null : i)}
                      className="faq-trigger"
                    >
                      <span className="flex items-baseline gap-4">
                        <span className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.2em] text-[var(--ink-faint)]">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[16px] font-medium text-[var(--ink-strong)] sm:text-[17px]">
                          {item.q}
                        </span>
                      </span>
                      <span className="faq-plus text-[var(--ink-muted)]" aria-hidden="true" />
                    </button>
                  </h3>
                  <div
                    className="faq-body"
                    id={panelId}
                    role="region"
                    aria-labelledby={btnId}
                  >
                    <div>
                      <p className="faq-answer">{item.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
