import { Link, useSearchParams } from "react-router-dom";
import { NeedPicker, RecommendationList } from "../components/Matching";
import { Avatar, PageHeader } from "../components/ui";
import { NEED_META } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { Need, ProfileCard } from "../types";

const SIGNAL_LABEL: Record<string, string> = {
  can_help: "Offers help",
  same_city: "Same city",
  same_school: "Same school",
  target_school: "At your target school",
  interests: "Shared interests",
  housing_exp: "Found housing here",
  admin_exp: "Did the paperwork",
  same_origin: "Same home country",
  internship_exp: "Internship experience",
  community: "Accepted answers",
};

export default function People() {
  const [params, setParams] = useSearchParams();
  const needs = useApi<{ needs: Need[]; primary: string }>("/needs");
  const all = useApi<ProfileCard[]>("/profiles");
  const need = params.get("need") || needs.data?.primary;
  const weights = needs.data?.needs.find((n) => n.key === need)?.weights;

  return (
    <div>
      <PageHeader kicker="contextual matching" title="Find your people" emoji="🤝">
        Not the most popular profiles — the ones who can actually help with what you need right now.
      </PageHeader>

      {need && (
        <>
          <NeedPicker value={need} onChange={(n) => setParams({ need: n })} />
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_260px]">
            <RecommendationList need={need} cols={2} />
            {weights && (
              <aside className="card-flat self-start p-4">
                <div className="hand text-xl text-tomato">how we rank for {NEED_META[need]?.label.toLowerCase()}</div>
                <ul className="mt-3 space-y-2">
                  {Object.entries(weights)
                    .sort((a, b) => b[1] - a[1])
                    .map(([k, w]) => (
                      <li key={k} className="text-sm">
                        <div className="flex justify-between">
                          <span>{SIGNAL_LABEL[k] ?? k}</span>
                          <b>{Math.round(w * 100)}%</b>
                        </div>
                        <div className="mt-1 h-2.5 overflow-hidden rounded-full border-2 border-ink bg-paper">
                          <div className="h-full bg-sun" style={{ width: `${w * 100 * 2.4}%` }} />
                        </div>
                      </li>
                    ))}
                </ul>
                <p className="mt-3 text-xs text-ink-soft">The score is an explainable relevance score, not a probability.</p>
              </aside>
            )}
          </div>
        </>
      )}

      <section className="mt-16">
        <h2 className="mb-4 text-2xl font-extrabold">Everyone in the community</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {all.data?.map((p) => (
            <Link key={p.id} to={`/profile/${p.id}`} className="card-flat flex items-center gap-3 p-3 hover:bg-sun-soft">
              <Avatar profile={p} />
              <span className="min-w-0">
                <span className="block truncate font-bold">{p.full_name}</span>
                <span className="block truncate text-xs text-ink-soft">{p.headline}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
