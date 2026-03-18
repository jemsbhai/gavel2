const API = process.env.NEXT_PUBLIC_API_URL ?? "";

export const getToken = () => typeof window !== "undefined" ? localStorage.getItem("gavel_token") : null;
export const setToken = (t: string) => localStorage.setItem("gavel_token", t);
export const clearToken = () => localStorage.removeItem("gavel_token");
export const getAdminCreds = () => { const r = typeof window !== "undefined" ? sessionStorage.getItem("gavel_admin") : null; return r ? JSON.parse(r) as {username:string;password:string} : null; };
export const setAdminCreds = (u: string, p: string) => sessionStorage.setItem("gavel_admin", JSON.stringify({username:u,password:p}));

async function request<T>(path: string, opts: RequestInit = {}, auth: "bearer"|"basic"|"none" = "bearer", creds?: {username:string;password:string}): Promise<T> {
  const headers: Record<string,string> = {"Content-Type":"application/json",...(opts.headers as Record<string,string>)};
  if (auth === "bearer") { const t = getToken(); if (t) headers["Authorization"] = `Bearer ${t}`; }
  else if (auth === "basic" && creds) headers["Authorization"] = `Basic ${btoa(`${creds.username}:${creds.password}`)}`;
  const res = await fetch(`${API}${path}`, {...opts, headers});
  if (!res.ok) { const e = await res.json().catch(() => ({detail: res.statusText})); throw new Error(e.detail ?? "Request failed"); }
  return res.json();
}

function admin<T>(path: string, opts: RequestInit = {}) {
  const c = getAdminCreds();
  return request<T>(`/admin${path}`, opts, "basic", c ?? undefined);
}

export const loginWithSecret = (s: string) => request<TokenOut>(`/auth/login/${s}`, {}, "none");
export const getState = () => request<JudgeState>("/judge/state");
export const acceptWelcome = () => request("/judge/welcome", {method:"POST"});
export const begin = (item_id: number, action: "Continue"|"Skip") => request("/judge/begin", {method:"POST", body:JSON.stringify({item_id, action})});
export const vote = (prev_id: number, next_id: number, action: "Previous"|"Current"|"Skip") => request("/judge/vote", {method:"POST", body:JSON.stringify({prev_id, next_id, action})});
export const submitScore = (item_id: number, scores: Record<string,number>) => request("/judge/score", {method:"POST", body:JSON.stringify({item_id, scores})});
export const getStats = () => admin<AdminStats>("/stats");
export const getTracks = () => admin<Track[]>("/tracks");
export const createTrack = (b: Partial<Track>) => admin<Track>("/tracks", {method:"POST", body:JSON.stringify(b)});
export const updateTrack = (id: number, b: Partial<Track>) => admin<Track>(`/tracks/${id}`, {method:"PATCH", body:JSON.stringify(b)});
export const deleteTrack = (id: number) => admin(`/tracks/${id}`, {method:"DELETE"});
export const getItems = (track_id?: number) => admin<Item[]>(`/items${track_id?`?track_id=${track_id}`:""}`);
export const createItem = (b: Partial<Item>) => admin<Item>("/items", {method:"POST", body:JSON.stringify(b)});
export const updateItem = (id: number, b: Partial<Item>) => admin<Item>(`/items/${id}`, {method:"PATCH", body:JSON.stringify(b)});
export const deleteItem = (id: number) => admin(`/items/${id}`, {method:"DELETE"});
export const getAnnotators = (track_id?: number) => admin<Annotator[]>(`/annotators${track_id?`?track_id=${track_id}`:""}`);
export const createAnnotator = (b: Partial<Annotator>) => admin<Annotator>("/annotators", {method:"POST", body:JSON.stringify(b)});
export const updateAnnotator = (id: number, b: Record<string,unknown>) => admin<Annotator>(`/annotators/${id}`, {method:"PATCH", body:JSON.stringify(b)});
export const deleteAnnotator = (id: number) => admin(`/annotators/${id}`, {method:"DELETE"});
export const getRankings = (track_id?: number) => admin<RankedItem[]>(`/rankings${track_id?`?track_id=${track_id}`:""}`);
export const closeJudging = () => admin("/settings/close", {method:"POST"});
export const openJudging = () => admin("/settings/open", {method:"POST"});

export interface Annotator { id:number; name:string; email:string; description:string; active:boolean; read_welcome:boolean; alpha:number; beta:number; track_id:number|null; next_id:number|null; prev_id:number|null; updated:string|null; }
export interface Item { id:number; name:string; location:string; description:string; active:boolean; prioritized:boolean; mu:number; sigma_sq:number; track_id:number|null; }
export interface ItemMinimal { id:number; name:string; location:string; description:string; }
export interface Track { id:number; name:string; description:string; criteria:string[]; pairwise_weight:number; criteria_weight:number; }
export interface JudgeState { annotator:Annotator; prev:ItemMinimal|null; next:ItemMinimal|null; is_closed:boolean; is_disabled:boolean; needs_welcome:boolean; track:Track|null; }
export interface AdminStats { total_items:number; active_items:number; total_judges:number; active_judges:number; total_votes:number; total_criteria_scores:number; is_closed:boolean; }
export interface RankedItem { rank:number; item_id:number; name:string; location:string; bt_mu:number; bt_sigma_sq:number; mean_criteria_score:number|null; criteria_breakdown:Record<string,number|null>; final_score:number; num_decisions:number; num_views:number; }
export interface TokenOut { access_token:string; token_type:string; annotator:Annotator; }
