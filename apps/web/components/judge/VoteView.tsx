"use client";
import { useState } from "react";
import { vote, submitScore, type JudgeState } from "@/lib/api";
import toast from "react-hot-toast";
import { MapPin, ChevronLeft, ChevronRight, SkipForward, Star } from "lucide-react";
import clsx from "clsx";

type Action = "Previous" | "Current" | "Skip";

export default function VoteView({ state, onDone }: { state: JudgeState; onDone: () => void }) {
  const [selected, setSelected] = useState<Action | null>(null);
  const [loading, setLoading] = useState(false);
  const [showScoring, setShowScoring] = useState(false);
  const [scores, setScores] = useState<Record<string, number>>({});
  const prev = state.prev!; const next = state.next!;
  const criteria = state.track?.criteria ?? [];

  async function handleVote() {
    if (!selected) return;
    setLoading(true);
    try {
      if (criteria.length > 0 && Object.keys(scores).length > 0) await submitScore(next.id, scores);
      await vote(prev.id, next.id, selected);
      setSelected(null); setScores({}); setShowScoring(false); onDone();
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="space-y-4">
      <ProjectCard label="Previous" item={prev} dim={selected === "Current"} highlight={selected === "Previous"} />
      <ProjectCard label="Current" item={next} dim={selected === "Previous"} highlight={selected === "Current"} />
      {criteria.length > 0 && (
        <div className="card p-5">
          <button className="text-sm font-medium text-brand-600 flex items-center gap-1.5" onClick={() => setShowScoring(!showScoring)}>
            <Star size={14} />{showScoring ? "Hide" : "Score"} criteria for current project
          </button>
          {showScoring && (
            <div className="mt-4 space-y-3">
              {criteria.map((c) => (
                <div key={c}>
                  <div className="flex justify-between mb-1"><span className="text-sm font-medium text-gray-700">{c}</span><span className="text-sm text-brand-600 font-semibold">{scores[c] ?? "-"}</span></div>
                  <input type="range" min={1} max={10} step={1} value={scores[c] ?? 5} onChange={(e) => setScores({...scores, [c]: Number(e.target.value)})} className="w-full accent-brand-600" />
                  <div className="flex justify-between text-xs text-gray-400"><span>1</span><span>10</span></div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="card p-5 space-y-4">
        <p className="text-sm text-gray-600 font-medium text-center">Which project is better?</p>
        <div className="grid grid-cols-3 gap-3">
          <Btn active={selected === "Previous"} onClick={() => setSelected("Previous")} icon={<ChevronLeft size={18}/>} label="Previous" color="blue" />
          <Btn active={selected === "Current"} onClick={() => setSelected("Current")} icon={<ChevronRight size={18}/>} label="Current" color="green" />
          <Btn active={selected === "Skip"} onClick={() => setSelected("Skip")} icon={<SkipForward size={18}/>} label="Skip" color="gray" />
        </div>
        <button className="btn-primary w-full" disabled={!selected || loading} onClick={handleVote}>{loading ? "Submitting..." : "Submit"}</button>
        <p className="text-xs text-gray-400 text-center">Decisions are final and cannot be undone.</p>
      </div>
    </div>
  );
}

function ProjectCard({ label, item, dim, highlight }: { label: string; item: {name:string;location:string;description:string}; dim: boolean; highlight: boolean }) {
  return (
    <div className={clsx("card p-6 transition-all", dim && "opacity-40", highlight && "ring-2 ring-brand-500")}>
      <p className={clsx("text-xs font-semibold uppercase tracking-wide mb-2", highlight ? "text-brand-600" : "text-gray-400")}>{label}</p>
      <h3 className="text-lg font-semibold text-gray-900">{item.name}</h3>
      <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-1"><MapPin size={13}/><span>{item.location}</span></div>
      {item.description && <p className="text-sm text-gray-600 mt-2.5 leading-relaxed">{item.description}</p>}
    </div>
  );
}

function Btn({ active, onClick, icon, label, color }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; color: "blue"|"green"|"gray" }) {
  const map = { blue: active?"bg-blue-600 text-white border-blue-600":"border-gray-200 text-gray-600 hover:border-blue-300", green: active?"bg-green-600 text-white border-green-600":"border-gray-200 text-gray-600 hover:border-green-300", gray: active?"bg-gray-600 text-white border-gray-600":"border-gray-200 text-gray-600 hover:border-gray-400" };
  return <button onClick={onClick} className={clsx("flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 text-sm font-medium transition-all", map[color])}>{icon}{label}</button>;
}
