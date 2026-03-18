"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getState, clearToken, type JudgeState } from "@/lib/api";
import WelcomeView from "@/components/judge/WelcomeView";
import BeginView from "@/components/judge/BeginView";
import VoteView from "@/components/judge/VoteView";
import WaitView from "@/components/judge/WaitView";
import ClosedView from "@/components/judge/ClosedView";

function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between max-w-2xl mx-auto">
        <span className="font-semibold text-brand-600">Gavel 2.0</span>
        <button className="text-xs text-gray-400 hover:text-gray-600" onClick={() => { clearToken(); router.replace("/login"); }}>Log out</button>
      </header>
      <main className="max-w-2xl mx-auto px-4 py-6 space-y-4">{children}</main>
    </div>
  );
}

export default function JudgePage() {
  const router = useRouter();
  const [state, setState] = useState<JudgeState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try { setState(await getState()); }
    catch (e: any) {
      if (e.message?.includes("401") || e.message?.includes("authenticated")) { clearToken(); router.replace("/login"); }
      else setError(e.message ?? "Something went wrong");
    }
  }, [router]);

  useEffect(() => { refresh(); }, [refresh]);

  if (error) return <Shell><div className="card p-8 text-center"><p className="text-red-600 font-medium">{error}</p><button className="btn-secondary mt-4" onClick={refresh}>Retry</button></div></Shell>;
  if (!state) return <Shell><div className="card p-8 text-center text-gray-400 animate-pulse text-sm">Loading...</div></Shell>;
  if (state.is_disabled) return <Shell><ClosedView message="Your account has been disabled. Please contact the organiser." /></Shell>;
  if (state.is_closed) return <Shell><ClosedView message="Judging is currently closed. Check back soon." /></Shell>;
  if (state.needs_welcome) return <Shell><WelcomeView onDone={refresh} /></Shell>;
  if (!state.next) return <Shell><WaitView onRefresh={refresh} /></Shell>;
  if (!state.prev) return <Shell><BeginView state={state} onDone={refresh} /></Shell>;
  return <Shell><VoteView state={state} onDone={refresh} /></Shell>;
}
