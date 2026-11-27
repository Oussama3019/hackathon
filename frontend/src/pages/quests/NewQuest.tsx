import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../../api/client";
import QuestFlyer from "../../components/quests/QuestFlyer";
import { useToast } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { COLOR_BG, COLOR_SOFT } from "../../lib/meta";
import { CATEGORY_META, CATEGORY_ORDER, KINDS_BY_CATEGORY, KIND_META } from "../../lib/quests";
import { useApi } from "../../lib/useApi";
import type { ChainBrief, KnowledgeBrief, QuestCard, QuestCategory, QuestDetail } from "../../types";

const STEPS = ["Category", "Details", "Participation", "Preview"];
// Mirrors services/rewards.py so the preview is honest (the server decides the real payment).
const REWARD_PREVIEW: Record<string, { xp: number; coins: number; who: string }> = {
  help_learn: { xp: 40, coins: 15, who: "the student who helps" },
  housing: { xp: 60, coins: 25, who: "the student who helps" },
  find_exchange: { xp: 15, coins: 5, who: "the student who helps" },
  social: { xp: 20, coins: 5, who: "each attendee" },
  challenge: { xp: 50, coins: 15, who: "each verified contribution" },
};

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

export default function NewQuest() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const chains = useApi<ChainBrief[]>("/chains");
  const initialCategory = (params.get("category") as QuestCategory) || null;
  const [step, setStep] = useState(initialCategory ? 1 : 0);
  const [category, setCategory] = useState<QuestCategory | null>(initialCategory);
  const city = user?.arrival_stage === "before_arrival" ? user.city_destination : user?.city_current;
  const [f, setF] = useState({
    mode: "request", kind: "", title: "", description: "", city: city || "Rennes", area: "",
    price: "", move_in: "", condition: "", available_until: "",
    start_at: "", max_participants: "6", online: false, level: "",
    deadline: "", skills: "", exchange: "",
    objective: "", contributions: "", criteria: "",
    visibility: "public", chain_id: params.get("chain") ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: any) => setF((x) => ({ ...x, [k]: v }));
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);
  const related = useApi<KnowledgeBrief[]>(category ? `/knowledge?category=${category}${f.kind ? `&kind=${f.kind}` : ""}` : null);

  const payload = useMemo(() => {
    if (!category) return null;
    const base = {
      category, title: f.title, description: f.description, city: f.city, area: f.area,
      visibility: f.visibility, chain_id: f.chain_id ? Number(f.chain_id) : null, kind: f.kind || "other",
    };
    if (category === "find_exchange")
      return { ...base, mode: f.mode, price: f.price === "" ? null : Number(f.price), move_in: f.move_in || null,
        condition: f.condition || null, available_until: f.available_until || null };
    if (category === "social")
      return { ...base, start_at: f.start_at, max_participants: Number(f.max_participants), online: f.online, level: f.level };
    if (category === "help_learn")
      return { ...base, mode: f.mode, online: f.online, deadline: f.deadline || null,
        skills: f.skills.split(",").map((s) => s.trim()).filter(Boolean), exchange: f.exchange };
    return { ...base, objective: f.objective, deadline: f.deadline,
      expected_contributions: f.contributions.split("\n").map((s) => s.trim()).filter(Boolean), completion_criteria: f.criteria };
  }, [category, f]);

  const rewardKey = category === "find_exchange" && ["housing", "roommate"].includes(f.kind) ? "housing" : category ?? "help_learn";
  const reward = REWARD_PREVIEW[rewardKey];
  const preview: QuestCard | null = category && user ? {
    id: 0, category, mode: (category === "social" ? "event" : category === "challenge" ? "challenge" : f.mode) as QuestCard["mode"],
    kind: f.kind || "other", title: f.title || "Your quest title", excerpt: f.description, city: f.city, area: f.area,
    online: f.online, visibility: f.visibility as "public", status: "OPEN",
    start_at: category === "social" ? f.start_at || null : null,
    deadline: (category === "challenge" || category === "help_learn") ? f.deadline || null : f.available_until || null,
    max_participants: category === "social" ? Number(f.max_participants) : null,
    price: category === "find_exchange" && f.price !== "" ? Number(f.price) : null,
    details: {}, sponsor: null, created_at: new Date().toISOString(), completed_at: null, creator: user,
    participants_count: 0, waitlist_count: 0, spots_left: category === "social" ? Number(f.max_participants) : null,
    participant_avatars: [], reward: { ...reward, label: "" }, chain: null, my_role: null,
  } : null;

  const detailsValid =
    !!f.kind && f.title.trim().length >= 6 && f.description.trim().length >= 15 && f.city.trim().length >= 2 &&
    (category !== "social" || (!!f.start_at && Number(f.max_participants) >= 2)) &&
    (category !== "challenge" || (f.objective.trim().length >= 10 && !!f.deadline && f.contributions.trim() && f.criteria.trim().length >= 5));

  const publish = async () => {
    setBusy(true);
    setError(null);
    try {
      const q = await api<QuestDetail>("/quests", { body: payload });
      toast("Your quest is on the board!", "📌");
      navigate(`/quests/${q.id}`);
    } catch (e: any) {
      setError(e.message);
      setStep(1);
    } finally {
      setBusy(false);
    }
  };

  const meta = category ? CATEGORY_META[category] : null;

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/quests" className="btn btn-sm">← Quest board</Link>
      <h1 className="mt-5 text-4xl font-extrabold">Post a quest</h1>

      <ol className="mt-5 flex flex-wrap gap-2" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              disabled={i > step || (i > 0 && !category)}
              onClick={() => setStep(i)}
              className={`chip px-3 py-1 text-sm ${i === step ? "bg-ink text-paper" : i < step ? "bg-mint" : "bg-white text-ink-soft"}`}
            >
              {i + 1}. {s}
            </button>
          </li>
        ))}
        <li className="chip bg-white px-3 py-1 text-sm text-ink-soft">5. Publish</li>
      </ol>

      {error && <p className="card-flat mt-4 bg-tomato-soft p-3 font-bold">{error}</p>}

      {step === 0 && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {CATEGORY_ORDER.map((c) => {
            const m = CATEGORY_META[c];
            return (
              <button key={c} onClick={() => { setCategory(c); set("kind", ""); set("mode", c === "social" ? "event" : "request"); setStep(1); }}
                className={`flyer p-5 pt-6 text-left hover:-translate-y-1 ${category === c ? COLOR_SOFT[m.color] : ""}`}>
                <span className={`pushpin ${m.pin}`} aria-hidden />
                <div className="text-3xl">{m.emoji}</div>
                <div className="mt-2 font-display text-xl font-extrabold">{m.label}</div>
                <p className="mt-1 text-sm text-ink-soft">{m.blurb}</p>
                <div className="mono mt-3 text-xs text-ink-soft">e.g. {m.examples.join(" · ")}</div>
              </button>
            );
          })}
        </div>
      )}

      {step === 1 && category && meta && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="card space-y-4 p-6">
            <div className="kicker text-ink-soft">{meta.emoji} {meta.label}</div>
            {(category === "find_exchange" || category === "help_learn") && (
              <div className="flex gap-2">
                {[["request", category === "help_learn" ? "I need help" : "I'm looking for…"], ["offer", category === "help_learn" ? "I can help" : "I'm offering…"]].map(([v, l]) => (
                  <button key={v} type="button" onClick={() => set("mode", v)} className={`btn flex-1 ${f.mode === v ? COLOR_BG[meta.color] : ""}`}>{l}</button>
                ))}
              </div>
            )}
            <div>
              <span className="label">What is it about?</span>
              <div className="flex flex-wrap gap-2">
                {KINDS_BY_CATEGORY[category].map((k) => (
                  <button key={k} type="button" onClick={() => set("kind", k)} className={`chip cursor-pointer px-3 py-1 text-sm ${f.kind === k ? COLOR_BG[meta.color] : "bg-white"}`}>
                    {KIND_META[k].emoji} {KIND_META[k].label}
                  </button>
                ))}
              </div>
            </div>
            <Field label="Title">
              <input className="input" value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={140}
                placeholder={category === "find_exchange" ? "Looking for a room in Rennes from January" : category === "social" ? "Coffee near Sainte-Anne on Friday?" : category === "help_learn" ? "Can someone review my CV?" : "Build the student guide to Rennes"} />
            </Field>
            <Field label="Description">
              <textarea className="input" rows={4} value={f.description} onChange={(e) => set("description", e.target.value)} placeholder="Give enough context for someone to say yes." />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="City"><input className="input" value={f.city} onChange={(e) => set("city", e.target.value)} /></Field>
              <Field label="Area (approximate)" hint="A neighbourhood, never your address."><input className="input" value={f.area} onChange={(e) => set("area", e.target.value)} placeholder="e.g. Villejean" /></Field>
            </div>

            {category === "find_exchange" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={f.mode === "request" ? "Budget (€)" : "Price (€, 0 = free)"}><input className="input" type="number" min={0} value={f.price} onChange={(e) => set("price", e.target.value)} /></Field>
                {["housing", "roommate"].includes(f.kind) ? (
                  <Field label="Move-in date"><input className="input" type="date" value={f.move_in} onChange={(e) => set("move_in", e.target.value)} /></Field>
                ) : (
                  <Field label="Condition">
                    <select className="input" value={f.condition} onChange={(e) => set("condition", e.target.value)}>
                      <option value="">—</option><option value="new">New</option><option value="good">Good</option><option value="fair">Fair</option>
                    </select>
                  </Field>
                )}
                <Field label="Available until"><input className="input" type="date" value={f.available_until} onChange={(e) => set("available_until", e.target.value)} /></Field>
              </div>
            )}
            {category === "social" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Date and time"><input className="input" type="datetime-local" value={f.start_at} onChange={(e) => set("start_at", e.target.value)} /></Field>
                <Field label="Max participants"><input className="input" type="number" min={2} max={200} value={f.max_participants} onChange={(e) => set("max_participants", e.target.value)} /></Field>
                <Field label="Level / requirements (optional)"><input className="input" value={f.level} onChange={(e) => set("level", e.target.value)} placeholder="Beginners welcome" /></Field>
                <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold"><input type="checkbox" checked={f.online} onChange={(e) => set("online", e.target.checked)} /> Online</label>
              </div>
            )}
            {category === "help_learn" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Deadline (optional)"><input className="input" type="date" value={f.deadline} onChange={(e) => set("deadline", e.target.value)} /></Field>
                <Field label="Skills (comma separated)"><input className="input" value={f.skills} onChange={(e) => set("skills", e.target.value)} placeholder="CAF, French" /></Field>
                <Field label="In return (optional)"><input className="input" value={f.exchange} onChange={(e) => set("exchange", e.target.value)} placeholder="I can help with Spanish" /></Field>
                <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold"><input type="checkbox" checked={f.online} onChange={(e) => set("online", e.target.checked)} /> Can be done online</label>
              </div>
            )}
            {category === "challenge" && (
              <div className="space-y-4">
                <Field label="Main objective"><input className="input" value={f.objective} onChange={(e) => set("objective", e.target.value)} /></Field>
                <Field label="Expected contributions (one per line)"><textarea className="input" rows={4} value={f.contributions} onChange={(e) => set("contributions", e.target.value)} placeholder={"Study spots\nCheap eats\nSports clubs"} /></Field>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Deadline"><input className="input" type="date" value={f.deadline} onChange={(e) => set("deadline", e.target.value)} /></Field>
                  <Field label="Done when…"><input className="input" value={f.criteria} onChange={(e) => set("criteria", e.target.value)} placeholder="Every chapter is checked" /></Field>
                </div>
              </div>
            )}
            <div className="flex justify-between pt-2">
              <button className="btn" onClick={() => setStep(0)}>← Category</button>
              <button className="btn btn-ink" disabled={!detailsValid} onClick={() => setStep(2)}>Next →</button>
            </div>
          </div>

          <aside className="space-y-3">
            <div className="kicker text-ink-soft">📘 students already wrote about this</div>
            {related.data?.length ? related.data.slice(0, 3).map((c) => (
              <Link key={c.id} to={`/knowledge/${c.id}`} target="_blank" className="card-flat block bg-lilac-soft p-3 hover:bg-lilac/40">
                <div className="font-bold leading-snug">{c.title}</div>
                <div className="mt-1 line-clamp-2 text-xs text-ink-soft">{c.summary}</div>
              </Link>
            )) : <p className="text-sm text-ink-soft">No knowledge card yet for this topic. Yours could be the first!</p>}
          </aside>
        </div>
      )}

      {step === 2 && category && (
        <div className="card mt-6 space-y-5 p-6">
          <div>
            <span className="label">Who can see it?</span>
            <div className="flex flex-wrap gap-2">
              {[["public", "🌍 Everyone"], ["city", `🏙️ Students in ${f.city || "my city"}`]].map(([v, l]) => (
                <button key={v} onClick={() => set("visibility", v)} className={`btn ${f.visibility === v ? "btn-sun" : ""}`}>{l}</button>
              ))}
            </div>
          </div>
          <Field label="Part of a quest chain? (optional)" hint="Add your quest as a stop of a bigger community journey.">
            <select className="input" value={f.chain_id} onChange={(e) => set("chain_id", e.target.value)}>
              <option value="">No chain</option>
              {chains.data?.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.title}</option>)}
            </select>
          </Field>
          <div className="rounded-xl bg-sun-soft p-4">
            <div className="mono text-lg font-bold">+{reward.xp} XP · +{reward.coins} 🪙 for {reward.who}</div>
            <p className="mt-1 text-sm text-ink-soft">
              Rewards are set by the platform, not by you, and paid only after the quest is confirmed. Publishing or joining earns nothing on its own.
            </p>
          </div>
          <div className="flex justify-between">
            <button className="btn" onClick={() => setStep(1)}>← Details</button>
            <button className="btn btn-ink" onClick={() => setStep(3)}>Preview →</button>
          </div>
        </div>
      )}

      {step === 3 && preview && (
        <div className="mt-6 grid grid-cols-1 items-start gap-8 md:grid-cols-[340px_minmax(0,1fr)]">
          <div className="pointer-events-none pt-3">
            <QuestFlyer q={preview} />
          </div>
          <div className="space-y-4">
            <p className="text-lg">This is how your flyer will look on the board.</p>
            <ul className="space-y-1 text-sm text-ink-soft">
              <li>✔ No exact address or private documents</li>
              <li>✔ {f.visibility === "city" ? `Visible to students in ${f.city}` : "Visible to everyone"}</li>
              {f.chain_id && <li>✔ Added to the chain “{chains.data?.find((c) => String(c.id) === f.chain_id)?.title}”</li>}
            </ul>
            <div className="flex gap-2">
              <button className="btn" onClick={() => setStep(2)}>← Back</button>
              <button className="btn btn-ink text-lg" onClick={publish} disabled={busy}>{busy ? "Pinning…" : "📌 Publish"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
