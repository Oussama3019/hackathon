import { useState } from "react";
import { api } from "../../api/client";
import { useAuth } from "../../lib/auth";
import { dayText } from "../../lib/handover";
import type { Arrival } from "../../types";
import { useToast } from "../ui";

/** "When do you arrive?" — the date is what matches you with the students who leave just before. */
export default function ArrivalForm({ arrival, onSaved }: { arrival: Arrival | null; onSaved: (a: Arrival) => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const schools = (user?.education ?? []).filter((e) => e.status === "CURRENT");
  const [editing, setEditing] = useState(!arrival?.arriving_on);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    arriving_on: arrival?.arriving_on ?? "",
    city: arrival?.city ?? user?.city_destination ?? user?.city_current ?? "",
    school_id: String(arrival?.school?.id ?? schools[0]?.school.id ?? ""),
  });

  if (!editing && arrival?.arriving_on) {
    return (
      <p className="text-sm">
        You arrive in <b>{arrival.city}</b> on <b>{dayText(arrival.arriving_on)}</b>
        {arrival.school && <> · {arrival.school.emoji} {arrival.school.short_name}</>} ·{" "}
        <button className="font-bold underline" onClick={() => setEditing(true)}>change</button>
      </p>
    );
  }

  const save = async () => {
    setBusy(true);
    try {
      const saved = await api<Arrival>("/me/arrival", {
        method: "PUT",
        body: { arriving_on: form.arriving_on, city: form.city, school_id: form.school_id ? Number(form.school_id) : null },
      });
      toast("Arrival saved — your matches are updated", "🛬");
      setEditing(false);
      onSaved(saved);
    } catch (e: any) {
      toast(e.message, "⚠️");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="text-sm font-bold">
        I arrive on
        <input type="date" className="input mt-1 py-1.5" value={form.arriving_on} onChange={(e) => setForm({ ...form, arriving_on: e.target.value })} />
      </label>
      <label className="text-sm font-bold">
        in
        <input className="input mt-1 w-36 py-1.5" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
      </label>
      {schools.length > 0 && (
        <label className="text-sm font-bold">
          at
          <select className="input mt-1 py-1.5" value={form.school_id} onChange={(e) => setForm({ ...form, school_id: e.target.value })}>
            {schools.map((e) => <option key={e.school.id} value={e.school.id}>{e.school.short_name}</option>)}
          </select>
        </label>
      )}
      <button className="btn btn-ink" onClick={save} disabled={busy || !form.arriving_on || form.city.trim().length < 2}>Save</button>
    </div>
  );
}
