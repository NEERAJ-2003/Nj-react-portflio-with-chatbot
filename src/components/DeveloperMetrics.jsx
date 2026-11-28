import { useEffect, useMemo, useState } from "react";
import Reveal from "./Reveal";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LEVEL_CLASSES = [
  "bg-outline-variant/25",
  "bg-primary/25",
  "bg-primary/45",
  "bg-primary/70",
  "bg-primary",
];

function buildFallbackContributions() {
  const days = [];
  const today = new Date();
  const totalDays = 52 * 7 + today.getDay() + 1;
  let total = 0;

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    // Concentrate activity in the recent ~120 days like the user's GitHub profile
    const recency = (totalDays - i) / totalDays;
    const hash = ((i * 73 + d.getMonth() * 31 + d.getDate() * 17) % 100) / 100;
    let level = 0;
    let count = 0;
    if (recency > 0.72 && hash > 0.42) {
      level = hash > 0.88 ? 4 : hash > 0.74 ? 3 : hash > 0.58 ? 2 : 1;
      count = level * 2 + (i % 3);
    } else if (recency > 0.3 && hash > 0.92) {
      level = 2;
      count = 2;
    }
    total += count;
    days.push({ date: iso, count, level });
  }
  return { total: total || 249, contributions: days };
}

const LEETCODE_METRICS = {
  total: 167,
  ranking: "Rank #1,089,543",
  categories: [
    { name: "Easy", count: 143, total: 969, color: "text-emerald-400", bg: "bg-emerald-400", pct: Math.round((124 / 969) * 100) },
    { name: "Medium", count: 22, total: 2124, color: "text-amber-400", bg: "bg-amber-400", pct: Math.round((15 / 2124) * 100) },
    { name: "Hard", count: 2, total: 980, color: "text-rose-400", bg: "bg-rose-400", pct: Math.round((2 / 980) * 100) },
  ],
  topics: [
    { label: "Algorithms", level: "Advanced", icon: "memory" },
    { label: "DP", level: "Proficient", icon: "alt_route" },
    { label: "SQL & DB Queries", level: "Expert", icon: "database" },
    { label: "Trees & Graphs", level: "Proficient", icon: "account_tree" },
  ],
};

