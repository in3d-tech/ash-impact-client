const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold cursor-pointer transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

const variants = {
  ember:
    "bg-ember-gradient text-ink-deep shadow-ember hover:brightness-105 hover:-translate-y-0.5 active:translate-y-0",
  secondary:
    "border border-ink-foreground/25 bg-ink-elevated/60 text-ink-foreground backdrop-blur-sm hover:bg-ink-elevated hover:border-ember/60 hover:-translate-y-0.5",
};

const sizes = {
  default: "h-10 px-5 py-2",
  sm: "h-9 rounded-lg px-3.5 text-xs",
  lg: "h-12 rounded-xl px-7 text-base",
};

export function button(
  variant: keyof typeof variants,
  size: keyof typeof sizes = "default",
  extra = "",
) {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}
