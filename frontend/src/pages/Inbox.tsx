import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { Avatar, Empty, Loading, PageHeader, PersonLine, useToast } from "../components/ui";
import { t } from "../lib/i18n";
import { NEED_META, timeAgo } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { ChatMessage, Connection } from "../types";

interface Lists {
  incoming: Connection[];
  outgoing: Connection[];
  accepted: Connection[];
}

function Conversation({ id, onSent }: { id: number; onSent: () => void }) {
  const { data, setData, loading } = useApi<{ connection: Connection; messages: ChatMessage[] }>(`/connections/${id}/messages`);
  const [text, setText] = useState("");
  const list = useRef<HTMLDivElement>(null);

  // scroll only the message list (not the whole page) to the latest message
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [data?.messages.length]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setData(await api(`/connections/${id}/messages`, { body: { body: text } }));
    setText("");
    onSent();
  };

  if (loading && !data) return <Loading />;
  if (!data) return null;
  const other = data.connection.other;
  return (
    <div className="card flex h-[560px] flex-col overflow-hidden">
      <div className="flex items-center gap-3 border-b-2 border-ink bg-sun-soft p-4">
        <Avatar profile={other} />
        <div>
          <Link to={`/profile/${other.id}`} className="font-bold hover:underline">{other.full_name}</Link>
          <div className="text-xs text-ink-soft">{other.headline}</div>
        </div>
      </div>
      <div ref={list} className="flex-1 space-y-3 overflow-y-auto bg-paper/50 p-4">
        {data.messages.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl border-2 border-ink px-4 py-2 ${m.mine ? "rounded-br-sm bg-sky-soft" : "rounded-bl-sm bg-white"}`}>
              <p className="whitespace-pre-line text-sm">{m.body}</p>
              <div className="mt-1 text-right text-[10px] text-ink-soft">{timeAgo(m.created_at)}</div>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t-2 border-ink p-3">
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Write a message…")} aria-label={t("Message")} />
        <button className="btn btn-ink" disabled={!text.trim()}>{t("Send")}</button>
      </form>
    </div>
  );
}

export default function Inbox() {
  const [params, setParams] = useSearchParams();
  const { data, reload, loading } = useApi<Lists>("/connections");
  const toast = useToast();
  const selected = Number(params.get("c")) || data?.accepted[0]?.id || null;

  const respond = async (c: Connection, accept: boolean) => {
    await api(`/connections/${c.id}/respond`, { body: { accept } });
    toast(accept ? t("You're now connected with {name}!", { name: c.other.full_name.split(" ")[0] }) : t("Request declined"), accept ? "🤝" : "👌");
    await reload();
    if (accept) setParams({ c: String(c.id) });
  };

  if (loading && !data) return <Loading />;
  if (!data) return null;

  return (
    <div>
      <PageHeader kicker={t("your people")} title={t("Inbox")} emoji="📬">
        {t("Contact requests and conversations with the students you connected with.")}
      </PageHeader>

      {data.incoming.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-xl font-extrabold">✋ {t("Requests for you")}</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.incoming.map((c) => (
              <div key={c.id} className="card tape bg-sun-soft p-5">
                <PersonLine profile={c.other} sub={`${c.need ? `${NEED_META[c.need]?.emoji} ${NEED_META[c.need]?.label} · ` : ""}${timeAgo(c.created_at)}`} />
                <p className="mt-3 text-sm">“{c.message}”</p>
                <div className="mt-4 flex gap-2">
                  <button className="btn btn-sm btn-mint" onClick={() => respond(c, true)}>✔ {t("Accept")}</button>
                  <button className="btn btn-sm" onClick={() => respond(c, false)}>{t("Decline")}</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 gap-6 md:grid-cols-[300px_minmax(0,1fr)]">
        <div className="min-w-0 space-y-2">
          <h2 className="mb-1 text-xl font-extrabold">💬 {t("Conversations")}</h2>
          {data.accepted.length === 0 && <p className="text-sm text-ink-soft">{t("No conversation yet.")}</p>}
          {data.accepted.map((c) => (
            <button
              key={c.id}
              onClick={() => setParams({ c: String(c.id) })}
              className={`card-flat block w-full p-3 text-left ${selected === c.id ? "bg-sun-soft shadow-pop-sm" : "hover:bg-paper"}`}
            >
              <span className="flex items-center gap-2">
                <Avatar profile={c.other} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate font-bold">{c.other.full_name}</span>
                  <span className="block truncate text-xs text-ink-soft">{c.last_message ? `${c.last_message.mine ? t("You: ") : ""}${c.last_message.body}` : t("Say hello!")}</span>
                </span>
              </span>
            </button>
          ))}
          {data.outgoing.length > 0 && (
            <div className="pt-4">
              <h3 className="mb-2 text-sm font-extrabold text-ink-soft">⏳ {t("Waiting for an answer")}</h3>
              {data.outgoing.map((c) => (
                <div key={c.id} className="mb-2 rounded-2xl border-2 border-dashed border-ink/30 p-2">
                  <PersonLine profile={c.other} sub={timeAgo(c.created_at)} />
                </div>
              ))}
            </div>
          )}
        </div>
        {selected ? (
          <Conversation key={selected} id={selected} onSent={reload} />
        ) : (
          <Empty emoji="💌" title={t("No conversation selected")}>
            {t("Find someone in")} <Link to="/people" className="font-bold underline">{t("People")}</Link> {t("and send a request.")}
          </Empty>
        )}
      </section>
    </div>
  );
}
