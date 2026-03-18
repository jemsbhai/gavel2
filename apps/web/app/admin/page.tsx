"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  getStats, getTracks, getItems, getAnnotators, getRankings,
  closeJudging, openJudging, getAdminCreds,
  type AdminStats, type Track, type Item, type Annotator, type RankedItem,
} from "@/lib/api";
import toast from "react-hot-toast";
import { Users, Package, BarChart3, Settings, LogOut, Trophy } from "lucide-react";
import clsx from "clsx";
import RankingsTable from "@/components/admin/RankingsTable";
import ItemsTable from "@/components/admin/ItemsTable";
import JudgesTable from "@/components/admin/JudgesTable";
import TracksPanel from "@/components/admin/TracksPanel";
import StatCard from "@/components/admin/StatCard";

type Tab = "rankings" | "items" | "judges" | "tracks" | "settings";

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("rankings");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [judges, setJudges] = useState<Annotator[]>([]);
  const [rankings, setRankings] = useState<RankedItem[]>([]);
  const [selectedTrack, setSelectedTrack] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!getAdminCreds()) { router.replace("/admin/login"); return; }
    try {
      const [s, tr, it, ju, rk] = await Promise.all([
        getStats(), getTracks(), getItems(selectedTrack),
        getAnnotators(selectedTrack), getRankings(selectedTrack),
      ]);
      setStats(s); setTracks(tr); setItems(it); setJudges(ju); setRankings(rk);
    } catch (e: any) {
      if (e.message?.includes("401")) router.replace("/admin/login");
      else toast.error(e.message);
    } finally { setLoading(false); }
  }, [router, selectedTrack]);

  useEffect(() => { load(); }, [load]);

  async function toggleClosed() {
    try {
      if (stats?.is_closed) await openJudging(); else await closeJudging();
      await load();
      toast.success(stats?.is_closed ? "Judging opened" : "Judging closed");
    } catch (e: any) { toast.error(e.message); }
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "rankings", label: "Rankings", icon: <Trophy size={16} /> },
    { id: "items", label: "Projects", icon: <Package size={16} /> },
    { id: "judges", label: "Judges", icon: <Users size={16} /> },
    { id: "tracks", label: "Tracks", icon: <BarChart3 size={16} /> },
    { id: "settings", label: "Settings", icon: <Settings size={16} /> },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-bold text-brand-600 text-lg">Gavel 2.0</span>
          <span className="badge bg-gray-100 text-gray-600">Admin</span>
          {stats && (
            <span className={clsx("badge", stats.is_closed ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700")}>
              {stats.is_closed ? "Closed" : "Open"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {tracks.length > 0 && (
            <select className="input py-1.5 text-sm w-40" value={selectedTrack ?? ""} onChange={(e) => setSelectedTrack(e.target.value ? Number(e.target.value) : undefined)}>
              <option value="">All tracks</option>
              {tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          )}
          <button className="btn-ghost text-sm" onClick={() => { sessionStorage.removeItem("gavel_admin"); router.replace("/admin/login"); }}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Projects" value={`${stats.active_items} / ${stats.total_items}`} sub="active / total" />
            <StatCard label="Judges" value={`${stats.active_judges} / ${stats.total_judges}`} sub="active / total" />
            <StatCard label="Pairwise votes" value={stats.total_votes} />
            <StatCard label="Criteria scores" value={stats.total_criteria_scores} />
          </div>
        )}
        <div className="border-b border-gray-200">
          <nav className="flex gap-1">
            {tabs.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} className={clsx("flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors", tab === t.id ? "border-brand-600 text-brand-600" : "border-transparent text-gray-500 hover:text-gray-700")}>
                {t.icon} {t.label}
              </button>
            ))}
          </nav>
        </div>
        {loading ? (
          <div className="text-center py-12 text-gray-400 text-sm animate-pulse">Loading...</div>
        ) : (
          <>
            {tab === "rankings" && <RankingsTable rankings={rankings} />}
            {tab === "items" && <ItemsTable items={items} tracks={tracks} onRefresh={load} />}
            {tab === "judges" && <JudgesTable judges={judges} tracks={tracks} onRefresh={load} />}
            {tab === "tracks" && <TracksPanel tracks={tracks} onRefresh={load} />}
            {tab === "settings" && (
              <div className="card p-6 space-y-4 max-w-md">
                <h3 className="font-semibold">Global settings</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Judging status</p>
                    <p className="text-xs text-gray-500">{stats?.is_closed ? "Currently closed" : "Currently open"}</p>
                  </div>
                  <button className={stats?.is_closed ? "btn-primary" : "btn-danger"} onClick={toggleClosed}>
                    {stats?.is_closed ? "Open judging" : "Close judging"}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
