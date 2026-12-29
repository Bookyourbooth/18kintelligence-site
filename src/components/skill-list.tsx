import type { ReactNode } from "react";
import { BuyButton } from "@/components/buy-button";
import { KitLink } from "@/components/kit-link";
import { CURRENCY, SKILLS, formatMoney, formatPrice, site, type Drop, type SkillId } from "@/content";

/** A drop with today's price: on pre-order, out now, or out but without its access link yet (not `ready`). */
export type DropToday = Drop & { amount: number; preorder: boolean; ready: boolean };

/** One pack: its name and what it is on the left, how to get it on the right. `id` is what links to this pack point at. */
function Row({ id, name, stamp, children, get, big }: { id?: string; name: string; stamp?: string; children: ReactNode; get: ReactNode; big?: boolean }) {
  return (
    <li id={id} className={big ? "sk-row big" : "sk-row"}>
      <div className="sk-what">
        <h4>
          {name}
          {stamp && (
            <span className="hallmark">
              <span>750</span>
              <span>{stamp}</span>
            </span>
          )}
        </h4>
        {children}
      </div>
      <div className="sk-get">{get}</div>
    </li>
  );
}

const Soon = () => <span className="sk-soon">Coming soon</span>;

/** What a closed heading says is inside it, e.g. "3 free, 1 coming soon". */
function inside(skill: SkillId, drops: DropToday[]): string {
  const free = site.freePacks.filter((p) => p.skill === skill).length;
  const mine = drops.filter((d) => d.skill === skill);
  const packs = site.products.filter((p) => p.skill === skill);
  const preorder = mine.filter((d) => d.ready && d.preorder).length;
  const buy = mine.filter((d) => d.ready && !d.preorder).length + packs.filter((p) => p.live).length;
  const soon = mine.filter((d) => !d.ready).length + packs.filter((p) => !p.live).length;
  if (!free && !preorder && !buy) return "Coming soon";
  return [free && `${free} free`, preorder && `${preorder} on pre-order`, buy && `${buy} to buy`, soon && `${soon} coming soon`].filter(Boolean).join(", ");
}

/**
 * What Kwame does, as four headings that each open to show their packs: free ones first, then what's for sale, then what's
 * on the way. Each pack says which heading it goes under in src/content.ts (`skill`). A link to a pack opens its heading
 * (components/open-on-hash).
 */
export function SkillList({ drops }: { drops: DropToday[] }) {
  return (
    <div className="skills">
      {SKILLS.map((s) => (
        // The browser can open one before React starts, when the address points inside it.
        <details className="skill" id={`learn-${s.id}`} key={s.id} suppressHydrationWarning>
          <summary>
            <h3>{s.name}</h3>
            <span className="sk-line">{s.line}</span>
            <span className="sk-inside">{inside(s.id, drops)}</span>
          </summary>
          <ul className="sk-rows">
            {site.freePacks
              .filter((p) => p.skill === s.id)
              .map((p) => (
                <Row
                  key={p.name}
                  name={p.name}
                  get={
                    p.href ? (
                      <a className="btn quiet" href={p.href} aria-label={`Get it free: ${p.name}`}>
                        Get it free
                      </a>
                    ) : (
                      <KitLink className="btn quiet" label={`Get it free: ${p.name}`}>
                        Get it free
                      </KitLink>
                    )
                  }
                >
                  <p>{p.line}</p>
                </Row>
              ))}
            {drops
              .filter((d) => d.skill === s.id)
              .map((d) => (
                <Row
                  key={d.slug}
                  id={d.slug}
                  name={d.name}
                  big={d.ready}
                  get={
                    d.ready ? (
                      <BuyButton
                        slug={d.slug}
                        name={d.name}
                        value={d.amount / 100}
                        currency={d.currency}
                        label={`${d.preorder ? "Pre-order" : "Buy"} for ${formatMoney(d.amount, d.currency)}`}
                      />
                    ) : (
                      <span className="sk-soon">Nearly ready</span>
                    )
                  }
                >
                  <p>{d.summary}</p>
                  {d.ready ? (
                    <p className="sk-terms">
                      {d.preorder
                        ? `${d.when}. ${formatMoney(d.preorderPrice, d.currency)} is a special pre-order price, and it goes up to ${formatMoney(d.fullPrice, d.currency)} that day. Pay by card through Stripe, and get a full refund any time until then. `
                        : "Out now. Pay by card through Stripe, and your access link comes by email straight after. "}
                      <a href="/refunds">Refunds</a>
                    </p>
                  ) : (
                    <p className="sk-terms">Join the waitlist and I&apos;ll email you the moment it&apos;s ready.</p>
                  )}
                </Row>
              ))}
            {site.products
              .filter((p) => p.skill === s.id)
              .map((p) => (
                <Row
                  key={p.slug}
                  id={p.slug}
                  name={p.name}
                  stamp={p.flagship ? "Flagship" : undefined}
                  big={p.live}
                  get={p.live ? <BuyButton slug={p.slug} name={p.name} value={p.price / 100} currency={CURRENCY} label={`Buy for ${formatPrice(p.price)}`} /> : <Soon />}
                >
                  <p>{p.summary}</p>
                  {p.live && p.points.length > 0 && (
                    <ul className="ticks">
                      {p.points.map((pt) => (
                        <li key={pt}>{pt}</li>
                      ))}
                    </ul>
                  )}
                </Row>
              ))}
          </ul>
        </details>
      ))}
    </div>
  );
}
