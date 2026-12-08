import React, { useState } from "react";
import { Bot, Send } from "lucide-react";
import { api } from "../services/api";
import { DisclaimerBanner } from "../components/DisclaimerBanner";

const SUGGESTED_PROMPTS = [
  "Explain the current pollution hotspots along Narmada in Jabalpur.",
  "What do pH, Dissolved Oxygen, and Turbidity anomalies mean at Jilahari Ghat?",
  "What conservation actions should authorities prioritize at Gwarighat?",
];

export function AssistantPage() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Namaste! I am the RiverSentry Environmental AI Assistant. Ask me to explain pollution reports, hotspot rankings, water-quality indicators, or Narmada conservation steps.",
      provider: "riversentry-grounded-assistant-v1",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendQuestion = async (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);
    try {
      const resp = await api.queryAssistant(trimmed);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: resp.answer, provider: resp.provider },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: `Error querying assistant: ${err.message}`, provider: "error" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#F5FAF6] flex items-center gap-2">
          <Bot className="h-6 w-6 text-[#88DECC]" />
          Module 5: Environmental AI Assistant
        </h1>
        <p className="text-sm text-[#ECF1EF]/85 mt-1">
          Grounded environmental assistant powered by live RiverSentry reports, hotspots, and water-quality records.
        </p>
      </div>

      <DisclaimerBanner compact />

      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            onClick={() => sendQuestion(prompt)}
            className="text-xs px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-narmada-50 hover:border-narmada-300"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[460px]">
        <div className="flex-1 p-4 space-y-3 overflow-y-auto">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`max-w-[85%] rounded-xl px-4 py-3 text-sm whitespace-pre-line ${
                m.role === "user"
                  ? "ml-auto bg-narmada-700 text-white"
                  : "bg-slate-100 text-slate-800 border border-slate-200"
              }`}
            >
              <div>{m.text}</div>
              {m.provider && m.role === "assistant" && (
                <div className="text-[10px] text-slate-500 mt-1.5">Engine: {m.provider}</div>
              )}
            </div>
          ))}
          {loading && <div className="text-xs text-slate-400">Analyzing platform telemetry...</div>}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          className="border-t border-slate-200 p-3 flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about Gwarighat reports, water quality indicators, or conservation..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
