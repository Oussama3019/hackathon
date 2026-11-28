import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { t } from "../lib/i18n";
import { NEED_META } from "../lib/meta";
import type { ConnectionState, ProfileCard } from "../types";
import { Modal, useToast } from "./ui";

const TEMPLATES: Record<string, (name: string) => string> = {
  housing: (n) => t("Hi {name}! I'm moving to Rennes soon and looking for a place. Could you share how you found yours?", { name: n }),
  administration: (n) => t("Hi {name}! I'm going through the French paperwork (visa, CAF…). Could I ask you a few questions?", { name: n }),
  orientation: (n) => t("Hi {name}! I'm interested in your programme. Would you have 10 minutes to tell me about it?", { name: n }),
  internship: (n) => t("Hi {name}! I'm looking for an internship. Could you tell me how you found yours?", { name: n }),
  student_life: (n) => t("Hi {name}! I'm new here and would love some tips to meet people.", { name: n }),
};

export default function ConnectButton({
  profile,
  connection,
  need,
  onChange,
  size = "md",
}: {
  profile: ProfileCard;
  connection: ConnectionState | null | undefined;
  need?: string;
  onChange?: (c: ConnectionState) => void;
  size?: "sm" | "md";
}) {
  const firstName = profile.full_name.split(" ")[0];
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState((need && TEMPLATES[need]?.(firstName)) || t("Hi {name}! ", { name: firstName }));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const cls = `btn ${size === "sm" ? "btn-sm" : ""}`;

  if (connection?.status === "ACCEPTED") {
    return (
      <Link to={`/inbox?c=${connection.id}`} className={`${cls} btn-mint`}>
        💬 {t("Message")}
      </Link>
    );
  }
  if (connection?.status === "PENDING") {
    return connection.outgoing ? (
      <span className={`${cls} cursor-default bg-paper-2`}>⏳ {t("Request sent")}</span>
    ) : (
      <Link to="/inbox" className={`${cls} btn-sun`}>
        📬 {t("Answer request")}
      </Link>
    );
  }

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      const c = await api<{ id: number; status: "PENDING" }>("/connections", {
        body: { recipient_id: profile.id, message, need: need ?? null },
      });
      onChange?.({ id: c.id, status: "PENDING", outgoing: true });
      toast(t("Request sent to {name}!", { name: firstName }), "📨");
      setOpen(false);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button className={`${cls} btn-sun`} onClick={() => setOpen(true)}>
        👋 {t("Connect")}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("Say hi to {name}", { name: firstName })}>
        {need && NEED_META[need] && (
          <p className="mb-3 text-sm text-ink-soft">
            {t("About:")} <b>{NEED_META[need].emoji} {NEED_META[need].label}</b>
          </p>
        )}
        <label className="label" htmlFor="connect-msg">
          {t("Your message")}
        </label>
        <textarea
          id="connect-msg"
          className="input min-h-32"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={1000}
        />
        <p className="mt-2 text-xs text-ink-soft">
          {t("{name} can accept or decline. Once accepted, you can chat in your inbox.", { name: firstName })}
        </p>
        {error && <p className="mt-2 text-sm font-bold text-tomato">{error}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn" onClick={() => setOpen(false)}>
            {t("Cancel")}
          </button>
          <button className="btn btn-ink" onClick={send} disabled={sending || message.trim().length < 5}>
            {sending ? t("Sending…") : t("Send request ✈️")}
          </button>
        </div>
      </Modal>
    </>
  );
}
