import { PageHeader } from "../components/ui";
import { APP_NAME } from "../config";
import { t } from "../lib/i18n";

// Replace with the real donation page (e.g. an association's HelloAsso or Open Collective page).
const DONATION_URL = "";

const COSTS = [
  { emoji: "🖥️", title: "Servers & database", text: "Hosting the app and the shared database." },
  { emoji: "🛡️", title: "Moderation tools", text: "Keeping contributions reliable and the community safe." },
  { emoji: "🌍", title: "New cities", text: "Writing and checking guides for new student cities." },
];

export default function Support() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader kicker={t("free for every student")} title={t("Support {app}", { app: APP_NAME })} emoji="💛">
        {t("We want {app} to stay free, without ads, funded by voluntary donations from the people who find it useful.", { app: APP_NAME })}
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {COSTS.map((c) => (
          <div key={c.title} className="card p-5">
            <div className="text-3xl">{c.emoji}</div>
            <h2 className="mt-2 font-extrabold">{t(c.title)}</h2>
            <p className="mt-1 text-sm text-ink-soft">{t(c.text)}</p>
          </div>
        ))}
      </div>
      <div className="card tape mt-10 bg-sun-soft p-6 text-center">
        <p className="text-lg">{t("Every euro goes to running the platform. We will publish what we receive and what we spend.")}</p>
        {DONATION_URL ? (
          <a href={DONATION_URL} target="_blank" rel="noreferrer noopener" className="btn btn-ink mt-5 text-lg">{t("Make a donation ↗")}</a>
        ) : (
          <span className="btn mt-5 cursor-default bg-paper-2 text-lg">{t("Donations open soon")}</span>
        )}
        <p className="mt-4 text-xs text-ink-soft">{t("Later on, partnerships with schools, associations and education organisations could complete this model.")}</p>
      </div>
    </div>
  );
}
