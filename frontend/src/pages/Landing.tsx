import { Link } from "react-router-dom";
import { Arrow, Logo, RennesSkyline } from "../components/Illustrations";
import { APP_NAME, APP_TAGLINE } from "../config";
import { useAuth } from "../lib/auth";

/** the problem, as one story: two students who never meet */
const NEVER_MEET = [
  { emoji: "🛫", who: "Sarah leaves Rennes on 8 January", text: "for a semester in Montréal. Her room goes back to an agency, her bike to the scrapyard, a year of tips with her.", color: "bg-mint-soft" },
  { emoji: "🛬", who: "Alex lands in Rennes on 10 January", text: "from Montréal, with no room, no bike, no friends — and pays a deposit to a listing that turns out to be a scam.", color: "bg-sky-soft" },
  { emoji: "🔁", who: "Two days apart. Same school.", text: "They never meet. Each new cohort relearns everything from zero, because the people who knew have just left.", color: "bg-sun-soft" },
];

const PILLARS = [
  { emoji: "🔁", title: "Handovers", text: "Students who leave pass on their room, bike, furniture, tips and friends to the students arriving the same week, at the same school.", color: "bg-mint" },
  { emoji: "🗺️", title: "Your journey", text: "Your past, present and future schools, and the steps to settle in — each step showing who leaves exactly what you need.", color: "bg-lilac" },
  { emoji: "📌", title: "Quests", text: "For everything else: ask for help with paperwork, join a welcome coffee, get your CV reviewed.", color: "bg-sun" },
  { emoji: "🧭", title: "Explore", text: "Schools on a map and step-by-step guides for your new city.", color: "bg-pink" },
];

const INSPIRATIONS = [
  ["LinkedIn", "profiles & network", "…but about your academic journey"],
  ["Parcoursup", "a map of programmes", "…international, and linked to real students"],
  ["StackExchange", "Q&A with accepted answers", "…for housing, visas, internships"],
  ["Rate Your Music", "a database built by its users", "…schools & companies, with sources"],
  ["Welcome desks", "arrival checklists", "…personalised to your situation"],
  ["Erasmus Facebook groups", "\"room available in January!\"", "…matched by school and by dates"],
  ["Craigslist & Meetup", "listings and activities", "…as quests that reward genuine help"],
];

const CIRCLE = ["You arrive", "You take over someone's room, bike and tips", "You live your semester", "You leave", "You pass it all on to the next one"];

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
            Every student has a journey. <span className="squiggle">No student should walk it alone.</span>
          </h1>
          <p className="mt-6 max-w-xl text-xl text-ink-soft">
            Every semester, students leave for an exchange or an internship the same week others arrive. Their room,
            their bike, their CAF tips, their friends: {APP_NAME} passes them on to the next student.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to={user ? "/home" : "/login"} className="btn btn-sun text-lg">
              🦊 See Alex take over Sarah's room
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
          <div className="card tilt-l relative z-20 -mt-4 ml-10 bg-mint-soft p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-mint text-xl">🐙</span>
              <div className="flex-1 text-sm">
                <b>Sarah</b> leaves Rennes on 8 Jan → Montréal
              </div>
              <span className="chip bg-mint">2 days before</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="chip bg-white">🏠 her room</span>
              <span className="chip bg-white">🚲 her bike</span>
              <span className="chip bg-white">📒 her CAF tips</span>
            </div>
          </div>
          <div className="hand absolute -bottom-10 left-0 flex items-center gap-1 text-2xl">
            <Arrow className="h-8 w-14 -scale-x-100 rotate-12" /> her semester, passed on
          </div>
        </div>
      </section>

      {/* PROBLEM: one story */}
      <section className="border-y-2 border-ink bg-paper-2 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-4xl font-extrabold">They never meet.</h2>
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {NEVER_MEET.map((p) => (
              <div key={p.who} className={`card ${p.color} p-5`}>
                <span className="text-4xl">{p.emoji}</span>
                <h3 className="mt-3 text-xl font-extrabold">{p.who}</h3>
                <p className="mt-1 text-ink-soft">{p.text}</p>
              </div>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-2xl text-center text-lg">
            {APP_NAME} matches the students who leave with the students who arrive — <b>same city, same school, a few days apart</b> —
            so one semester is handed over to the next.
          </p>
        </div>
      </section>

      {/* PILLARS */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-20">
        <div className="hand text-center text-3xl text-tomato">the idea</div>
        <h2 className="mt-1 text-center text-4xl font-extrabold">
          Your semester ends where <span className="marker">someone else's begins</span>.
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
          Built on one <b>shared database</b> of schools — so matches are by school, not just by city.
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
