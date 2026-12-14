import { isTodo, type Copy } from "@/funnels";

/** Something Kwame still has to supply, shown so it can never pass for finished content. */
export function Gap({ children }: { children: React.ReactNode }) {
  return (
    <span className="gap">
      <b>To add</b> {children}
    </span>
  );
}

/** Copy from src/funnels.ts: the words themselves, or a Gap where they aren't written yet. */
export function CopyText({ c }: { c: Copy }) {
  return isTodo(c) ? <Gap>{c.todo}</Gap> : <>{c}</>;
}
