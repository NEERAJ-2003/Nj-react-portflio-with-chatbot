import { useEffect, useMemo, useRef, useState } from "react";
import Reveal from "./Reveal";
import { CORE_BENCHMARKS, SKILL_DOMAINS } from "../data/skillsData";

const SUBGROUP_TABS = ["All", "Tools & Platforms", "Core Concepts", "Soft Skills"];

function useVisibleOnce() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return [ref, visible];
}

function BenchmarkBar({ item, delay, isActive, onSelect, className = "" }) {
  const [ref, filled] = useVisibleOnce();

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => onSelect(item.domainId, item.skillName)}
      className={`skill-benchmark-btn text-left p-3 rounded-xl cursor-pointer min-w-0 ${isActive ? "is-active" : ""
        } ${className}`}
      title={`Inspect ${item.label} in Technical Arsenal`}
    >
      <div className="flex justify-between items-center mb-2 text-xs font-label gap-2">
        <span className="text-on-surface font-medium truncate">{item.label}</span>
        <span className="text-primary shrink-0 font-mono font-semibold">{item.pct}%</span>
      </div>
      <div className="h-1.5 w-full bg-surface-container-highest rounded-full overflow-hidden">
        <div
          className={`skill-bar-fill h-full bg-gradient-to-r from-primary to-tertiary ${filled ? "is-filled" : ""
            }`}
          style={{ "--pct": `${item.pct}%`, transitionDelay: `${delay}ms` }}
        />
      </div>
    </button>
  );
}

