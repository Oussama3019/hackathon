import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import HandoverSheet from "../../components/handover/HandoverSheet";
import { ErrorBox, Loading, PageHeader, useToast } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { ITEM_KIND, ITEM_KINDS } from "../../lib/handover";
import { useApi } from "../../lib/useApi";
import type { Handover, ItemKind } from "../../types";

type Draft = { kind: ItemKind; title: string; description: string; price: string; monthly: boolean };
const blank = (kind: ItemKind = "other", title = ""): Draft => ({ kind, title, description: "", price: "", monthly: kind === "room" });
const QUICK: [ItemKind, string][] = [["room", "My room"], ["bike", "My bike"], ["furniture", "Furniture"], ["kitchen", "Kitchen stuff"], ["tips", "My tips for newcomers"], ["contacts", "An intro to my club / friends"]];

const toBody = (d: Draft) => ({
  kind: d.kind, title: d.title.trim(), description: d.description.trim(),
  price: d.price === "" ? null : Number(d.price), price_unit: d.monthly && d.price !== "" ? "month" : "",
});

/** The student who leaves: publish a handover, then answer the students who want to take things over. */
export default function MyHandover() {
  const mine = useApi<{ handover: Handover | null }>("/handovers/mine");
  if (mine.loading && !mine.data) return <Loading />;
  if (mine.error) return <ErrorBox message={mine.error} onRetry={mine.reload} />;
  const h = mine.data?.handover;
  const set = (next: Handover) => mine.setData((d) => d && { ...d, handover: next });
  return h ? <Manage h={h} onChange={set} /> : <Create onCreated={set} />;
}

function Manage({ h, onChange }: { h: Handover; onChange: (h: Handover) => void }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const toast = useToast();
  const add = async () => {
    if (!draft) return;
    try {
      onChange(await api<Handover>("/handovers/mine/items", { body: toBody(draft) }));
      setDraft(null);
    } catch (e: any) {
      toast(e.message, "⚠️");
    }
  };
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/handovers" className="btn btn-sm">← Leaving & arriving</Link>
      <HandoverSheet h={h} onChange={onChange} kicker="my handover" />
      {draft ? (
        <div className="card-flat space-y-3 p-4">
          <ItemFields d={draft} onChange={setDraft} />
          <div className="flex gap-2">
            <button className="btn btn-ink" onClick={add} disabled={draft.title.trim().length < 3}>Add</button>
            <button className="btn" onClick={() => setDraft(null)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button className="btn" onClick={() => setDraft(blank())}>＋ Add something else to pass on</button>
      )}
    </div>
  );
}

function Create({ onCreated }: { onCreated: (h: Handover) => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const schools = (user?.education ?? []).filter((e) => e.status === "CURRENT");
  const [form, setForm] = useState({
    leaving_on: "", city: user?.city_current ?? "", school_id: String(schools[0]?.school.id ?? ""), heading_to: "", note: "",
  });
  const [items, setItems] = useState<Draft[]>([]);
  const [busy, setBusy] = useState(false);
  const valid = form.leaving_on && form.city.trim().length >= 2 && items.every((i) => i.title.trim().length >= 3);

  const publish = async () => {
    setBusy(true);
    try {
      const h = await api<Handover>("/handovers", {
        body: { ...form, school_id: form.school_id ? Number(form.school_id) : null, items: items.map(toBody) },
      });
      toast("Your handover is live — arriving students can see it", "🔁");
      onCreated(h);
    } catch (e: any) {
      toast(e.message, "⚠️");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader kicker="pass it on" title="Leaving soon?" emoji="🛫">
        Someone arrives in {form.city || "your city"} the week you leave. Your room, your bike and what you learned
        the hard way are exactly what they need.
      </PageHeader>
      <div className="card space-y-5 p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="label">I leave on
            <input type="date" className="input mt-1" value={form.leaving_on} onChange={(e) => setForm({ ...form, leaving_on: e.target.value })} />
          </label>
          <label className="label">City
            <input className="input mt-1" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </label>
          <label className="label">School
            <select className="input mt-1" value={form.school_id} onChange={(e) => setForm({ ...form, school_id: e.target.value })}>
              <option value="">—</option>
              {schools.map((e) => <option key={e.school.id} value={e.school.id}>{e.school.short_name}</option>)}
            </select>
          </label>
        </div>
        <label className="label">Where are you off to? <span className="font-normal text-ink-soft">(optional)</span>
          <input className="input mt-1" value={form.heading_to} maxLength={120} placeholder="Exchange in Montréal, internship in Paris…"
            onChange={(e) => setForm({ ...form, heading_to: e.target.value })} />
        </label>

        <div>
          <span className="label">What do you pass on?</span>
          <div className="flex flex-wrap gap-2">
            {QUICK.map(([kind, title]) => (
              <button key={kind} className="btn btn-sm" onClick={() => setItems([...items, blank(kind, title)])}>
                ＋ {ITEM_KIND[kind].emoji} {title}
              </button>
            ))}
          </div>
          <div className="mt-3 space-y-3">
            {items.map((d, i) => (
              <div key={i} className="card-flat space-y-2 p-3">
                <ItemFields d={d} onChange={(next) => setItems(items.map((x, j) => (j === i ? next : x)))} />
                <button className="text-sm font-bold underline" onClick={() => setItems(items.filter((_, j) => j !== i))}>remove</button>
              </div>
            ))}
          </div>
        </div>

        <label className="label">What I wish I'd known when I arrived <span className="font-normal text-ink-soft">(optional)</span>
          <textarea className="input mt-1" rows={3} maxLength={3000} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })}
            placeholder="The one thing that would have saved you a week." />
        </label>

        <button className="btn btn-ink text-lg" onClick={publish} disabled={busy || !valid}>🔁 Publish my handover</button>
      </div>
    </div>
  );
}

function ItemFields({ d, onChange }: { d: Draft; onChange: (d: Draft) => void }) {
  return (
    <>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[140px_minmax(0,1fr)_110px]">
        <select className="input" value={d.kind} onChange={(e) => onChange({ ...d, kind: e.target.value as ItemKind, monthly: e.target.value === "room" })} aria-label="Kind">
          {ITEM_KINDS.map((k) => <option key={k} value={k}>{ITEM_KIND[k].emoji} {ITEM_KIND[k].label}</option>)}
        </select>
        <input className="input" value={d.title} maxLength={140} placeholder="What is it?" onChange={(e) => onChange({ ...d, title: e.target.value })} aria-label="Title" />
        <input className="input" type="number" min={0} value={d.price} placeholder="free" onChange={(e) => onChange({ ...d, price: e.target.value })} aria-label="Price in euros" />
      </div>
      <input className="input" value={d.description} maxLength={1500} placeholder="A detail that helps (optional)"
        onChange={(e) => onChange({ ...d, description: e.target.value })} aria-label="Description" />
      {d.kind === "room" && (
        <label className="flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={d.monthly} onChange={(e) => onChange({ ...d, monthly: e.target.checked })} /> price per month
        </label>
      )}
    </>
  );
}