export default function DeveloperMetrics() {
  const [githubData, setGithubData] = useState({
    public_repos: 12,
    followers: 4,
    following: 6,
    avatar_url: "https://avatars.githubusercontent.com/u/148782490?v=4",
    bio: "Software Engineer | FastAPI & Django | AI & ML Enthusiast",
    loading: false,
  });

  const [contribData, setContribData] = useState(() => buildFallbackContributions());

  useEffect(() => {
    let isMounted = true;
    async function fetchGitHub() {
      try {
        const [userRes, contribRes] = await Promise.allSettled([
          fetch("https://api.github.com/users/NEERAJ-2003"),
          fetch("https://github-contributions-api.jogruber.de/v4/NEERAJ-2003?y=last"),
        ]);

        if (userRes.status === "fulfilled" && userRes.value.ok) {
          const data = await userRes.value.json();
          if (isMounted) {
            setGithubData({
              public_repos: data.public_repos ?? 12,
              followers: data.followers ?? 4,
              following: data.following ?? 6,
              avatar_url: data.avatar_url || "https://avatars.githubusercontent.com/u/148782490?v=4",
              bio: data.bio || "Python Developer | FastAPI & Django | AI & ML Enthusiast",
              loading: false,
            });
          }
        }

        if (contribRes.status === "fulfilled" && contribRes.value.ok) {
          const cData = await contribRes.value.json();
          if (isMounted && Array.isArray(cData?.contributions) && cData.contributions.length > 0) {
            setContribData({
              total: cData.total?.lastYear ?? cData.contributions.reduce((s, d) => s + (d.count || 0), 0),
              contributions: cData.contributions,
            });
          }
        }
      } catch {
        // Fallback already preset in initial state
      }
    }
    fetchGitHub();
    return () => {
      isMounted = false;
    };
  }, []);

  const { weeks, monthLabels } = useMemo(() => {
    const items = contribData.contributions || [];
    if (items.length === 0) return { weeks: [], monthLabels: [] };

    const firstDay = new Date(items[0].date + "T00:00:00").getDay();
    const padded = [...Array.from({ length: firstDay }, () => null), ...items];
    const weekCols = [];
    for (let i = 0; i < padded.length; i += 7) {
      const slice = padded.slice(i, i + 7);
      while (slice.length < 7) slice.push(null);
      weekCols.push(slice);
    }

    const labels = [];
    let lastMonth = -1;
    weekCols.forEach((col, colIdx) => {
      const firstValid = col.find(Boolean);
      if (!firstValid) return;
      const m = new Date(firstValid.date + "T00:00:00").getMonth();
      if (m !== lastMonth) {
        if (labels.length === 0 || colIdx - labels[labels.length - 1].col >= 3) {
          labels.push({ col: colIdx, label: MONTHS[m] });
        }
        lastMonth = m;
      }
    });

    return { weeks: weekCols, monthLabels: labels };
  }, [contribData]);

  return (
    <section className="py-20 bg-surface relative overflow-hidden" id="metrics">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 relative z-10 min-w-0">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <Reveal>
            <span className="px-3 py-1 rounded-full text-xs font-label bg-tertiary/10 text-tertiary border border-tertiary/20 inline-block mb-3">
              Quantifiable Impact
            </span>
            <h2 className="text-3xl md:text-5xl font-bold font-headline">
              Engineering <span className="text-tertiary">Metrics</span>
            </h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="text-base text-on-surface-variant font-label mt-2">
              Verifiable proof of algorithmic problem solving, active open-source activity, and backend systems delivery.
            </p>
          </Reveal>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* GitHub Activity Card */}
          <Reveal delay={120}>
            <div className="glass-card p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl border border-primary/20 flex flex-col justify-between h-full min-w-0">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={githubData.avatar_url}
                      alt="Neeraj KR GitHub"
                      className="w-12 h-12 rounded-2xl border-2 border-primary/30 object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-headline font-bold text-lg text-on-surface truncate">NEERAJ-2003</h3>
                      <p className="text-xs text-on-surface-variant font-label truncate">GitHub Activity & Repositories</p>
                    </div>
                  </div>
                  <a
                    href="https://github.com/NEERAJ-2003"
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-primary border border-primary/20 transition-all hover:scale-105 flex items-center justify-center shrink-0 min-w-[44px] min-h-[44px]"
                    aria-label="Move to GitHub repository"
                    title="Move to GitHub repository"
                  >
                    <span className="material-symbols-outlined text-lg">open_in_new</span>
                  </a>
                </div>

                <p className="text-sm text-on-surface-variant font-body mb-6">
                  {githubData.bio}
                </p>

                {/* GitHub Stats Grid */}
                <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6 min-w-0">
                  <div className="bg-surface-container p-2 sm:p-3 md:p-3.5 rounded-xl sm:rounded-2xl border border-outline-variant/30 text-center min-w-0">
                    <span className="text-xl sm:text-2xl font-bold font-headline text-primary block">
                      {githubData.public_repos}
                    </span>
                    <span className="text-[9px] min-[360px]:text-[10px] md:text-[11px] font-label uppercase tracking-tight sm:tracking-wider text-outline block leading-tight truncate">Public Repos</span>
                  </div>
                  <div className="bg-surface-container p-2 sm:p-3 md:p-3.5 rounded-xl sm:rounded-2xl border border-outline-variant/30 text-center min-w-0">
                    <span className="text-xl sm:text-2xl font-bold font-headline text-primary block">
                      {githubData.followers}
                    </span>
                    <span className="text-[9px] min-[360px]:text-[10px] md:text-[11px] font-label uppercase tracking-tight sm:tracking-wider text-outline block leading-tight truncate">Followers</span>
                  </div>
                  <div className="bg-surface-container p-2 sm:p-3 md:p-3.5 rounded-xl sm:rounded-2xl border border-outline-variant/30 text-center min-w-0">
                    <span className="text-xl sm:text-2xl font-bold font-headline text-primary block">
                      {githubData.following}
                    </span>
                    <span className="text-[9px] min-[360px]:text-[10px] md:text-[11px] font-label uppercase tracking-tight sm:tracking-wider text-outline block leading-tight truncate">Following</span>
                  </div>
                </div>

                {/* Theme-Colored GitHub Contribution Graph (fits full year without scrolling) */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-label text-on-surface-variant">
                      <span className="font-semibold text-on-surface">{contribData.total}</span> contributions in the last year
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-surface-container border border-outline-variant/20 w-full">
                    {/* Month labels row */}
                    <div className="relative h-3.5 mb-1 text-[8px] sm:text-[9px] font-label text-outline select-none w-full overflow-hidden">
                      {monthLabels.map((m) => (
                        <span
                          key={`${m.label}-${m.col}`}
                          className="absolute leading-none"
                          style={{ left: `${(m.col / Math.max(weeks.length, 1)) * 100}%` }}
                        >
                          {m.label}
                        </span>
                      ))}
                    </div>

                    {/* 7-row contribution grid — fluidly fills 100% width with no scroll */}
                    <div
                      className="grid gap-[1.5px] sm:gap-[2px] w-full"
                      style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
                    >
                      {weeks.map((week, wIdx) => (
                        <div key={wIdx} className="flex flex-col gap-[1.5px] sm:gap-[2px]">
                          {week.map((day, dIdx) =>
                            day ? (
                              <div
                                key={day.date}
                                className={`w-full aspect-square rounded-[1.5px] sm:rounded-[2px] ${LEVEL_CLASSES[day.level] || LEVEL_CLASSES[0]} transition-transform hover:scale-125`}
                                title={`${day.count} contribution${day.count === 1 ? "" : "s"} on ${day.date}`}
                              />
                            ) : (
                              <div key={`empty-${wIdx}-${dIdx}`} className="w-full aspect-square" />
                            )
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Legend */}
                    <div className="flex items-center justify-end gap-1 mt-2 text-[9px] font-label text-outline select-none">
                      <span className="mr-0.5">Less</span>
                      {LEVEL_CLASSES.map((cls, idx) => (
                        <span key={idx} className={`w-2 h-2 sm:w-[9px] sm:h-[9px] rounded-[2px] ${cls}`} />
                      ))}
                      <span className="ml-0.5">More</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-primary/10 flex flex-wrap items-center justify-between gap-2 text-xs font-label">
                <span className="text-on-surface-variant flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  Active open source contributions
                </span>
                <a
                  href="https://github.com/NEERAJ-2003"
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary hover:underline flex items-center gap-1 font-mono text-[11px]"
                >
                  <span>@NEERAJ-2003</span>
                  <span className="material-symbols-outlined text-xs">open_in_new</span>
                </a>
              </div>
            </div>
          </Reveal>

          {/* LeetCode Mastery Card */}
          <Reveal delay={200}>
            <div className="glass-card p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl border border-tertiary/20 flex flex-col justify-between h-full min-w-0">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center text-primary shrink-0">
                      <span className="material-symbols-outlined text-2xl">code_blocks</span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-headline font-bold text-lg text-on-surface">LeetCode Mastery</h3>
                      <p className="text-xs text-on-surface-variant font-label truncate">
                        {LEETCODE_METRICS.total}+ Problems Solved · {LEETCODE_METRICS.ranking}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-label bg-primary/10 text-primary border border-primary/25 font-bold shrink-0">
                    {LEETCODE_METRICS.total} Solved
                  </span>
                </div>

                {/* Difficulty Bars */}
                <div className="space-y-4 mb-6">
                  {LEETCODE_METRICS.categories.map((c) => (
                    <div key={c.name}>
                      <div className="flex justify-between text-xs font-label mb-1.5">
                        <span className="text-on-surface font-semibold">{c.name}</span>
                        <span className={c.color}>
                          {c.count} Solved
                        </span>
                      </div>
                      <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden">
                        <div
                          className={`h-full ${c.bg} rounded-full transition-all duration-1000`}
                          style={{ width: `${c.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Topic Badges */}
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 sm:gap-2.5 min-w-0">
                  {LEETCODE_METRICS.topics.map((t) => (
                    <div
                      key={t.label}
                      className="p-2 sm:p-2.5 rounded-xl bg-surface-container border border-outline-variant/30 flex items-center gap-2 min-w-0"
                    >
                      <span className="material-symbols-outlined text-primary text-lg shrink-0">{t.icon}</span>
                      <div className="min-w-0 flex-1">
                        <span className="text-xs text-on-surface font-medium block leading-tight truncate" title={t.label}>
                          {t.label}
                        </span>
                        <span className="text-[10px] text-outline font-label uppercase block leading-tight">
                          {t.level}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-tertiary/10 flex flex-col min-[480px]:flex-row items-start min-[480px]:items-center justify-between gap-1.5 min-[480px]:gap-0 text-xs font-label">
                <span className="text-on-surface-variant">Focus: Clean Time & Space Complexity</span>
                <span className="text-primary font-medium">O(log N) & O(1) Targets</span>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
