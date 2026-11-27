import { PageHeader } from "../components/ui";
import { APP_NAME } from "../config";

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
      <PageHeader kicker="free for every student" title={`Support ${APP_NAME}`} emoji="💛">
        We want {APP_NAME} to stay free, without ads, funded by voluntary donations from the people who find it useful.
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-3">
        {COSTS.map((c, i) => (
          <div key={c.title} className={`card p-5 ${i === 1 ? "tilt-r" : "tilt-l"}`}>
            <div className="text-3xl">{c.emoji}</div>
            <h2 className="mt-2 font-extrabold">{c.title}</h2>
            <p className="mt-1 text-sm text-ink-soft">{c.text}</p>
          </div>
        ))}
      </div>
      <div className="card tape mt-10 bg-sun-soft p-6 text-center">
        <p className="text-lg">Every euro goes to running the platform. We will publish what we receive and what we spend.</p>
        {DONATION_URL ? (
          <a href={DONATION_URL} target="_blank" rel="noreferrer noopener" className="btn btn-ink mt-5 text-lg">Make a donation ↗</a>
        ) : (
          <span className="btn mt-5 cursor-default bg-paper-2 text-lg">Donations open soon</span>
        )}
        <p className="mt-4 text-xs text-ink-soft">Later on, partnerships with schools, associations and education organisations could complete this model.</p>
      </div>
    </div>
  );
}
