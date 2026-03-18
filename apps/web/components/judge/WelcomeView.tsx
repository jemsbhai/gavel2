"use client";
import { useState } from "react";
import { acceptWelcome } from "@/lib/api";
import toast from "react-hot-toast";

export default function WelcomeView({ onDone }: { onDone: () => void }) {
  const [loading, setLoading] = useState(false);
  async function go() { setLoading(true); try { await acceptWelcome(); onDone(); } catch (e: any) { toast.error(e.message); } finally { setLoading(false); } }
  return (
    <div className="card p-8 space-y-5">
      <h2 className="text-xl font-semibold">Welcome to Gavel 2.0</h2>
      <div className="space-y-3 text-sm text-gray-600">
        <p>You will judge projects using <strong>pairwise comparison</strong> and optional <strong>direct scoring</strong>.</p>
        <p><strong>Pairwise:</strong> After seeing each project, decide if it is better or worse than the one before.</p>
        <p><strong>Direct scoring:</strong> Rate projects 1-10 on specific criteria like Innovation or Impact.</p>
        <p>If you cannot find a project, press <strong>Skip</strong>. Votes are final once submitted.</p>
      </div>
      <button className="btn-primary w-full" onClick={go} disabled={loading}>{loading ? "Starting..." : "Start judging"}</button>
    </div>
  );
}
