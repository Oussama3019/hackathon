import { Link } from "react-router-dom";
import { Arrow, Logo, RennesSkyline } from "../components/Illustrations";
import { APP_NAME, APP_TAGLINE } from "../config";
import { useAuth } from "../lib/auth";
import { LangSwitch, t } from "../lib/i18n";

// Texts below are English keys, rendered with t() (see lib/i18n.tsx).
const PROBLEMS = [
  { emoji: "🏠", text: "Find a place to live", color: "bg-sun-soft" },
  { emoji: "📄", text: "Survive the paperwork", color: "bg-sky-soft" },
  { emoji: "🗺️", text: "Discover a new city", color: "bg-mint-soft" },
  { emoji: "🤝", text: "Meet people who get it", color: "bg-pink-soft" },
  { emoji: "🎓", text: "Fit into a new school", color: "bg-lilac-soft" },
  { emoji: "💼", text: "Land the first internship", color: "bg-tomato-soft" },
];

// in the order of a student's life: settle in, explore, meet people, then join in
const PILLARS = [
  { emoji: "🪪", title: "Profile & Roadmap", text: "Your past, present and future schools, and the steps to settle in from A to Z.", color: "bg-lilac" },
  { emoji: "🧭", title: "Explore", text: "Schools on a map and step-by-step guides for your new city.", color: "bg-mint" },
  { emoji: "🤝", title: "Community", text: "The right person for your need, and answers that stay findable.", color: "bg-pink" },
  { emoji: "📌", title: "Quests", text: "Once you're settled: coffees, sport, help for the next newcomers. Students make it happen together.", color: "bg-sun" },
];

const INSPIRATIONS = [
  ["LinkedIn", "profiles & network", "…but about your academic journey"],
  ["Parcoursup", "a map of programmes", "…international, and linked to real students"],
  ["StackExchange", "Q&A with accepted answers", "…for housing, visas, internships"],
  ["Rate Your Music", "a database built by its users", "…schools & companies, with sources"],
  ["Welcome desks", "arrival checklists", "…personalised to your situation"],
  ["Craigslist & Meetup", "listings and activities", "…as quests that reward genuine help"],
];

const CIRCLE = ["You join", "You share your journey & needs", "You meet the right people", "You live new experiences", "You help the next students"];

