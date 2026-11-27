import { Link } from "react-router-dom";
import { Arrow, Logo, RennesSkyline } from "../components/Illustrations";
import { APP_NAME, APP_TAGLINE } from "../config";
import { useAuth } from "../lib/auth";

const PROBLEMS = [
  { emoji: "🏠", text: "Find a place to live", color: "bg-sun-soft" },
  { emoji: "📄", text: "Survive the paperwork", color: "bg-sky-soft" },
  { emoji: "🗺️", text: "Discover a new city", color: "bg-mint-soft" },
  { emoji: "🤝", text: "Meet people who get it", color: "bg-pink-soft" },
  { emoji: "🎓", text: "Fit into a new school", color: "bg-lilac-soft" },
  { emoji: "💼", text: "Land the first internship", color: "bg-tomato-soft" },
];

const PILLARS = [
  { emoji: "📌", title: "Quests", text: "Post what you need or what you can offer: a room, a coffee, help with paperwork, a city guide. Students make it happen together.", color: "bg-sun" },
  { emoji: "🪪", title: "Profile & Roadmap", text: "Your past, present and future schools, turned into a personal to-do list.", color: "bg-lilac" },
  { emoji: "🤝", title: "Community", text: "The right person for your need, and answers that stay findable.", color: "bg-pink" },
  { emoji: "🧭", title: "Explore", text: "Schools on a map and step-by-step guides for your new city.", color: "bg-mint" },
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
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <div className="flex min-w-0 items-center gap-2">
          <Logo className="h-10 w-10 shrink-0" />
          <span className="font-display text-2xl font-extrabold">{APP_NAME}</span>
          <span className="hidden text-sm text-ink-soft md:inline">· {APP_TAGLINE}</span>
        </div>
        <Link to={user ? "/home" : "/login"} className="btn btn-ink shrink-0">
          {user ? "My space →" : "Try the demo →"}
        </Link>
      </header>

      {/* HERO */}
      <section className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-10 px-4 pb-16 pt-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <div className="hand mb-3 text-3xl text-tomato">bienvenue à Rennes 👋</div>
          <h1 className="text-5xl font-extrabold leading-[1.02] sm:text-6xl">
            Studying abroad isn't just about <span className="squiggle">getting accepted</span>.
          </h1>
          <p className="mt-6 max-w-xl text-xl text-ink-soft">
            Housing, paperwork, a new city, new friends, the first internship… {APP_NAME} brings the whole student
            journey together — and connects you with students who have already been there.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to={user ? "/home" : "/login"} className="btn btn-sun text-lg">
              🦊 Follow Alex's arrival in Rennes
            </Link>
            <a href="#how" className="btn text-lg">
              How it works
            </a>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <div className="card tape tilt-r relative z-10 bg-white p-5" style={{ ["--tape" as any]: "var(--color-mint)" }}>
            <div className="flex items-center gap-3">
              <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-sun text-3xl">🦊</span>
              <div>
                <div className="font-display text-xl font-extrabold">Alex Martin</div>
                <div className="text-sm text-ink-soft">Incoming ENSAI student · Montréal → Rennes</div>
              </div>
            </div>
            <ol className="mt-4 space-y-2 text-sm">
              <li className="flex gap-2"><span className="chip bg-paper-2">Past</span> BSc Mathematics, UdeM</li>
              <li className="flex gap-2"><span className="chip bg-sun">Now</span> ENSAI — Statistics & Data Science</li>
              <li className="flex gap-2"><span className="chip bg-lilac">Next</span> Master in Machine Learning</li>
            </ol>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <span className="chip bg-tomato-soft">🏠 looking for housing</span>
              <span className="chip bg-sky-soft">📄 visa in progress</span>
            </div>
          </div>
          <div className="card tilt-l relative z-20 -mt-4 ml-10 flex items-center gap-3 bg-mint-soft p-4">
            <span className="grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-mint text-xl">🐙</span>
            <div className="flex-1 text-sm">
              <b>Sarah</b> lives in Rennes and found a flat last year.
            </div>
            <span className="chip bg-mint">90 quest XP</span>
          </div>
          <div className="hand absolute -bottom-10 left-0 flex items-center gap-1 text-2xl">
            <Arrow className="h-8 w-14 -scale-x-100 rotate-12" /> the right person, at the right time
          </div>
        </div>
      </section>

      {/* PROBLEM */}
      <section className="border-y-2 border-ink bg-paper-2 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-4xl font-extrabold">Once you're admitted, the real to-do list starts.</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-lg text-ink-soft">
            The answers are scattered across institutional sites, housing platforms, social networks and forums — while
            the students who already solved these problems keep that knowledge in private chats.
          </p>
          <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3">
            {PROBLEMS.map((p) => (
              <div key={p.text} className={`card ${p.color} flex items-center gap-3 p-4`}>
                <span className="text-3xl">{p.emoji}</span>
                <span className="font-bold">{p.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PILLARS */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-20">
        <div className="hand text-center text-3xl text-tomato">the idea</div>
        <h2 className="mt-1 text-center text-4xl font-extrabold">
          Every student's journey can become <span className="marker">a resource for someone else</span>.
        </h2>
        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <div key={p.title} className="card p-5">
              <span className={`grid h-14 w-14 place-items-center rounded-2xl border-2 border-ink ${p.color} text-3xl shadow-pop-sm`}>{p.emoji}</span>
              <h3 className="mt-4 text-xl font-extrabold">{p.title}</h3>
              <p className="mt-2 text-ink-soft">{p.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-ink-soft">
          All four are fed by one <b>shared database</b> of schools and companies — built by students, checked by moderators.
        </p>
      </section>

      {/* INSPIRATIONS */}
      <section className="mx-auto max-w-4xl px-4 pb-20">
        <h2 className="text-center text-3xl font-extrabold">Borrowed good ideas, stitched together around you</h2>
        <div className="card mt-8 divide-y-2 divide-ink/10 overflow-hidden">
          {INSPIRATIONS.map(([name, take, twist]) => (
            <div key={name} className="grid grid-cols-1 gap-1 p-4 sm:grid-cols-[150px_minmax(0,1fr)_minmax(0,1.3fr)] sm:items-center">
              <span className="font-display text-lg font-extrabold">{name}</span>
              <span className="text-ink-soft">{take}</span>
              <span className="hand text-2xl text-tomato">{twist}</span>
            </div>
          ))}
        </div>
      </section>

      {/* CIRCLE */}
      <section className="border-t-2 border-ink bg-sun-soft py-16">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <h2 className="text-3xl font-extrabold">The loop we want to start</h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {CIRCLE.map((c, i) => (
              <div key={c} className="flex items-center gap-3">
                <span className={`chip px-4 py-2 text-sm ${i === CIRCLE.length - 1 ? "bg-tomato" : "bg-white"}`}>{c}</span>
                {i < CIRCLE.length - 1 && <span className="text-2xl">→</span>}
              </div>
            ))}
            <span className="text-2xl">↺</span>
          </div>
          <Link to={user ? "/home" : "/login"} className="btn btn-ink mt-10 text-lg">
            Start the demo →
          </Link>
        </div>
        <RennesSkyline className="mx-auto mt-12 h-28 w-auto" />
      </section>
    </div>
  );
}
