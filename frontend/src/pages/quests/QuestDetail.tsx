import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { celebrate } from "../../components/quests/RewardBurst";
import { StatusStamp } from "../../components/quests/QuestFlyer";
import { Avatar, ErrorBox, Loading, Modal, PersonLine, useToast } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { t } from "../../lib/i18n";
import { CATEGORY_META, KIND_META, STATUS_META, modeLabel, shortDate, whenLabel } from "../../lib/quests";
import { useApi } from "../../lib/useApi";
import type { Earned, KnowledgeBrief, QuestDetail as Quest } from "../../types";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 border-b border-dashed border-ink/20 py-2 last:border-0">
      <dt className="kicker pt-0.5 text-ink-soft">{t(label)}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function Lifecycle({ q }: { q: Quest }) {
  return (
    <ol className="grid grid-cols-4 gap-1" aria-label={t("Quest progress")}>
      {q.steps.map((s, i) => (
        <li key={s.key} className="relative flex min-w-0 flex-col items-center gap-1 text-center">
          {i > 0 && <span className={`absolute right-1/2 top-3.5 h-0.5 w-full ${s.done ? "bg-ink" : "bg-ink/20"}`} aria-hidden />}
          <span
            className={`relative grid h-7 w-7 place-items-center rounded-full border-2 border-ink text-xs font-extrabold ${
              s.done ? "bg-mint" : "bg-white text-ink-soft"
            }`}
          >
            {s.done ? "✓" : i + 1}
          </span>
          <span className={`text-[11px] font-bold leading-tight ${s.done ? "" : "text-ink-soft"}`}>{t(s.label)}</span>
        </li>
      ))}
    </ol>
  );
}

function KnowledgeLink({ card, label }: { card: KnowledgeBrief; label?: string }) {
  return (
    <Link to={`/knowledge/${card.id}`} className="card-flat block bg-lilac-soft p-3 hover:bg-lilac/40">
      {label && <div className="kicker text-ink-soft">{t(label)}</div>}
      <div className="font-bold leading-snug">📘 {card.title}</div>
      <div className="mt-1 text-xs text-ink-soft">
        {t("by {names}", { names: card.contributors.map((c) => c.full_name.split(" ")[0]).join(", ") })} · {card.city}
      </div>
    </Link>
  );
}

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

