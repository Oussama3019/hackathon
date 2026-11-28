import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Logo, RennesSkyline } from "../components/Illustrations";
import { Avatar, ErrorBox } from "../components/ui";
import { APP_NAME } from "../config";
import { useAuth } from "../lib/auth";
import { LangSwitch, t } from "../lib/i18n";
import { useApi } from "../lib/useApi";
import type { ProfileCard } from "../types";

interface DemoAccounts {
  password: string;
  accounts: { email: string; blurb: string; profile: ProfileCard }[];
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const demo = useApi<DemoAccounts>("/auth/demo-accounts");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const doLogin = async (e: string, p: string) => {
    setBusy(e);
    setError(null);
    try {
      const user = await login(e, p);
      navigate(user.role === "admin" ? "/admin" : "/home");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    doLogin(email, password);
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2">
          <Logo className="h-10 w-10" />
          <span className="font-display text-2xl font-extrabold">{APP_NAME}</span>
        </Link>
        <LangSwitch />
      </div>

      <div className="mt-10 grid grid-cols-1 flex-1 gap-10 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section>
          <div className="hand text-3xl text-tomato">{t("pick a character")} 🎭</div>
          <h1 className="mt-1 text-4xl font-extrabold">{t("Demo accounts")}</h1>
          <p className="mt-2 text-ink-soft">{t("A fictional student community in Rennes. One click to step into someone's shoes.")}</p>
          {demo.error && <ErrorBox message={demo.error} onRetry={demo.reload} />}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {demo.data?.accounts.map((a, i) => (
              <button
                key={a.email}
                onClick={() => doLogin(a.email, demo.data!.password)}
                disabled={busy !== null}
                className={`card card-hover flex items-start gap-3 p-4 text-left`}
              >
                <Avatar profile={a.profile} size="lg" />
                <span className="min-w-0">
                  <span className="block font-display text-lg font-extrabold">
                    {a.profile.full_name}
                    {i === 0 && <span className="chip ml-2 bg-tomato align-middle">{t("main demo")}</span>}
                  </span>
                  <span className="block text-sm text-ink-soft">{a.blurb}</span>
                  <span className="mt-2 block text-sm font-bold">{busy === a.email ? t("Opening…") : t("Log in →")}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="self-start">
          <form onSubmit={submit} className="card space-y-4 p-6">
            <h2 className="text-2xl font-extrabold">{t("Or log in by hand")}</h2>
            <div>
              <label className="label" htmlFor="email">{t("Email")}</label>
              <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
            </div>
            <div>
              <label className="label" htmlFor="pw">{t("Password")}</label>
              <input id="pw" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            </div>
            {error && <p className="text-sm font-bold text-tomato">{error}</p>}
            <button className="btn btn-ink w-full" disabled={busy !== null}>
              {t("Log in")}
            </button>
            {demo.data && (
              <p className="text-xs text-ink-soft">
                {t("Every demo account uses the password")} <code className="rounded bg-paper-2 px-1">{demo.data.password}</code>.
              </p>
            )}
          </form>
          <RennesSkyline className="mt-8 h-24 w-auto opacity-90" />
        </section>
      </div>
    </div>
  );
}
