import { useSearchParams } from "react-router-dom";
import { NeedPicker, RecommendationList } from "../components/Matching";
import { PageHeader } from "../components/ui";
import { t } from "../lib/i18n";
import { NEED_META } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { Need } from "../types";

const SIGNAL_LABEL: Record<string, string> = {
  quest_xp: "XP from completed quests (full weight at 100 XP)",
  same_city: "Lives in the same city",
  same_school: "Same school",
  target_school: "At the school you're aiming for",
  interests: "Shared interests",
  housing_exp: "Already found housing here",
  admin_exp: "Already did the paperwork",
  same_origin: "Same home country",
  internship_exp: "Internship experience",
  community: "Accepted answers on the forum",
};

export default function People() {
  const [params, setParams] = useSearchParams();
  const needs = useApi<{ needs: Need[]; primary: string }>("/needs");
  const need = params.get("need") || needs.data?.primary;
  const weights = needs.data?.needs.find((n) => n.key === need)?.weights;

  return (
    <div>
      <PageHeader kicker={t("contextual matching")} title={t("Who can help you?")} emoji="🤝">
        {t("Pick what you need. We rank students by how well they can help with that, and say why.")}
      </PageHeader>

      {need && (
        <>
          <NeedPicker value={need} onChange={(n) => setParams({ need: n })} />
          {weights && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-bold text-ink-soft">
                {t("How is “{need}” ranked?", { need: NEED_META[need]?.label ?? need })}
              </summary>
              <ul className="mono mt-2 flex flex-wrap gap-2 text-xs">
                {Object.entries(weights)
                  .sort((a, b) => b[1] - a[1])
                  .map(([k, w]) => (
                    <li key={k} className="chip bg-white">
                      {t(SIGNAL_LABEL[k] ?? k)} · {Math.round(w * 100)}%
                    </li>
                  ))}
              </ul>
              <p className="mt-2 text-xs text-ink-soft">{t("An explainable relevance score, not a probability.")}</p>
            </details>
          )}
          <div className="mt-6">
            <RecommendationList need={need} />
          </div>
        </>
      )}
    </div>
  );
}
