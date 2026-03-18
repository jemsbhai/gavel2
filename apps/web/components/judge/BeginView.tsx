"use client";
import { useState } from "react";
import { begin, type JudgeState } from "@/lib/api";
import toast from "react-hot-toast";
import { MapPin } from "lucide-react";

export default function BeginView({ state, onDone }: { state: JudgeState; onDone: () => void }) {
  const [loading, setLoading] = useState(false);
  const item = state.next!;
  async function handle(action: "Continue" | "Skip") {
    setLoading(true);
    try { await begin(item.id, action); onDone(); }
    catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  }
  return (
    <div className="space-y-4">
      <div className="card p-6">
        <p className="text-xs font-medium text-brand-600 uppercase tracking-wide mb-3">First project</p>
        <h2 className="text-xl font-semibold text-gray-900">{item.name}</h2>
        <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-1.5"><MapPin size={14} /><span>{item.location}</span></div>
        {item.description && <p className="text-sm text-gray-600 mt-3 leading-relaxed">{item.description}</p>}
      </div>
      <div className="card p-5">
        <p className="text-sm text-gray-600 mb-4">Go visit this project. Press <strong>Continue</strong> when done, or <strong>Skip</strong> if you cannot find it.</p>
        <div className="flex gap-3">
          <button className="btn-primary flex-1" onClick={() => handle("Continue")} disabled={loading}>Continue</button>
          <button className="btn-secondary flex-1" onClick={() => handle("Skip")} disabled={loading}>Skip</button>
        </div>
      </div>
    </div>
  );
}
