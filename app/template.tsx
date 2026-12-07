// Re-mounted on every page change: the new page slides up and fades in (.page-enter in
// globals.css; nothing moves with reduced motion).
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
