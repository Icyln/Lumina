"use client";

import { LoaderCircle, MessageCircleQuestion } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

const prompts = ["Explain this simply", "Historical context", "Summarize the chapter", "Reflection questions"];
const AI_STUDY_KEY = "lumina-ai-study-beta";
const AI_STUDY_EVENT = "lumina-ai-study-beta-change";

function subscribeToAiStudy(onStoreChange: () => void) {
  const notify = () => onStoreChange();
  window.addEventListener("storage", notify);
  window.addEventListener(AI_STUDY_EVENT, notify);

  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(AI_STUDY_EVENT, notify);
  };
}

function getAiStudySnapshot() {
  return window.localStorage.getItem(AI_STUDY_KEY) === "enabled";
}

function getServerAiStudySnapshot() {
  return false;
}

function setAiStudyEnabled(enabled: boolean) {
  if (enabled) window.localStorage.setItem(AI_STUDY_KEY, "enabled");
  else window.localStorage.removeItem(AI_STUDY_KEY);
  window.dispatchEvent(new Event(AI_STUDY_EVENT));
}

export function AskLumina({ book, chapter, selectedVerse }: { book: string; chapter: number; selectedVerse?: number }) {
  const enabled = useSyncExternalStore(subscribeToAiStudy, getAiStudySnapshot, getServerAiStudySnapshot);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function ask(nextQuestion = question) {
    if (!nextQuestion.trim()) return;
    setQuestion(nextQuestion);
    setLoading(true);
    setAnswer("");
    setError("");
    try {
      const response = await fetch("/api/ai/study", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ book, chapter, selectedVerse, question: nextQuestion }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.message || "Ask Lumina is unavailable right now.");
      setAnswer(json.answer);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Ask Lumina is unavailable right now.");
    } finally {
      setLoading(false);
    }
  }

  if (!enabled) {
    return (
      <section className="card p-5">
        <div className="flex items-center gap-2">
          <MessageCircleQuestion size={18} className="text-purple" />
          <p className="eyebrow !text-purple">Ask Lumina · V2 beta</p>
        </div>
        <p className="mt-3 text-sm leading-6 text-muted">
          Optional study help for explanations, context, summaries, and reflection questions. It never replaces
          Scripture or trusted teachers.
        </p>
        <button className="btn-secondary mt-4 w-full" onClick={() => setAiStudyEnabled(true)}>
          Enable study beta
        </button>
      </section>
    );
  }

  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageCircleQuestion size={18} className="text-purple" />
          <p className="eyebrow !text-purple">Ask Lumina · Beta</p>
        </div>
        <button
          className="text-xs font-semibold text-muted underline"
          onClick={() => {
            setAiStudyEnabled(false);
            setAnswer("");
          }}
        >
          Turn off
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {prompts.map((prompt) => (
          <button
            key={prompt}
            className="rounded-full border border-line bg-paper px-3 py-2 text-xs font-semibold hover:border-purple"
            disabled={loading}
            onClick={() => void ask(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>

      <label className="mt-4 block text-xs font-bold text-ink" htmlFor="ask-lumina-question">
        Ask about {selectedVerse ? `${book} ${chapter}:${selectedVerse}` : `${book} ${chapter}`}
      </label>
      <textarea
        id="ask-lumina-question"
        className="field mt-2 min-h-24 resize-y"
        maxLength={800}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        placeholder="What would you like help understanding?"
      />
      <button className="btn-primary mt-3 w-full" disabled={loading || !question.trim()} onClick={() => void ask()}>
        {loading ? <LoaderCircle className="animate-spin" size={17} /> : <MessageCircleQuestion size={17} />}
        Ask Lumina
      </button>

      {error ? (
        <p className="mt-3 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      {answer ? (
        <div className="mt-4 rounded-xl border border-purple bg-purpleSoft p-4">
          <p className="whitespace-pre-wrap text-sm leading-6 text-ink">{answer}</p>
        </div>
      ) : null}
      <p className="mt-4 text-xs leading-5 text-muted">
        AI study assistance may contain mistakes. Verify important interpretations with Scripture and trusted teachers.
      </p>
    </section>
  );
}