function DomainCard({ domain, isActive, onSelect }) {
  return (
    <div
      className={`glass-card skill-domain-btn rounded-2xl h-full min-w-0 ${isActive ? "is-active" : ""
        }`}
    >
      <button
        type="button"
        onClick={() => onSelect(domain.id)}
        aria-pressed={isActive}
        className="w-full h-full text-left p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 cursor-pointer min-w-0"
      >
        <div className="flex items-start justify-between gap-2">
          <span
            className={`material-symbols-outlined text-2xl sm:text-3xl transition-colors ${isActive ? "text-primary" : "text-primary/80"
              }`}
          >
            {domain.icon}
          </span>
          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${isActive
              ? "border-primary/40 bg-primary/15 text-primary font-semibold"
              : "border-outline-variant/40 text-on-surface-variant"
              }`}
          >
            {domain.skills.length}
          </span>
        </div>
        <div className="min-w-0">
          <h3 className="font-headline font-bold text-sm sm:text-base text-on-surface truncate">
            {domain.title}
          </h3>
          <p className="text-[11px] text-on-surface-variant font-label leading-snug line-clamp-1 mt-0.5">
            {domain.teaser}
          </p>
        </div>
      </button>
    </div>
  );
}

function EvidenceBox({ skill, domainTitle, onStep, canStep }) {
  if (!skill) return null;

  return (
    <div
      key={`${domainTitle}-${skill.name}`}
      className="skill-evidence-panel mt-5 p-4 rounded-2xl bg-surface-container-highest/55 border border-outline-variant/40"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-sm sm:text-base font-headline font-bold text-on-surface break-words max-w-full">
            {skill.name}
          </span>
          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30">
            {skill.level}
          </span>
          {skill.group && (
            <span className="text-[10px] font-label px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant border border-outline-variant/30">
              {skill.group}
            </span>
          )}
        </div>

        {canStep && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onStep(-1)}
              aria-label="Previous skill"
              className="w-7 h-7 rounded-lg flex items-center justify-center border border-outline-variant/40 text-on-surface-variant transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">chevron_left</span>
            </button>
            <button
              type="button"
              onClick={() => onStep(1)}
              aria-label="Next skill"
              className="w-7 h-7 rounded-lg flex items-center justify-center border border-outline-variant/40 text-on-surface-variant transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">chevron_right</span>
            </button>
          </div>
        )}
      </div>

      <p className="text-xs sm:text-sm text-on-surface-variant font-label leading-relaxed mb-3">
        {skill.detail}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span className="text-[11px] font-label text-outline mr-1">Applied in:</span>
          {skill.usedIn.map((ctx) => (
            <span
              key={ctx}
              className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-surface-container text-on-surface border border-outline-variant/30"
            >
              {ctx}
            </span>
          ))}
        </div>

        <a
          href="#projects"
          className="inline-flex items-center gap-1 text-[11px] font-label font-medium text-primary shrink-0"
        >
          <span>See Projects</span>
          <span className="material-symbols-outlined text-xs">arrow_outward</span>
        </a>
      </div>
    </div>
  );
}

export default function Skills() {
  const [activeDomainId, setActiveDomainId] = useState(SKILL_DOMAINS[0].id);
  const [selectedSkillName, setSelectedSkillName] = useState(SKILL_DOMAINS[0].skills[0].name);
  const [subGroup, setSubGroup] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    function onFilterSkills(e) {
      const { query, domainId, skillName } = e?.detail || {};
      if (domainId) {
        const target = SKILL_DOMAINS.find((d) => d.id === domainId);
        if (target) {
          setActiveDomainId(domainId);
          setSubGroup("All");
          setSearchQuery("");
          setSelectedSkillName(
            skillName && target.skills.some((s) => s.name === skillName)
              ? skillName
              : target.skills[0].name
          );
        }
      } else if (typeof query === "string") {
        setSearchQuery(query);
      }
      document.getElementById("skills")?.scrollIntoView({ behavior: "smooth" });
    }
    window.addEventListener("filter-skills", onFilterSkills);
    return () => window.removeEventListener("filter-skills", onFilterSkills);
  }, []);

  const activeDomain = useMemo(
    () => SKILL_DOMAINS.find((d) => d.id === activeDomainId) || SKILL_DOMAINS[0],
    [activeDomainId]
  );

  const visibleSkills = useMemo(() => {
    if (!activeDomain.hasGroups || subGroup === "All") {
      return activeDomain.skills;
    }
    return activeDomain.skills.filter((s) => s.group === subGroup);
  }, [activeDomain, subGroup]);

  const activeSkill = useMemo(() => {
    return (
      visibleSkills.find((s) => s.name === selectedSkillName) ||
      visibleSkills[0] ||
      activeDomain.skills[0]
    );
  }, [visibleSkills, selectedSkillName, activeDomain]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const matches = [];
    for (const domain of SKILL_DOMAINS) {
      for (const skill of domain.skills) {
        const haystack = [
          skill.name,
          domain.title,
          skill.level,
          skill.group || "",
          skill.detail,
          ...skill.usedIn,
        ]
          .join(" ")
          .toLowerCase();
        if (haystack.includes(q)) {
          matches.push({ ...skill, domainId: domain.id, domainTitle: domain.title });
        }
      }
    }
    return matches;
  }, [searchQuery]);

  function selectDomain(domainId, preferredSkillName = null) {
    const target = SKILL_DOMAINS.find((d) => d.id === domainId);
    if (!target) return;
    setActiveDomainId(domainId);
    setSubGroup("All");
    setSearchQuery("");
    if (preferredSkillName && target.skills.some((s) => s.name === preferredSkillName)) {
      setSelectedSkillName(preferredSkillName);
    } else {
      setSelectedSkillName(target.skills[0].name);
    }
  }

  function handleSubGroupChange(group) {
    setSubGroup(group);
    const nextList =
      group === "All"
        ? activeDomain.skills
        : activeDomain.skills.filter((s) => s.group === group);
    if (nextList.length > 0 && !nextList.some((s) => s.name === selectedSkillName)) {
      setSelectedSkillName(nextList[0].name);
    }
  }

  function stepSkill(delta) {
    if (visibleSkills.length <= 1) return;
    const idx = visibleSkills.findIndex((s) => s.name === activeSkill.name);
    const nextIdx = (idx + delta + visibleSkills.length) % visibleSkills.length;
    setSelectedSkillName(visibleSkills[nextIdx].name);
  }

  const isSearching = searchQuery.trim().length > 0;
  const activeSearchSkill = isSearching
    ? searchResults.find(
      (s) => s.name === selectedSkillName && s.domainId === activeDomainId
    ) ||
    searchResults.find((s) => s.name === selectedSkillName) ||
    searchResults[0] ||
    null
    : null;

  return (
    <section className="py-24 bg-surface-container-low" id="skills">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 min-w-0">
        {/* Header & Interactive Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <Reveal>
              <h2 className="text-3xl md:text-5xl font-bold font-headline mb-3">
                Technical <span className="text-primary">Arsenal</span>
              </h2>
            </Reveal>
            <Reveal delay={80}>
              <p className="text-sm sm:text-base text-on-surface-variant font-label">
                Explore every skill from Neeraj&apos;s resume. Select a domain, search any technology, or click a skill chip to inspect real project &amp; production usage.
              </p>
            </Reveal>
          </div>

          <Reveal delay={120} className="w-full lg:w-80 shrink-0">
            <label htmlFor="skill-search" className="sr-only">
              Search resume skills
            </label>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined text-on-surface-variant text-lg absolute left-3.5 pointer-events-none">
                search
              </span>
              <input
                id="skill-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter Skills"
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-surface-container border border-outline-variant/50 text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:border-primary transition-colors font-label"
              />
              {isSearching && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 w-6 h-6 rounded-full flex items-center justify-center text-on-surface-variant transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">close</span>
                </button>
              )}
            </div>
          </Reveal>
        </div>

        {/* Search Results Mode OR Dual-Column Interactive Domain Explorer */}
        {isSearching ? (
          <div className="glass-card rounded-3xl p-5 sm:p-7 border border-outline-variant/30">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-primary text-2xl">manage_search</span>
                <h3 className="font-headline font-bold text-lg sm:text-xl text-on-surface">
                  {searchResults.length}{" "}
                  {searchResults.length === 1 ? "skill matches" : "skills match"} &ldquo;
                  {searchQuery.trim()}&rdquo;
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-xs font-label px-3 py-1.5 rounded-lg border border-outline-variant/50 text-on-surface-variant transition-colors cursor-pointer"
              >
                Back to all domains
              </button>
            </div>

            {searchResults.length === 0 ? (
              <div className="py-10 text-center">
                <span className="material-symbols-outlined text-4xl text-on-surface-variant/60 mb-2 block">
                  search_off
                </span>
                <p className="text-sm text-on-surface-variant font-label">
                  No skills matched &ldquo;{searchQuery.trim()}&rdquo;. Try searching Python, DRF, PostgreSQL, Docker, or JWT.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {searchResults.map((skill) => {
                    const selected =
                      activeSearchSkill &&
                      activeSearchSkill.name === skill.name &&
                      activeSearchSkill.domainId === skill.domainId;
                    return (
                      <button
                        key={`${skill.domainId}-${skill.name}`}
                        type="button"
                        onClick={() => {
                          setActiveDomainId(skill.domainId);
                          setSelectedSkillName(skill.name);
                        }}
                        className={`skill-chip px-3 py-1.5 rounded-xl text-xs sm:text-sm font-label inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 max-w-full text-left cursor-pointer ${selected ? "is-active" : ""
                          }`}
                      >
                        <span>{skill.name}</span>
                        <span
                          className={`text-[10px] font-mono ${selected ? "opacity-85" : "text-on-surface-variant"
                            }`}
                        >
                          {skill.domainTitle}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeSearchSkill && (
                  <EvidenceBox
                    skill={activeSearchSkill}
                    domainTitle={activeSearchSkill.domainTitle}
                    canStep={false}
                  />
                )}
              </>
            )}
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-5 lg:gap-7 items-stretch">
            {/* Left: 8 Interactive Domain Cards (2x4 grid) */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-2.5 sm:gap-3.5 items-stretch min-w-0">
              {SKILL_DOMAINS.map((domain) => (
                <DomainCard
                  key={domain.id}
                  domain={domain}
                  isActive={domain.id === activeDomain.id}
                  onSelect={(id) => selectDomain(id)}
                />
              ))}
            </div>

            {/* Right: Interactive Skill Inspector */}
            <div className="lg:col-span-7 flex min-w-0">
              <div className="glass-card rounded-3xl p-4 sm:p-7 w-full flex flex-col justify-between border border-outline-variant/30 min-w-0">
                <div>
                  {/* Inspector Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                    <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-primary/12 border border-primary/25 flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-primary text-2xl">
                          {activeDomain.icon}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-headline font-bold text-xl sm:text-2xl text-on-surface truncate">
                          {activeDomain.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-on-surface-variant font-label">
                          {activeDomain.summary}
                        </p>
                      </div>
                    </div>

                    {activeDomain.benchmark && (
                      <div className="px-3 py-1 rounded-full bg-primary/12 border border-primary/30 text-primary font-mono text-xs font-semibold shrink-0">
                        {activeDomain.benchmark.pct}% Core
                      </div>
                    )}
                  </div>

                  {/* Subgroup filter pills when domain has subgroups (Tools & Core) */}
                  {activeDomain.hasGroups && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {SUBGROUP_TABS.map((tab) => {
                        const active = subGroup === tab;
                        const count =
                          tab === "All"
                            ? activeDomain.skills.length
                            : activeDomain.skills.filter((s) => s.group === tab).length;
                        return (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => handleSubGroupChange(tab)}
                            className={`text-[11px] font-label px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${active
                              ? "border-primary bg-primary/15 text-primary font-semibold"
                              : "border-outline-variant/40 text-on-surface-variant"
                              }`}
                          >
                            {tab} ({count})
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Clickable Skill Pills */}
                  <div className="flex flex-wrap gap-2">
                    {visibleSkills.map((skill) => {
                      const isSelected = activeSkill.name === skill.name;
                      return (
                        <button
                          key={skill.name}
                          type="button"
                          onClick={() => setSelectedSkillName(skill.name)}
                          aria-pressed={isSelected}
                          className={`skill-chip px-3 py-1.5 rounded-xl text-xs sm:text-sm font-label max-w-full text-left cursor-pointer ${isSelected ? "is-active" : ""
                            }`}
                        >
                          {skill.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Resume Context Strip */}
                <EvidenceBox
                  skill={activeSkill}
                  domainTitle={activeDomain.title}
                  onStep={stepSkill}
                  canStep={visibleSkills.length > 1}
                />
              </div>
            </div>
          </div>
        )}

        {/* Clickable Core Proficiency Benchmarks Strip */}
        <Reveal delay={120}>
          <div className="glass-card rounded-2xl p-4 sm:p-5 mt-6 border border-outline-variant/25">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-base">monitoring</span>
                <span className="text-xs font-label uppercase tracking-wider text-on-surface-variant font-semibold">
                  Core Proficiency Benchmarks
                </span>
              </div>
              <span className="text-[11px] font-label text-outline">
                Click any benchmark to inspect its stack
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {CORE_BENCHMARKS.map((item, i) => (
                <BenchmarkBar
                  key={item.id}
                  item={item}
                  delay={i * 90}
                  isActive={!isSearching && activeDomain.id === item.domainId}
                  onSelect={(domainId, skillName) => selectDomain(domainId, skillName)}
                  className={i === CORE_BENCHMARKS.length - 1 ? "sm:col-span-2 lg:col-span-1" : ""}
                />
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
