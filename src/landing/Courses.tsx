import { ArrowRight, Clock, Layers } from "lucide-react";
import t from "./content.json";
import { COURSES } from "./data";
import { button } from "./ui";

export function Courses({ onBuy }: { onBuy: () => void }) {
  return (
    <section id="courses" className="scroll-mt-18 bg-background py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember-deep">
            {t.coursesSection.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            {t.coursesSection.heading}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            {t.coursesSection.intro}
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          {COURSES.map((c) => (
            <article
              key={c.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-soft transition-all duration-200 hover:-translate-y-1 hover:border-ember/50 sm:p-8"
            >
              <div>
                <div className="flex flex-wrap gap-2 text-xs font-medium">
                  <span className="rounded-full bg-ink px-3 py-1 font-semibold text-amber">
                    {c.tag}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-secondary-foreground">
                    <Clock
                      className="size-3.5 text-ember-deep"
                      aria-hidden="true"
                    />
                    {c.hours} hours
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-secondary-foreground">
                    <Layers
                      className="size-3.5 text-ember-deep"
                      aria-hidden="true"
                    />
                    {c.lessons} lessons
                  </span>
                </div>
                <h3 className="mt-5 font-display text-2xl font-bold tracking-tight text-foreground">
                  {c.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {c.description}
                </p>
              </div>
              <div className="mt-7 flex items-center justify-between border-t border-border pt-5">
                <span className="font-display text-xl font-bold text-foreground">
                  ${c.price}
                </span>
                <button
                  type="button"
                  onClick={onBuy}
                  className={button("ember", "sm")}
                >
                  Buy now
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