export default function Landing() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen overflow-x-hidden">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5">
        <div className="flex min-w-0 items-center gap-2">
          <Logo className="h-10 w-10 shrink-0" />
          <span className="font-display text-2xl font-extrabold">{APP_NAME}</span>
          <span className="hidden text-sm text-ink-soft md:inline">· {t(APP_TAGLINE)}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <LangSwitch />
          <Link to={user ? "/home" : "/login"} className="btn btn-ink shrink-0">
            {user ? t("My space →") : t("Try the demo →")}
          </Link>
        </div>
      </header>

      {/* HERO */}
      <section className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-10 px-4 pb-16 pt-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <div className="hand mb-3 text-3xl text-tomato">bienvenue à Rennes 👋</div>
          <h1 className="text-5xl font-extrabold leading-[1.02] sm:text-6xl">
            {t("Studying abroad isn't just about")} <span className="squiggle">{t("getting accepted")}</span>.
          </h1>
          <p className="mt-6 max-w-xl text-xl text-ink-soft">
            {t("Housing, paperwork, a new city, new friends, the first internship… {app} brings the whole student journey together — and connects you with students who have already been there.", { app: APP_NAME })}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to={user ? "/home" : "/login"} className="btn btn-sun text-lg">
              🦊 {t("Follow Alex's arrival in Rennes")}
            </Link>
            <a href="#how" className="btn text-lg">
              {t("How it works")}
            </a>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <div className="card tape tilt-r relative z-10 bg-white p-5" style={{ ["--tape" as any]: "var(--color-mint)" }}>
            <div className="flex items-center gap-3">
              <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-sun text-3xl">🦊</span>
              <div>
                <div className="font-display text-xl font-extrabold">Alex Martin</div>
                <div className="text-sm text-ink-soft">{t("Incoming ENSAI student · Montréal → Rennes")}</div>
              </div>
            </div>
            <ol className="mt-4 space-y-2 text-sm">
              <li className="flex gap-2"><span className="chip bg-paper-2">{t("Past")}</span> {t("BSc Mathematics, UdeM")}</li>
              <li className="flex gap-2"><span className="chip bg-sun">{t("Now")}</span> {t("ENSAI — Statistics & Data Science")}</li>
              <li className="flex gap-2"><span className="chip bg-lilac">{t("Next")}</span> {t("Master in Machine Learning")}</li>
            </ol>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <span className="chip bg-tomato-soft">🏠 {t("looking for housing")}</span>
              <span className="chip bg-sky-soft">📄 {t("visa in progress")}</span>
            </div>
          </div>
          <div className="card tilt-l relative z-20 -mt-4 ml-10 flex items-center gap-3 bg-mint-soft p-4">
            <span className="grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-mint text-xl">🐙</span>
            <div className="flex-1 text-sm">
              <b>Sarah</b> {t("lives in Rennes and found a flat last year.")}
            </div>
            <span className="chip bg-mint">{t("{n} quest XP", { n: 90 })}</span>
          </div>
          <div className="hand absolute -bottom-10 left-0 flex items-center gap-1 text-2xl">
            <Arrow className="h-8 w-14 -scale-x-100 rotate-12" /> {t("the right person, at the right time")}
          </div>
        </div>
      </section>

      {/* PROBLEM */}
      <section className="border-y-2 border-ink bg-paper-2 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-4xl font-extrabold">{t("Once you're admitted, the real to-do list starts.")}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-lg text-ink-soft">
            {t("The answers are scattered across institutional sites, housing platforms, social networks and forums — while the students who already solved these problems keep that knowledge in private chats.")}
          </p>
          <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3">
            {PROBLEMS.map((p) => (
              <div key={p.text} className={`card ${p.color} flex items-center gap-3 p-4`}>
                <span className="text-3xl">{p.emoji}</span>
                <span className="font-bold">{t(p.text)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PILLARS */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-20">
        <div className="hand text-center text-3xl text-tomato">{t("the idea")}</div>
        <h2 className="mt-1 text-center text-4xl font-extrabold">
          {t("Every student's journey can become")} <span className="marker">{t("a resource for someone else")}</span>.
        </h2>
        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <div key={p.title} className="card p-5">
              <span className={`grid h-14 w-14 place-items-center rounded-2xl border-2 border-ink ${p.color} text-3xl shadow-pop-sm`}>{p.emoji}</span>
              <h3 className="mt-4 text-xl font-extrabold">{t(p.title)}</h3>
              <p className="mt-2 text-ink-soft">{t(p.text)}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-ink-soft">
          {t("All four are fed by one shared database of schools and companies — built by students, checked by moderators.")}
        </p>
      </section>

      {/* INSPIRATIONS */}
      <section className="mx-auto max-w-4xl px-4 pb-20">
        <h2 className="text-center text-3xl font-extrabold">{t("Borrowed good ideas, stitched together around you")}</h2>
        <div className="card mt-8 divide-y-2 divide-ink/10 overflow-hidden">
          {INSPIRATIONS.map(([name, take, twist]) => (
            <div key={name} className="grid grid-cols-1 gap-1 p-4 sm:grid-cols-[150px_minmax(0,1fr)_minmax(0,1.3fr)] sm:items-center">
              <span className="font-display text-lg font-extrabold">{t(name)}</span>
              <span className="text-ink-soft">{t(take)}</span>
              <span className="hand text-2xl text-tomato">{t(twist)}</span>
            </div>
          ))}
        </div>
      </section>

      {/* CIRCLE */}
      <section className="border-t-2 border-ink bg-sun-soft py-16">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <h2 className="text-3xl font-extrabold">{t("The loop we want to start")}</h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {CIRCLE.map((c, i) => (
              <div key={c} className="flex items-center gap-3">
                <span className={`chip px-4 py-2 text-sm ${i === CIRCLE.length - 1 ? "bg-tomato" : "bg-white"}`}>{t(c)}</span>
                {i < CIRCLE.length - 1 && <span className="text-2xl">→</span>}
              </div>
            ))}
            <span className="text-2xl">↺</span>
          </div>
          <Link to={user ? "/home" : "/login"} className="btn btn-ink mt-10 text-lg">
            {t("Start the demo →")}
          </Link>
        </div>
        <RennesSkyline className="mx-auto mt-12 h-28 w-auto" />
      </section>
    </div>
  );
}
