/**
 * "Skip to main content" — the first thing keyboard users reach, so they don't
 * have to tab through the whole header or sidebar on every page (WCAG 2.4.1).
 * Hidden until focused.
 */
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="fixed top-3 left-3 z-[100] -translate-y-20 rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg transition-transform focus:translate-y-0 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      Skip to main content
    </a>
  );
}
