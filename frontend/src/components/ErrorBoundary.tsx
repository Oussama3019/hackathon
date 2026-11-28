import { t } from "../lib/i18n";
import { Component, type ReactNode } from "react";

/** Keeps the header and navigation alive if one page crashes. Reset it by changing its `key`. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("Page crashed:", error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <div className="text-5xl">🧯</div>
        <h1 className="mt-3 text-2xl font-extrabold">{t("This page tripped over")}</h1>
        <p className="mt-2 text-ink-soft">{t("The rest of the site still works. Try again, or go back to the quest board.")}</p>
        <div className="mt-5 flex justify-center gap-2">
          <button className="btn btn-sun" onClick={() => this.setState({ error: null })}>{t("Try again")}</button>
          <a className="btn" href="/quests">{t("Quest board")}</a>
        </div>
      </div>
    );
  }
}