function KnowledgeForm({ q, onDone }: { q: Quest; onDone: (earned: Earned[]) => void }) {
  const [f, setF] = useState({
    title: q.kind === "housing" ? t("Finding a room in {city} as a newcomer", { city: q.city }) : t("What we learned: {title}", { title: q.title }),
    summary: "",
    duration: "",
    advice: "",
    difficulties: "",
    documents: "",
    websites: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const websites = lines(f.websites).map((l) => {
        const url = l.match(/https?:\/\/\S+/)?.[0] ?? "";
        return { label: l.replace(url, "").replace(/[-–|:]\s*$/, "").trim() || url, url };
      });
      const res = await api<{ earned: Earned[] }>(`/quests/${q.id}/knowledge`, {
        body: {
          title: f.title, summary: f.summary, duration: f.duration,
          advice: lines(f.advice), difficulties: lines(f.difficulties), documents: lines(f.documents), websites,
        },
      });
      onDone(res.earned);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const field = (key: keyof typeof f, label: string, hint: string, rows = 2) => (
    <div>
      <label className="label" htmlFor={`k-${key}`}>{t(label)}</label>
      <textarea id={`k-${key}`} className="input" rows={rows} placeholder={t(hint)} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />
    </div>
  );
  return (
    <form onSubmit={submit} className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
      <p className="text-sm text-ink-soft">{t("Your experience becomes a card the next students will find when they post a similar quest.")}</p>
      <div>
        <label className="label" htmlFor="k-title">{t("Title")}</label>
        <input id="k-title" className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} minLength={10} required />
      </div>
      {field("summary", "In two sentences, what happened?", "How did it go, what made the difference?", 3)}
      <div>
        <label className="label" htmlFor="k-duration">{t("How long did it take?")}</label>
        <input id="k-duration" className="input" placeholder={t("e.g. 3 weeks")} value={f.duration} onChange={(e) => setF({ ...f, duration: e.target.value })} />
      </div>
      {field("advice", "Advice for the next students (one per line)", "Ask a local student to visit for you")}
      {field("difficulties", "Difficulties you met (one per line)", "Landlords want a French guarantor")}
      {field("documents", "Documents you needed (one per line)", "Enrolment certificate")}
      {field("websites", "Useful websites (one per line: name https://…)", "DossierFacile https://www.dossierfacile.logement.gouv.fr")}
      {error && <p className="text-sm font-bold text-tomato">{error}</p>}
      <button className="btn btn-ink w-full" disabled={busy || f.summary.trim().length < 20}>
        {busy ? t("Publishing…") : t("Publish the knowledge card 📘")}
      </button>
    </form>
  );
}

export default function QuestDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const { data: q, setData, error, loading, reload } = useApi<Quest>(`/quests/${id}`);
  const [joinMsg, setJoinMsg] = useState("");
  const [modal, setModal] = useState<null | "complete" | "knowledge" | "tip" | "contribute" | "report">(null);
  const [selected, setSelected] = useState<number[] | null>(null);
  const [text, setText] = useState("");
  const [role, setRole] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading && !q) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!q || !user) return null;

  const cat = CATEGORY_META[q.category];
  const kind = KIND_META[q.kind] ?? KIND_META.other;
  const joined = q.participants.filter((p) => p.status === "JOINED");
  const waiting = q.participants.filter((p) => p.status === "WAITLISTED");
  const isCreator = q.my_role === "creator";

  const run = async (path: string, body: unknown, msg?: string, emoji = "✅") => {
    setBusy(true);
    try {
      const res = await api<any>(path, { body });
      const quest: Quest = res.quest ?? res;
      setData(quest);
      celebrate(res.earned);
      if (msg) toast(msg, emoji);
      setModal(null);
      return true;
    } catch (e: any) {
      toast(e.message, "⚠️");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const details: [string, ReactNode][] = [];
  details.push(["where", q.online ? t("Online") : [q.area, q.city].filter(Boolean).join(", ")]);
  const when = whenLabel(q);
  if (when) details.push([q.start_at ? "when" : "deadline", when]);
  if (q.price !== null) details.push([q.mode === "request" ? "budget" : "price", <b>{q.price === 0 ? t("free") : `${q.price} €`}</b>]);
  if (q.details.move_in) details.push(["move-in", shortDate(q.details.move_in)]);
  if (q.details.condition) details.push(["condition", t(q.details.condition)]);
  if (q.max_participants) details.push(["spots", t("{n} / {max} taken", { n: joined.length, max: q.max_participants }) + (waiting.length ? ` · ${t("{n} waiting", { n: waiting.length })}` : "")]);
  if (q.details.level) details.push(["level", q.details.level]);
  if (q.details.skills?.length) details.push(["skills", q.details.skills.join(", ")]);
  if (q.details.exchange) details.push(["in return", q.details.exchange]);
  if (q.details.objective) details.push(["objective", q.details.objective]);
  if (q.details.completion_criteria) details.push(["done when", q.details.completion_criteria]);
  details.push(["visible to", q.visibility === "city" ? t("students in {city}", { city: q.city }) : t("everyone")]);

  return (
    <div className="space-y-8">
      {q.roadmap_step
        ? <Link to="/home" className="btn btn-sm">← {t("My journey")}</Link>
        : <Link to="/quests" className="btn btn-sm">← {t("Quest board")}</Link>}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* the flyer */}
        <article className="flyer self-start">
          <span className={`pushpin ${cat.pin}`} aria-hidden />
          <div className="p-6 pt-7 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`kicker rounded border-2 border-ink px-2 py-0.5 ${cat.pin}`}>
                {cat.emoji} {cat.label}
              </span>
              <span className="kicker text-ink-soft">
                {kind.emoji} {kind.label} · {modeLabel(q)}
              </span>
              {q.sponsor && <span className="kicker rounded bg-ink px-2 py-0.5 text-paper">{t("Sponsored by {sponsor}", { sponsor: q.sponsor })}</span>}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">{q.title}</h1>
            <div className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
              <Avatar profile={q.creator} size="sm" />
              <span>
                {t("posted by")} <Link to={`/profile/${q.creator.id}`} className="font-bold text-ink hover:underline">{q.creator.full_name}</Link>
              </span>
            </div>
            <p className="mt-5 whitespace-pre-line text-lg leading-relaxed">{q.description}</p>
            <dl className="mono mt-6 text-sm">{details.map(([k, v]) => <Row key={k} label={k}>{v}</Row>)}</dl>
            {q.roadmap_step && (
              <Link to="/home" className="mt-5 flex items-center gap-2 rounded-xl border-2 border-dashed border-mint bg-mint-soft/50 p-3 text-sm font-bold hover:bg-mint-soft">
                🗺️ {q.my_role === "creator" && q.details.step ? t("Posted from your step") : t("Helps with your step")} “{q.roadmap_step.title}”
                {q.roadmap_step.status === "done" ? ` · ${t("done ✓")}` : q.my_role === "creator" && q.details.step ? ` · ${t("ticked when this quest is completed")}` : ""} →
              </Link>
            )}
            {q.chain && (
              <Link to={`/chains/${q.chain.id}`} className="mt-5 flex items-center gap-2 rounded-xl border-2 border-dashed border-tomato p-3 text-sm font-bold hover:bg-tomato-soft">
                {q.chain.emoji} {t("Stop {pos} of {total} in “{chain}”", { pos: q.chain.position, total: q.chain.total, chain: q.chain.title })} →
              </Link>
            )}
          </div>
          <StatusStamp status={q.status} className="absolute right-5 top-8 text-base animate-stamp" />
        </article>

        {/* actions */}
        <aside className="space-y-5">
          <div className="card space-y-4 p-5">
            <Lifecycle q={q} />
            <div className="rounded-xl bg-sun-soft p-3 text-sm">
              <div className="mono text-base font-bold">+{q.reward.xp} XP · +{q.reward.coins} 🪙</div>
              <div className="text-ink-soft">
                {t("for {who},", { who: t(q.reward.who) })}{" "}
                {q.category === "challenge" ? t("paid when the organiser verifies it.") : t("paid only after the quest is confirmed.")}
              </div>
            </div>

            {q.can.join && (
              <div className="space-y-2">
                <textarea className="input text-sm" rows={2} placeholder={t(q.category === "social" ? "Say hi (optional)" : q.category === "challenge" ? "Which part would you like to write? (optional)" : "How can you help? (optional)")} value={joinMsg} onChange={(e) => setJoinMsg(e.target.value)} aria-label={t("Message to the creator")} />
                <button className="btn btn-sun w-full text-base" disabled={busy}
                  onClick={() => run(`/quests/${q.id}/join`, { message: joinMsg }, q.category === "social" ? t("You're in!") : t("You joined the quest"), "🙌")}>
                  {t(q.category === "social" ? (q.spots_left === 0 ? "Join the waiting list" : "Count me in ☕") : q.category === "challenge" ? "Join the team 🏆" : q.mode === "request" ? "I can help 🙋" : "I'm interested 🙋")}
                </button>
              </div>
            )}

            {q.can.confirm && (
              <div className="space-y-2 rounded-xl border-2 border-ink bg-mint-soft p-3">
                <p className="font-bold">
                  {t("{name} marked this quest as done.", { name: q.creator.full_name.split(" ")[0] })}{" "}
                  {q.category === "social" ? t("Did you attend?") : t("Did it happen?")}
                </p>
                <div className="flex gap-2">
                  <button className="btn btn-mint flex-1" disabled={busy} onClick={() => run(`/quests/${q.id}/confirm`, { confirm: true }, t("Confirmed, thank you!"))}>✔ {t("Yes, confirm")}</button>
                  <button className="btn" disabled={busy} onClick={() => run(`/quests/${q.id}/confirm`, { confirm: false }, t("Sent to a moderator"), "🛡️")}>{t("It didn't")}</button>
                </div>
              </div>
            )}

            {q.can.complete && (
              <button className="btn btn-ink w-full text-base" disabled={busy}
                onClick={() => (q.category === "challenge"
                  ? run(`/quests/${q.id}/complete`, {}, t("Challenge delivered!"), "🏆")
                  : (setSelected(joined.map((p) => p.profile.id)), setModal("complete")))}>
                {q.category === "challenge" ? `🏁 ${t("Close the challenge")}` : `✔ ${t("Mark as done")}`}
              </button>
            )}

            {q.status === "AWAITING_CONFIRMATION" && isCreator && (
              <p className="text-sm text-ink-soft">⏳ {t("Waiting for {names} to confirm.", { names: q.completions.filter((c) => c.status === "PENDING").map((c) => c.profile.full_name.split(" ")[0]).join(", ") })}</p>
            )}
            {q.status === "DISPUTED" && <p className="text-sm font-bold text-[#b91c1c]">🛡️ {t("A participant disagreed: a moderator is looking at it. No rewards until it is resolved.")}</p>}

            {q.can.write_knowledge && (
              <button className="btn btn-ink w-full" onClick={() => setModal("knowledge")}>📘 {t("Share what you learned")}</button>
            )}
            {q.can.add_tip && (
              <button className="btn w-full" onClick={() => { setText(""); setModal("tip"); }}>📝 {t("Add your tip to the card")}</button>
            )}
            {q.can.contribute && (
              <button className="btn btn-mint w-full" onClick={() => { setText(""); setModal("contribute"); }}>✍️ {t("Submit my contribution")}</button>
            )}
            {q.my_role === "participant" && ["JOINED", "IN_PROGRESS"].includes(q.status) && (
              <p className="rounded-xl bg-paper p-3 text-sm">
                ✅ {t("You're in.")} {q.category === "social" ? t("After the activity, {name} marks it as done and you confirm you were there.", { name: q.creator.full_name.split(" ")[0] }) : q.category === "challenge" ? t("Submit your contribution: the organiser verifies it.") : t("When it's done, {name} marks the quest as done and you confirm.", { name: q.creator.full_name.split(" ")[0] })}
              </p>
            )}
            {q.my_role === "waitlisted" && <p className="rounded-xl bg-paper p-3 text-sm">⏳ {t("You're on the waiting list: you get the first spot that frees up.")}</p>}
            {q.can.leave && (
              <button className="btn btn-sm w-full" disabled={busy} onClick={() => run(`/quests/${q.id}/leave`, {}, t("You left the quest"), "👋")}>{t("Leave")}</button>
            )}
            {q.my_role === null && !q.can.join && q.status === "COMPLETED" && <p className="text-sm text-ink-soft">{t("This quest is completed.")}</p>}

            <div className="flex justify-between text-xs">
              {q.can.cancel ? (
                <button className="font-bold text-ink-soft underline" onClick={async () => {
                  setBusy(true);
                  try { setData(await api(`/quests/${q.id}/status`, { method: "PATCH", body: { status: "CANCELLED" } })); toast(t("Quest cancelled"), "🗑️"); }
                  finally { setBusy(false); }
                }}>{t("Cancel the quest")}</button>
              ) : <span />}
              {q.can.report && <button className="font-bold text-ink-soft underline" onClick={() => { setText(""); setModal("report"); }}>{t("Report")}</button>}
            </div>
          </div>

          {/* who */}
          <div className="card-flat p-4">
            <h2 className="mb-2 font-extrabold">
              {t(q.category === "social" ? "Going" : q.category === "challenge" ? "Team" : "Joined")} ({joined.length})
            </h2>
            {joined.length === 0 && <p className="text-sm text-ink-soft">{t("Nobody yet — be the first!")}</p>}
            <ul className="space-y-2">
              {q.participants.map((p) => {
                const completion = q.completions.find((c) => c.profile.id === p.profile.id);
                return (
                  <li key={p.profile.id} className="flex items-center justify-between gap-2">
                    <PersonLine profile={p.profile} sub={p.message ? `“${p.message}”` : p.status === "WAITLISTED" ? t("waiting list") : undefined} />
                    {completion && (
                      <span className={`kicker shrink-0 ${completion.status === "CONFIRMED" ? "text-[#15803d]" : completion.status === "DISPUTED" ? "text-[#b91c1c]" : "text-ink-soft"}`}>
                        {completion.status === "CONFIRMED" ? `✓ ${t("confirmed")}` : completion.status === "DISPUTED" ? t("disputed") : t("to confirm")}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {q.knowledge_card && <KnowledgeLink card={q.knowledge_card} label="what we learned" />}
          {!q.knowledge_card && q.related_knowledge.length > 0 && (
            <div className="space-y-2">
              <div className="kicker text-ink-soft">📘 {t("students already wrote about this")}</div>
              {q.related_knowledge.map((c) => <KnowledgeLink key={c.id} card={c} />)}
            </div>
          )}
        </aside>
      </div>

      {/* collective challenge: contributions */}
      {q.category === "challenge" && (
        <section className="card p-6">
          <h2 className="text-2xl font-extrabold">🏆 {t("Contributions")}</h2>
          <p className="text-sm text-ink-soft">{t("Rewards go to each contribution verified by the organiser, not to everyone who joined.")}</p>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {(q.details.expected_contributions ?? []).map((part: string) => {
              const items = q.contributions.filter((c) => c.role === part);
              return (
                <div key={part} className="rounded-xl border-2 border-ink/20 p-3">
                  <div className="flex items-center justify-between">
                    <b>{part}</b>
                    <span className="kicker text-ink-soft">{items.length ? t("{n} submitted", { n: items.length }) : t("nobody yet")}</span>
                  </div>
                  {items.map((c) => (
                    <div key={c.id} className="mt-2 rounded-lg bg-paper p-2 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <PersonLine profile={c.profile} />
                        <span className={`kicker ${c.status === "VERIFIED" ? "text-[#15803d]" : "text-ink-soft"}`}>{t(c.status.toLowerCase())}</span>
                      </div>
                      <p className="mt-1">{c.description}</p>
                      {q.can.verify && c.status === "SUBMITTED" && (
                        <div className="mt-2 flex gap-2">
                          <button className="btn btn-sm btn-mint" disabled={busy} onClick={() => run(`/quests/${q.id}/contributions/${c.id}/verify`, {}, t("Contribution verified"), "🏅")}>✔ {t("Verify")}</button>
                          <button className="btn btn-sm" disabled={busy} onClick={() => run(`/quests/${q.id}/contributions/${c.id}/reject`, {}, t("Contribution rejected"), "↩️")}>{t("Reject")}</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* modals */}
      <Modal open={modal === "complete"} onClose={() => setModal(null)} title={t("Who took part?")}>
        <p className="mb-3 text-sm text-ink-soft">{t("They will be asked to confirm. Rewards are paid once they confirm.")}</p>
        <ul className="space-y-2">
          {joined.map((p) => (
            <li key={p.profile.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-ink/20 p-2">
                <input type="checkbox" className="h-5 w-5 accent-[#1e1b18]" checked={selected?.includes(p.profile.id) ?? false}
                  onChange={(e) => setSelected((s) => e.target.checked ? [...(s ?? []), p.profile.id] : (s ?? []).filter((x) => x !== p.profile.id))} />
                <Avatar profile={p.profile} size="sm" />
                <b>{p.profile.full_name}</b>
              </label>
            </li>
          ))}
        </ul>
        <button className="btn btn-ink mt-4 w-full" disabled={busy || !selected?.length}
          onClick={() => run(`/quests/${q.id}/complete`, { participant_ids: selected }, t("Asked them to confirm"), "📨")}>
          {t("Ask them to confirm")}
        </button>
      </Modal>

      <Modal open={modal === "knowledge"} onClose={() => setModal(null)} title={t("Share what you learned")}>
        <KnowledgeForm q={q} onDone={(earned) => { celebrate(earned); setModal(null); reload(); }} />
      </Modal>

      <Modal open={modal === "tip" || modal === "contribute" || modal === "report"} onClose={() => setModal(null)}
        title={t(modal === "tip" ? "Add your tip" : modal === "contribute" ? "Your contribution" : "Report this quest")}>
        {modal === "contribute" && (
          <select className="input mb-3" value={role} onChange={(e) => setRole(e.target.value)} aria-label={t("Which part?")}>
            <option value="">{t("Which part?")}</option>
            {(q.details.expected_contributions ?? []).map((p: string) => <option key={p}>{p}</option>)}
          </select>
        )}
        <textarea className="input" rows={4} value={text} onChange={(e) => setText(e.target.value)} aria-label={t("Text")}
          placeholder={t(modal === "tip" ? "One thing the next students should know" : modal === "contribute" ? "What did you write or do?" : "What is wrong?")} />
        <button className="btn btn-ink mt-3 w-full" disabled={busy || text.trim().length < (modal === "report" ? 5 : 10)}
          onClick={async () => {
            if (modal === "tip" && q.knowledge_card) {
              setBusy(true);
              try {
                const res = await api<{ earned: Earned[] }>(`/knowledge/${q.knowledge_card.id}/tips`, { body: { text } });
                celebrate(res.earned);
                setModal(null);
                reload();
              } catch (e: any) { toast(e.message, "⚠️"); } finally { setBusy(false); }
            } else if (modal === "contribute") {
              run(`/quests/${q.id}/contributions`, { role, description: text }, t("Sent to the organiser"), "📨");
            } else {
              setBusy(true);
              try { await api("/reports", { body: { target_type: "quest", target_id: q.id, reason: text } }); toast(t("Thanks, a moderator will look at it"), "🛡️"); setModal(null); }
              catch (e: any) { toast(e.message, "⚠️"); } finally { setBusy(false); }
            }
          }}>
          {t("Send")}
        </button>
      </Modal>

      <p className="text-center text-xs text-ink-soft">
        {STATUS_META[q.status].label} · {t("posted {date}", { date: shortDate(q.created_at) })} · {t("Never share your exact address or documents on a quest.")}
      </p>
    </div>
  );
}
