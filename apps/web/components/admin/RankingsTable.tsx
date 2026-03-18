"use client";
import { type RankedItem } from "@/lib/api";

export default function RankingsTable({ rankings }: { rankings: RankedItem[] }) {
  if (!rankings.length) return <div className="card p-10 text-center text-gray-400 text-sm">No rankings yet - judging has not started.</div>;
  const criteriaKeys = Array.from(new Set(rankings.flatMap((r) => Object.keys(r.criteria_breakdown))));
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              {["Rank","Project","Location","Final score","BT mu", ...criteriaKeys, "Votes","Views"].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rankings.map((r) => (
              <tr key={r.item_id} className="hover:bg-gray-50/50">
                <td className="px-4 py-3"><RankBadge rank={r.rank} /></td>
                <td className="px-4 py-3 font-medium text-gray-900">{r.name}</td>
                <td className="px-4 py-3 text-gray-500">{r.location}</td>
                <td className="px-4 py-3 font-semibold text-brand-600">{r.final_score.toFixed(4)}</td>
                <td className="px-4 py-3 text-gray-600">{r.bt_mu.toFixed(3)}</td>
                {criteriaKeys.map(k => <td key={k} className="px-4 py-3 text-gray-600">{r.criteria_breakdown[k] != null ? r.criteria_breakdown[k]!.toFixed(1) : "-"}</td>)}
                <td className="px-4 py-3 text-gray-500">{r.num_decisions}</td>
                <td className="px-4 py-3 text-gray-500">{r.num_views}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-yellow-100 text-yellow-700 text-xs font-bold">1</span>;
  if (rank === 2) return <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gray-100 text-gray-600 text-xs font-bold">2</span>;
  if (rank === 3) return <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">3</span>;
  return <span className="text-gray-400 text-xs pl-2">{rank}</span>;
}
