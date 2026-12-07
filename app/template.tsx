// Re-mounted on every page change: the new page slides up and fades in (.page-enter in
// globals.css), except on the first load (components/PageEnter.tsx). Nothing moves with
// reduced motion.
import PageEnter from "@/components/PageEnter";

export default function Template({ children }: { children: React.ReactNode }) {
  return <PageEnter>{children}</PageEnter>;
}
