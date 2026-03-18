"""Hybrid ranker: Crowd-BT mu + direct multi-criteria scores -> final weighted score."""
from dataclasses import dataclass
from typing import Dict, List, Optional


@dataclass
class ItemRankData:
    item_id: int; name: str; location: str
    bt_mu: float; bt_sigma_sq: float
    criteria_scores: Dict[str, List[float]]
    num_decisions: int; num_views: int


def _normalize(values):
    if not values: return values
    mn, mx = min(values), max(values)
    if mx == mn: return [0.5] * len(values)
    return [(v - mn) / (mx - mn) for v in values]


def compute_rankings(items: List[ItemRankData], pairwise_weight=0.5, criteria_weight=0.5):
    if not items: return []
    criteria_means = []
    for item in items:
        all_scores = [s for scores in item.criteria_scores.values() for s in scores]
        criteria_means.append(sum(all_scores) / len(all_scores) if all_scores else None)
    bt_norm = _normalize([i.bt_mu for i in items])
    criteria_raw = [c if c is not None else 0.0 for c in criteria_means]
    criteria_norm = _normalize(criteria_raw)
    results = []
    for i, item in enumerate(items):
        has_criteria = criteria_means[i] is not None
        pw = pairwise_weight if has_criteria else 1.0
        cw = criteria_weight if has_criteria else 0.0
        final = pw * bt_norm[i] + cw * criteria_norm[i]
        results.append({
            "item_id": item.item_id, "name": item.name, "location": item.location,
            "bt_mu": round(item.bt_mu, 4), "bt_sigma_sq": round(item.bt_sigma_sq, 4),
            "mean_criteria_score": round(criteria_means[i], 3) if criteria_means[i] is not None else None,
            "criteria_breakdown": {k: round(sum(v)/len(v), 3) if v else None for k, v in item.criteria_scores.items()},
            "final_score": round(final, 4), "num_decisions": item.num_decisions, "num_views": item.num_views,
        })
    results.sort(key=lambda x: x["final_score"], reverse=True)
    for rank, r in enumerate(results, 1): r["rank"] = rank
    return results
