// ══════════════════════════════════════════════════════════════════
// Freya AI Engine v2.1 — Pure JS, zero DOM access.
// Synced with Neeraj's resume skills (skillsData.js) + portfolio projects.
// ══════════════════════════════════════════════════════════════════
import { CORE_BENCHMARKS, SKILL_DOMAINS } from "../data/skillsData.js";

function hasWord(q, keyword) {
  const normalize = (s) => s.replace(/['\u2019]/g, "").trim();
  const nq = normalize(q);
  const nk = normalize(keyword);
  if (!nk) return false;
  const escaped = nk.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(^|[^a-z])" + escaped + "([^a-z]|$)", "i").test(nq);
}

function scoreKeywords(q, keywords) {
  let score = 0;
  for (const k of keywords) {
    if (hasWord(q, k)) score += k.trim().split(/\s+/).length;
  }
  return score;
}

// ── Fuzzy Typo Normalization ──
const STOP_WORDS = new Set([
  "what", "when", "where", "which", "does", "have", "has", "with", "that", "this",
  "from", "they", "them", "your", "about", "know", "knows", "worked", "work",
  "using", "good", "best", "make", "made", "show", "open", "tell", "give",
  "switch", "change", "mode", "theme", "role", "skills", "skill", "projects",
  "project", "clear", "chat", "please", "could", "would", "should", "there"
]);

const TYPO_VOCAB = [
  "python", "django", "fastapi", "postgresql", "postgres", "docker", "react",
  "javascript", "typescript", "sqlalchemy", "pydantic", "oracle", "sentinel",
  "traceo", "neeraj", "resume", "leetcode", "github", "linkedin", "architecture",
  "experience", "projects", "contact", "freya", "vercel", "linux", "swagger",
  "postman", "biometric", "genetic", "tumor", "tumour", "governance", "emerald",
  "cobalt", "violet", "amber", "playground", "kubernetes", "mongodb", "graphql",
  "switch", "change", "toggle", "enable", "apply", "filter", "search", "scroll",
  "preview", "light", "white", "dark", "black", "night", "theme", "mode",
  "accent", "current", "active", "blue", "green", "purple", "orange", "gold"
];

const SHORT_TYPOS = {
  dak: "dark",
  drk: "dark",
  drak: "dark",
  lgt: "light",
  ligt: "light",
  lit: "light",
  mde: "mode",
  moed: "mode",
  mod: "mode",
  opn: "open",
  shw: "show",
  swich: "switch",
  swtch: "switch",
  chng: "change",
  chagne: "change",
  thme: "theme",
  teme: "theme",
  tehme: "theme",
};

function editDistance(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp = Array.from({ length: m + 1 }, () => Array.from({ length: n + 1 }, () => 0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

function normalizeTypos(question) {
  return question
    .split(/(\s+)/)
    .map((part) => {
      if (/^\s+$/.test(part)) return part;
      const clean = part.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (SHORT_TYPOS[clean]) return SHORT_TYPOS[clean];
      if (clean.length < 4 || STOP_WORDS.has(clean)) return part;
      if (TYPO_VOCAB.includes(clean)) return part;
      const maxDist = clean.length >= 7 ? 2 : 1;
      let best = null;
      let bestDist = maxDist + 1;
      for (const word of TYPO_VOCAB) {
        if (Math.abs(word.length - clean.length) > maxDist) continue;
        const d = editDistance(clean, word);
        if (d < bestDist) {
          bestDist = d;
          best = word;
        }
      }
      return best || part;
    })
    .join("");
}

// ── Shared Resume Skill Index (from skillsData.js) ──
const DOMAIN_SKILL_LIST = SKILL_DOMAINS.flatMap((d) =>
  d.skills.map((s) => ({
    ...s,
    domainId: d.id,
    domainTitle: d.title,
    benchmarkPct: d.benchmark?.pct ?? null,
  }))
);

function findDomainSkillMeta(label) {
  const lower = label.toLowerCase();
  return (
    DOMAIN_SKILL_LIST.find((s) => s.name.toLowerCase() === lower) ||
    DOMAIN_SKILL_LIST.find((s) => lower.includes(s.name.toLowerCase()) || s.name.toLowerCase().includes(lower)) ||
    null
  );
}

// ══════════════════════════════════════════════════════════════════
// SKILLS ENGINE (Synced with Resume & Technical Arsenal)
// ══════════════════════════════════════════════════════════════════
const SKILL_KNOWN = [
  {
    name: "Python (Django)",
    displayLabel: "Python",
    domainId: "languages",
    percent: "90%",
    aliases: ["python", "django", "python django", "python developer", "python programming",
      "python language", "backend framework", "web framework", "django framework",
      "python backend", "python web dev", "python web development", "django orm", "drf",
      "django rest framework", "mvt", "mvt architecture"],
    usedIn: ["ZKTeco · Org Platform", "ZKTeco · Time & Attendance", "Sentinel", "Brain Tumor Detection"],
    extra: "His primary backend language and framework — used across dynamic, scalable web applications and biometric attendance APIs at ZKTeco India."
  },
  {
    name: "FastAPI",
    displayLabel: "FastAPI",
    domainId: "backend",
    percent: "85%",
    aliases: ["fastapi", "fast api", "fast-api", "fastapi framework", "asgi", "async python",
      "async api", "sqlalchemy", "pydantic", "async/await", "dependency injection", "middleware"],
    usedIn: ["ZKTeco · Org Platform", "Sentinel (IBM Bob 2.0)", "Traceo"],
    extra: "High-performance async Python framework used with SQLAlchemy, Pydantic, dependency injection, and middleware in ZKTeco India's Org Platform and Sentinel."
  },
  {
    name: "REST API",
    displayLabel: "RESTful APIs",
    domainId: "apis-security",
    percent: "85%",
    aliases: ["restapi", "rest api", "restful", "rest apis", "api development", "api design",
      "api integration", "web api", "apis", "restful api", "restful apis", "building apis",
      "serializers", "viewsets", "routers", "mixins", "pagination", "filtering",
      "third-party api", "json", "axios", "fetch api"],
    usedIn: ["ZKTeco · Org Platform", "ZKTeco · Time & Attendance", "Sentinel"],
    extra: "Used for designing and integrating RESTful APIs in FastAPI and Django REST Framework, including serializers, ViewSets, pagination, filtering, and Swagger/OpenAPI."
  },
  {
    name: "SQL & PostgreSQL",
    displayLabel: "PostgreSQL",
    domainId: "databases",
    percent: "85%",
    aliases: ["sql", "postgresql", "postgres", "database", "databases", "db", "neon db",
      "database design", "database management", "sql query", "sql queries", "joins",
      "database skill", "db skill", "relational database", "data modeling", "schema design",
      "oracle", "sql*plus", "sql server", "query optimization", "indexing", "aggregations"],
    usedIn: ["ZKTeco · Org Platform", "ZKTeco · Time & Attendance", "Sentinel", "Traceo"],
    extra: "Covers PostgreSQL, Oracle SQL*Plus, SQL Server, joins, aggregations, indexing, model relationships, and query optimization."
  },
  {
    name: "Frontend (HTML, CSS, JS)",
    displayLabel: "JavaScript (ES6+)",
    domainId: "frontend",
    percent: "80%",
    aliases: ["frontend", "front-end", "front end", "html", "html5", "css", "css3",
      "javascript", "js", "es6", "html css js", "ui development", "web design",
      "client side", "webpage design", "responsive design", "ui skill", "web pages",
      "dom manipulation", "django templates"],
    usedIn: ["ZKTeco · Time & Attendance", "College Leave System", "Portfolio Website"],
    extra: "Focused on responsive, pixel-perfect UIs with HTML5, CSS3, ES6+ JavaScript, DOM manipulation, and Django Templates."
  },
  {
    name: "React.js",
    displayLabel: "React.js",
    domainId: "frontend",
    percent: null,
    aliases: ["react", "react.js", "reactjs", "react js", "vite", "react dashboard"],
    usedIn: ["ZKTeco · Org Platform", "Sentinel (Vite)", "Traceo", "Portfolio"],
    extra: "He builds interactive React dashboards — including ZKTeco India's AI-Powered Organization Platform, Sentinel's live approval queue and verification lab, Traceo's analytics UI, and this portfolio."
  },
  {
    name: "Docker & Docker Compose",
    displayLabel: "Docker",
    domainId: "cloud-devops",
    percent: null,
    aliases: ["docker", "docker compose", "docker-compose", "container", "containers",
      "containerization", "dockerfile"],
    usedIn: ["ZKTeco · Org Platform", "Sentinel (IBM Bob 2.0)"],
    extra: "He uses Docker and Docker Compose to containerize backend services for ZKTeco India's Organization Management Platform and the Sentinel AI governance system."
  },
  {
    name: "AWS S3 & Cloud Deployment",
    displayLabel: "AWS S3",
    domainId: "cloud-devops",
    percent: null,
    aliases: ["aws", "aws s3", "s3", "amazon web services", "amazon s3", "vercel",
      "cloud storage", "object storage"],
    usedIn: ["ZKTeco · Org Platform", "Sentinel", "Portfolio Website"],
    extra: "At ZKTeco India, he implemented secure file upload, storage, and retrieval using AWS S3 synced with PostgreSQL metadata via SQLAlchemy, and he deploys frontend apps on Vercel."
  },
  {
    name: "Authentication, JWT, RBAC & Security",
    displayLabel: "JWT & RBAC",
    domainId: "apis-security",
    percent: null,
    aliases: ["jwt", "json web token", "rbac", "role based access", "role-based",
      "authentication", "authorization", "permissions", "security", "sha-256",
      "sha256", "hash chain", "cryptography", "ed25519"],
    usedIn: ["ZKTeco · Org Platform", "Sentinel", "College Leave System"],
    extra: "He builds production API security using JWT authentication, role-based access control (RBAC), granular permissions, and tamper-evident SHA-256 hash chains in Sentinel."
  },
  {
    name: "Git, GitHub & Linux",
    displayLabel: "Git & GitHub",
    domainId: "cloud-devops",
    percent: null,
    aliases: ["git", "github", "version control", "sourcetree", "linux", "linux basics", "vmware"],
    usedIn: ["ZKTeco India", "Sentinel", "All Projects"],
    extra: "He uses Git, GitHub, SourceTree, and Linux basics daily across team projects at ZKTeco India, hackathon builds, and open-source repositories."
  },
  {
    name: "AI, RAG, Agent Governance & ML",
    displayLabel: "AI / Data",
    domainId: "ai-data",
    percent: null,
    aliases: ["ai", "ml", "ai/ml", "machine learning", "artificial intelligence",
      "data analysis", "data science", "cnn", "convolutional neural network",
      "neural network", "genetic algorithm", "model training", "deep learning",
      "deep learning basics", "predictive model", "image classification", "image processing",
      "rag", "retrieval augmented generation", "retrieval-augmented generation",
      "ai chat", "natural language", "natural-language", "agent governance", "opencv", "pytorch"],
    usedIn: ["ZKTeco · Org Platform", "Sentinel (IBM Bob 2.0)", "Brain Tumor Detection"],
    extra: "He applies AI/ML in both enterprise and research systems — natural-language AI Chat and RAG over org data at ZKTeco India, AI Agent Governance in Sentinel (IBM Bob), and Deep Learning + Genetic Algorithms in Brain Tumor Detection."
  },
  {
    name: "C Programming",
    displayLabel: "C programming",
    domainId: "languages",
    percent: null,
    aliases: ["c programming", "c language"],
    usedIn: ["B.Tech CSE Foundations", "Data Structures"],
    extra: "It's part of his foundational programming languages alongside Python, SQL, JavaScript, HTML5, and CSS3."
  },
  {
    name: "Developer Tools & Core Engineering",
    displayLabel: "Tools & Core",
    domainId: "tools-core",
    percent: null,
    aliases: ["vs code", "vscode", "pycharm", "postman", "pgadmin", "pgadmin 4", "dbeaver",
      "jira", "cursor", "antigravity", "ibm bob", "oop", "crud", "crud operations",
      "debugging", "functional testing", "notification system", "notification systems",
      "biometric", "biometric device", "biometric integration", "exception handling", "file handling"],
    usedIn: ["ZKTeco · Org Platform", "ZKTeco · Time & Attendance", "Sentinel"],
    extra: "He works daily with VS Code, PyCharm, Postman, Swagger, pgAdmin 4, DBeaver, Jira, Cursor, Antigravity, and IBM Bob, applying OOP, CRUD, debugging, functional testing, and biometric device integration."
  },
  {
    name: "DSA / LeetCode",
    displayLabel: "Data Structures",
    domainId: "tools-core",
    percent: null,
    aliases: ["dsa", "leetcode", "data structures", "algorithms", "coding practice",
      "problem solving", "competitive programming", "coding challenges"],
    usedIn: ["LeetCode (160+ Solved)", "Backend Architecture"],
    extra: "160+ problems solved on LeetCode as part of sharpening data structures & algorithms."
  },
];

// Skills NOT on this portfolio, so Freya never invents a percentage or capability.
const SKILL_UNKNOWN = [
  "java", "c++", "cpp", "c#", "golang", "go lang",
  "angular", "vue", "vue.js", "next.js", "nextjs",
  "node", "node.js", "nodejs", "express.js", "expressjs",
  "azure", "gcp", "google cloud",
  "kubernetes", "k8s", "ci/cd", "jenkins", "terraform",
  "php", "laravel", "ruby", "ruby on rails", "rails",
  "swift", "kotlin", "flutter", "react native", "android development", "ios development",
  "mongodb", "nosql", "firebase", "redis", "kafka", "graphql",
  "tensorflow", "nlp", "natural language processing",
  "blockchain", "solidity", "web3", "cybersecurity", "ethical hacking", "penetration testing",
  "selenium", "automation testing", "qa testing",
  "github actions", "scrum", "agile methodology", "power bi", "tableau", "excel automation",
  "unity", "game development", "embedded systems", "iot"
];

function collectSkillMatches(q) {
  const knownMatches = [];
  for (const s of SKILL_KNOWN) {
    const sc = scoreKeywords(q, s.aliases);
    if (sc > 0) knownMatches.push({ entry: s, score: sc });
  }
  knownMatches.sort((a, b) => b.score - a.score);

  const unknownMatches = [];
  for (const kw of SKILL_UNKNOWN) {
    if (hasWord(q, kw)) {
      unknownMatches.push({ keyword: kw, score: kw.split(/\s+/).length });
    }
  }
  unknownMatches.sort((a, b) => b.score - a.score);

  return { knownMatches, unknownMatches };
}

const SKILL_INTENT_WORDS = [
  "know", "knows", "skill", "skills", "experience", "worked",
  "worked with", "worked on", "work with", "used", "use", "using", "familiar", "expert",
  "proficient", "good at", "does he", "did he", "is he", "do you", "are you", "can he",
  "can you", "have you", "has he", "knowledge", "about"
];

const SKILLS_LIST_KEYWORDS = [
  "skill", "skills", "skillls", "skillset", "skill set", "tech stack",
  "technology", "technologies", "language", "languages", "framework", "frameworks",
  "proficient", "proficiency", "good at", "expertise", "strength", "strengths",
  "strong at", "what can he do", "what can you do", "abilities", "capable of",
  "arsenal", "technical arsenal", "tech arsenal", "what does he know", "what do you know",
  "his skills", "your skills", "skill level", "competencies", "toolset", "tools he uses",
  "what technologies does he use", "what languages does he know"
];

const ROLE_FIT_PATTERNS = [
  /\b(role\s*fit|fit\s*for|good\s*fit|match\s*skills|skill\s*match|jd\s*match|job\s*description|suitab|qualif)/i,
  /\b(backend\s*(python|engineer|developer|dev|role)|full[\s-]*stack\s*(python|developer|engineer|role)|ai\s*(engineer|developer|role))\b/i,
];

const ROLE_PRESETS = [
  {
    test: /\b(full[\s-]*stack|fullstack)\b/i,
    label: "Full-Stack Python & React",
    skills: ["Python (Django)", "FastAPI", "React.js", "SQL & PostgreSQL", "REST API", "Docker & Docker Compose"],
  },
  {
    test: /\b(ai|ml|rag|llm|agent|data)\b/i,
    label: "AI / Applied ML Engineer",
    skills: ["Python (Django)", "FastAPI", "AI, RAG, Agent Governance & ML", "SQL & PostgreSQL", "Docker & Docker Compose"],
  },
  {
    test: /.*/,
    label: "Backend Python Engineer",
    skills: ["Python (Django)", "FastAPI", "REST API", "SQL & PostgreSQL", "Authentication, JWT, RBAC & Security", "Docker & Docker Compose", "AWS S3 & Cloud Deployment"],
  },
];

function buildSkillCard(skillEntry) {
  const domainMeta = findDomainSkillMeta(skillEntry.displayLabel);
  return {
    type: "skill",
    title: skillEntry.name,
    badge: skillEntry.percent ? `${skillEntry.percent} Core` : domainMeta?.level || "Resume Skill",
    domain: domainMeta?.domainTitle || "Technical Arsenal",
    usedIn: skillEntry.usedIn || domainMeta?.usedIn || [],
    domainId: skillEntry.domainId,
    filterQuery: skillEntry.displayLabel,
  };
}

function roleFitAnswer(q) {
  const isRoleFitIntent = ROLE_FIT_PATTERNS.some((re) => re.test(q));
  const { knownMatches, unknownMatches } = collectSkillMatches(q);
  const totalMentioned = knownMatches.length + unknownMatches.length;

  // Trigger role-fit when user asks explicitly about fit/JD, OR pastes 3+ stack items together
  if (!isRoleFitIntent && totalMentioned < 3) return null;

  let matchedEntries = knownMatches.map((m) => m.entry);
  let roleLabel = "Custom Stack Match";

  if (matchedEntries.length === 0 && unknownMatches.length === 0) {
    const preset = ROLE_PRESETS.find((p) => p.test.test(q)) || ROLE_PRESETS[ROLE_PRESETS.length - 1];
    roleLabel = preset.label;
    matchedEntries = preset.skills
      .map((name) => SKILL_KNOWN.find((s) => s.name === name))
      .filter(Boolean);
  } else if (isRoleFitIntent) {
    const preset = ROLE_PRESETS.find((p) => p.test.test(q));
    roleLabel = preset ? preset.label : "Role Fit Assessment";
  }

  const matchedNames = matchedEntries.map((s) => s.displayLabel);
  const missingNames = unknownMatches.map((u) => u.keyword);

  const summaryParts = [];
  if (matchedNames.length > 0) {
    summaryParts.push(
      `Strong alignment on ${matchedNames.join(", ")} — backed by production work at ZKTeco India (FastAPI/Django, PostgreSQL, AWS S3, Docker, JWT/RBAC) and projects like Sentinel & Traceo.`
    );
  }
  if (missingNames.length > 0) {
    summaryParts.push(
      `Not listed on his resume: ${missingNames.join(", ")}.`
    );
  }

  const ratio = matchedNames.length / Math.max(1, matchedNames.length + missingNames.length);
  const verdict =
    missingNames.length === 0
      ? "Strong Match"
      : ratio >= 0.6
        ? "Good Match"
        : "Partial Match";

  return {
    text: summaryParts.join(" "),
    richCard: {
      type: "role-fit",
      title: roleLabel,
      verdict,
      matched: matchedNames,
      missing: missingNames,
      highlights: CORE_BENCHMARKS.slice(0, 3).map((b) => `${b.label} ${b.pct}%`),
    },
    action: { label: "Preview PDF Resume", event: "open-resume-modal" },
    followUps: ["ZKTeco experience", "Sentinel project", "Contact Neeraj"],
  };
}

function skillsAnswer(question) {
  const q = question.toLowerCase();
  const { knownMatches, unknownMatches } = collectSkillMatches(q);
  const listScore = scoreKeywords(q, SKILLS_LIST_KEYWORDS);

  // Multi-skill query (e.g. "does he know FastAPI and Docker" or "Python, React, and Java")
  if (knownMatches.length >= 2 || (knownMatches.length >= 1 && unknownMatches.length >= 1)) {
    const matched = knownMatches.slice(0, 4).map((m) => m.entry);
    const missing = unknownMatches.slice(0, 3).map((u) => u.keyword);
    const parts = [
      `Yes, Neeraj works with ${matched.map((s) => (s.percent ? `${s.name} (${s.percent})` : s.name)).join(", ")}.`
    ];
    if (missing.length > 0) {
      parts.push(`He hasn't listed ${missing.join(", ")} on his resume.`);
    }
    return {
      text: parts.join(" "),
      richCard: {
        type: "role-fit",
        title: "Multi-Skill Check",
        verdict: missing.length === 0 ? "All Matched" : "Partial Match",
        matched: matched.map((s) => s.displayLabel),
        missing,
        highlights: matched.flatMap((s) => s.usedIn || []).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3),
      },
      followUps: ["Role fit check", "Filter skills by Docker", "ZKTeco experience"],
    };
  }

  const topKnown = knownMatches[0];
  const topUnknown = unknownMatches[0];

  if (topKnown && (!topUnknown || topKnown.score >= topUnknown.score) && topKnown.score >= listScore) {
    const s = topKnown.entry;
    const pct = s.percent ? ` He's rated at ${s.percent} proficiency.` : "";
    return {
      text: `Yes, Neeraj knows ${s.name}.${pct} ${s.extra}`,
      richCard: buildSkillCard(s),
      followUps: ["What are his full skills?", "ZKTeco experience", "Open Projects"],
    };
  }

  if (
    topUnknown &&
    topUnknown.score >= listScore &&
    scoreKeywords(q, SKILL_INTENT_WORDS) > 0
  ) {
    return {
      text: `Neeraj hasn't listed ${topUnknown.keyword} as one of his skills — he hasn't worked with it, or it isn't part of his current stack.`,
      followUps: ["What skills does he have?", "Role fit check"],
    };
  }

  if (listScore > 0) {
    return {
      text: "Python – 90%, FastAPI / Django – 85%, REST APIs – 85%, SQL & PostgreSQL – 85%, Frontend (HTML/CSS/JS) – 80%. He also works with React.js, Docker, AWS S3, JWT/RBAC, Git, AI Chat/RAG, Deep Learning + Genetic Algorithms, and has solved 160+ DSA problems on LeetCode. Ask me about any of these for more detail!",
      followUps: ["Does he know Docker?", "Role fit check", "Open Technical Arsenal"],
    };
  }
  return null;
}

// ══════════════════════════════════════════════════════════════════
// PROJECT CARD DATA (Synced with Projects.jsx)
// ══════════════════════════════════════════════════════════════════
const PROJECT_CARDS = {
  sentinel: {
    type: "project",
    id: "sentinel",
    title: "Sentinel",
    subtitle: "AI Agent Trust & Governance Layer",
    badge: "IBM Hackathon",
    metrics: ["<10ms", "Ed25519", "SHA-256"],
    tech: ["Python", "FastAPI", "React", "PostgreSQL", "Docker"],
    repo: "https://github.com/NEERAJ-2003/Sentinel",
  },
  "brain-tumor": {
    type: "project",
    id: "brain-tumor",
    title: "Brain Tumor Detection System",
    subtitle: "Deep CNN & Genetic Algorithm MRI Pipeline",
    badge: "ML System",
    metrics: ["96.4% Acc", "42ms", "2,500+ Scans"],
    tech: ["Python", "Deep Learning", "Genetic Algorithm", "OpenCV"],
    repo: "https://github.com/NEERAJ-2003",
  },
  traceo: {
    type: "project",
    id: "traceo",
    title: "Traceo",
    subtitle: "Cross-Platform Activity Telemetry Ecosystem",
    badge: "Fullstack System",
    metrics: ["4-in-1", "< 1s Sync", "Privacy First"],
    tech: ["FastAPI", "PostgreSQL", "React", "Chrome Ext", "SQLAlchemy"],
    repo: "https://github.com/poojakp2003/Traceo",
  },
  "check-balance": {
    type: "project",
    id: "check-balance",
    title: "Check Balance Web App",
    subtitle: "Real-Time Financial Ledger Engine",
    badge: "Web App",
    metrics: ["100% Score", "< 0.3s Load", "Vercel"],
    tech: ["JavaScript", "HTML5", "CSS3", "REST APIs"],
    liveUrl: "https://check-balance-pi.vercel.app/",
  },
};

// ══════════════════════════════════════════════════════════════════
// LIVE PORTFOLIO CONTROL (Agentic UI Commands)
// ══════════════════════════════════════════════════════════════════
const UI_ACTION_VERBS = /\b(switch|change|set|toggle|enable|turn\s+on|use|try|apply|open|show|go\s+to|scroll\s+to|navigate|jump\s+to|filter|search|highlight|preview|launch)\b/i;

function detectUiCommand(question, uiContext = {}) {
  const q = question.toLowerCase();
  const currentMode = uiContext.mode || "dark";
  const currentTheme = uiContext.theme || "cobalt";
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // 0. Query current mode / theme status
  if (
    !UI_ACTION_VERBS.test(q) &&
    /\b(current|active|which|what)\b.*\b(theme|mode|appearance|color\s*scheme)\b/i.test(q)
  ) {
    return {
      text: `Currently in ${cap(currentMode)} mode with the ${cap(currentTheme)} accent theme.`,
      uiCommand: null,
    };
  }

  if (!UI_ACTION_VERBS.test(q)) return null;

  // 1 & 2. Combined or Single Color Mode + Accent Theme Switches
  const THEME_ALIASES = [
    { id: "cobalt", words: ["cobalt", "blue"] },
    { id: "emerald", words: ["emerald", "green"] },
    { id: "violet", words: ["violet", "purple"] },
    { id: "amber", words: ["amber", "orange", "gold", "yellow"] },
  ];
  let requestedTheme = null;
  for (const t of THEME_ALIASES) {
    if (t.words.some((w) => hasWord(q, w))) {
      requestedTheme = t.id;
      break;
    }
  }

  let requestedMode = null;
  const hasLightWord = hasWord(q, "light") || hasWord(q, "white");
  const hasDarkWord = hasWord(q, "dark") || hasWord(q, "black") || hasWord(q, "night");
  if (hasLightWord && /\b(light|white|mode|theme|accent)\b/i.test(q)) {
    requestedMode = "light";
  } else if (hasDarkWord && /\b(dark|black|night|mode|theme|accent)\b/i.test(q)) {
    requestedMode = "dark";
  }

  if (requestedMode && requestedTheme) {
    const modeAlready = requestedMode === currentMode;
    const themeAlready = requestedTheme === currentTheme;
    const modeLabel = cap(requestedMode);
    const themeLabel = cap(requestedTheme);

    if (modeAlready && themeAlready) {
      return {
        text: `Already in ${modeLabel} mode with the ${themeLabel} accent theme.`,
        uiCommand: null,
      };
    }
    if (modeAlready) {
      return {
        text: `Already in ${modeLabel} mode; switched the accent theme to ${themeLabel}.`,
        uiCommand: { event: "set-appearance", detail: { theme: requestedTheme }, keepChatOpen: true },
      };
    }
    if (themeAlready) {
      return {
        text: `Switched to ${modeLabel} mode (already using the ${themeLabel} accent).`,
        uiCommand: { event: "set-appearance", detail: { mode: requestedMode }, keepChatOpen: true },
      };
    }
    return {
      text: `Switched to ${modeLabel} mode with the ${themeLabel} accent theme.`,
      uiCommand: { event: "set-appearance", detail: { mode: requestedMode, theme: requestedTheme }, keepChatOpen: true },
    };
  }

  if (requestedTheme) {
    const label = cap(requestedTheme);
    if (currentTheme === requestedTheme) {
      return {
        text: `Already using the ${label} theme.`,
        uiCommand: null,
      };
    }
    return {
      text: `Switched the portfolio accent theme to ${label}.`,
      uiCommand: { event: `set-theme-${requestedTheme}`, keepChatOpen: true },
      followUps: ["Switch to light mode", "Try violet theme", "Tell me about Sentinel"],
    };
  }

  if (requestedMode) {
    const label = cap(requestedMode);
    if (currentMode === requestedMode) {
      return {
        text: `Already in ${label} mode.`,
        uiCommand: null,
      };
    }
    return {
      text: `Switched the portfolio to ${label} mode.`,
      uiCommand: { event: `set-mode-${requestedMode}`, keepChatOpen: true },
    };
  }

  if (/\b(toggle\s*(mode|theme)|switch\s*mode)\b/i.test(q)) {
    const nextModeLabel = currentMode === "dark" ? "Light" : "Dark";
    return {
      text: `Switched the portfolio to ${nextModeLabel} mode.`,
      uiCommand: { event: "toggle-theme-mode", keepChatOpen: true },
      followUps: ["Try amber theme", "Show resume"],
    };
  }

  // 3. Filter Technical Arsenal (Skills)
  const filterMatch = q.match(/(?:filter|search|highlight)\s+(?:skills|arsenal|tech)?\s*(?:by|for|with)?\s*([a-z0-9.+*/ -]{2,30})/i);
  if (filterMatch && /\b(skill|skills|arsenal)\b/i.test(q)) {
    const rawTerm = filterMatch[1].replace(/\b(in|on|skills|arsenal|section)\b/gi, "").trim();
    if (rawTerm.length >= 2) {
      return {
        text: `Filtered Technical Arsenal for "${rawTerm}" and scrolled to the Skills section.`,
        uiCommand: { event: "filter-skills", detail: { query: rawTerm }, keepChatOpen: true },
        followUps: ["Role fit check", "Open Projects"],
      };
    }
  }

  // 4. Open Specific Project Modal
  if (/\b(open|show|launch|view)\b/i.test(q)) {
    if (hasWord(q, "sentinel")) {
      return {
        text: "Opening Sentinel — AI Agent Trust & Governance Layer.",
        richCard: PROJECT_CARDS.sentinel,
        uiCommand: { event: "open-project-modal", detail: { id: "sentinel" }, keepChatOpen: false },
        followUps: ["Does he know FastAPI?", "Tell me about Traceo"],
      };
    }
    if (hasWord(q, "traceo")) {
      return {
        text: "Opening Traceo — Cross-Platform Productivity Telemetry.",
        richCard: PROJECT_CARDS.traceo,
        uiCommand: { event: "open-project-modal", detail: { id: "traceo" }, keepChatOpen: false },
        followUps: ["Does he know PostgreSQL?", "Open Sentinel"],
      };
    }
    if (hasWord(q, "brain tumor") || hasWord(q, "tumor") || hasWord(q, "tumour")) {
      return {
        text: "Opening the Brain Tumor Detection System modal.",
        richCard: PROJECT_CARDS["brain-tumor"],
        uiCommand: { event: "open-project-modal", detail: { id: "brain-tumor" }, keepChatOpen: false },
        followUps: ["Explore Architecture", "Open Traceo"],
      };
    }
    if (hasWord(q, "check balance")) {
      return {
        text: "Opening the Check Balance Web App modal.",
        richCard: PROJECT_CARDS["check-balance"],
        uiCommand: { event: "open-project-modal", detail: { id: "check-balance" }, keepChatOpen: false },
        followUps: ["All projects", "Contact Neeraj"],
      };
    }
    if (/\b(resume|cv)\b/i.test(q)) {
      return {
        text: "Opening Neeraj's PDF Resume preview.",
        uiCommand: { event: "open-resume-modal", keepChatOpen: false },
        followUps: ["Role fit check", "Contact details"],
      };
    }
    if (/\b(architecture|pipeline|clahe)\b/i.test(q)) {
      return {
        text: "Opening the interactive 4-stage Brain Tumor Architecture diagram.",
        uiCommand: { event: "open-arch-modal", keepChatOpen: false },
        followUps: ["Brain tumor accuracy", "Other projects"],
      };
    }
  }

  // 5. Section Navigation ("go to / scroll to / show ... section")
  const navTargets = [
    { re: /\b(api\s*playground|api\s*console|swagger)\b/i, href: "#api-playground", label: "REST API Console" },
    { re: /\b(developer\s*metrics|leetcode|github\s*graph|metrics)\b/i, href: "#metrics", label: "Developer Metrics" },
    { re: /\b(technical\s*arsenal|skills\s*section|open\s*skills)\b/i, href: "#skills", label: "Technical Arsenal" },
    { re: /\b(experience\s*section|milestones|go\s+to\s+experience)\b/i, href: "#experience", label: "Experience & Education" },
    { re: /\b(projects\s*section|go\s+to\s+projects)\b/i, href: "#projects", label: "Featured Projects" },
    { re: /\b(contact\s*form|contact\s*section|go\s+to\s+contact)\b/i, href: "#contact", label: "Contact Section" },
    { re: /\b(about\s*section|go\s+to\s+about)\b/i, href: "#about", label: "About Section" },
  ];
  for (const nav of navTargets) {
    if (nav.re.test(q)) {
      return {
        text: `Scrolling to ${nav.label}.`,
        uiCommand: { href: nav.href, keepChatOpen: true },
        followUps: ["Preview Resume", "Ask about skills"],
      };
    }
  }

  return null;
}

// ══════════════════════════════════════════════════════════════════
// CONTACT ENGINE (Supports Multi-Channel Combined Queries)
// ══════════════════════════════════════════════════════════════════
const EMAIL_ONLY_KEYWORDS = ["email", "e-mail", "mail", "gmail", "mail id", "mail address",
  "email address", "email id", "send a mail", "send an email", "drop a mail", "drop an email",
  "mail him", "email him", "write to him", "write him an email", "your email", "his email",
  "gmail id", "gmail address"];
const PHONE_ONLY_KEYWORDS = ["phone number", "mobile number", "contact number", "cell number",
  "whatsapp number", "call number", "phone no", "mobile no", "his number", "your number",
  "call him", "phone him", "ring him", "dial", "give me his number", "give me the number",
  "what's his number", "whats his number", "mobile", "cell phone", "phone", "whatsapp"];
const GENERAL_CONTACT_KEYWORDS = ["contact", "connect", "reach", "reach out", "reach him",
  "get in touch", "touch base", "let's connect", "lets connect", "talk to him",
  "message him", "get hold of him", "how to contact", "how do i contact",
  "how can i contact", "how to reach", "contact info", "contact information",
  "contact details"];

function contactAnswer(question) {
  const q = question.toLowerCase();
  const emailScore = scoreKeywords(q, EMAIL_ONLY_KEYWORDS);
  const phoneScore = scoreKeywords(q, PHONE_ONLY_KEYWORDS);
  const generalScore = scoreKeywords(q, GENERAL_CONTACT_KEYWORDS);
  const hasGithub = hasWord(q, "github");
  const hasLinkedin = hasWord(q, "linkedin");
  const best = Math.max(emailScore, phoneScore, generalScore);
  if (best === 0) return { text: null, score: 0 };

  const channels = [];
  if (emailScore > 0) channels.push("email at devbyneeraj@gmail.com");
  if (phoneScore > 0) channels.push("phone/WhatsApp at +91 9744733146");
  if (hasGithub) channels.push("GitHub (github.com/NEERAJ-2003)");
  if (hasLinkedin) channels.push("LinkedIn (linkedin.com/in/neeraj-k-r-a1456b294)");

  if (channels.length >= 2) {
    return {
      text: `You can reach Neeraj via ${channels.join(", ")}.`,
      score: best + 1,
      followUps: ["Preview Resume", "Open Contact Form"],
    };
  }
  if (emailScore === best) {
    return { text: "You can email Neeraj at devbyneeraj@gmail.com.", score: best, followUps: ["His phone number", "LinkedIn & GitHub"] };
  }
  if (phoneScore === best) {
    return { text: "You can call or WhatsApp Neeraj at +91 9744733146.", score: best, followUps: ["His email address", "LinkedIn & GitHub"] };
  }
  return {
    text: "You can reach Neeraj by email at devbyneeraj@gmail.com or by phone/WhatsApp at +91 9744733146.",
    score: best,
    followUps: ["LinkedIn & GitHub", "Preview Resume"],
  };
}

// ══════════════════════════════════════════════════════════════════
// KNOWLEDGE BASE
// ══════════════════════════════════════════════════════════════════
const KB = [
  {
    keywords: [
      "sentinel", "sentinel project", "ibm bob", "bob hackathon", "agent governance",
      "trust layer", "cryptographic trust", "tell me about sentinel", "what is sentinel",
      "explain sentinel", "how did he build sentinel"
    ],
    answer: "Sentinel is an AI Agent Trust & Governance Layer built for IBM Bob (IBM Bob 2.0 Hackathon). It intercepts autonomous agent actions with FastAPI middleware (<10ms overhead), enforces rule-based policies, pauses high-risk steps for human approval, and records every event in a tamper-evident SHA-256 / Ed25519 audit chain visualized in React + PostgreSQL.",
    richCard: PROJECT_CARDS.sentinel,
    followUps: ["Open Sentinel project", "Does he know FastAPI?", "Tell me about Traceo"],
  },
  {
    keywords: ["btech", "b.tech", "college", "university", "degree", "graduat", "bachelor",
      "computer science", "engineering college", "which college", "where did he study",
      "where did you study", "which university", "engineering degree", "what did he study",
      "what course did he do", "his degree", "your degree", "college name", "university name",
      "which engineering", "b tech", "undergrad", "undergraduate"],
    answer: "Neeraj completed his B.Tech in Computer Science Engineering at APJ Abdul Kalam Technological University (2021 – 2025), graduating with a CGPA of 9.15.",
    followUps: ["ZKTeco experience", "His skills", "Preview Resume"],
  },
  {
    keywords: ["12th", "plus two", "higher secondary", "school", "intermediate", "10th", "schooling",
      "high school", "senior secondary", "pre-degree", "class 12", "class 10", "hsc"],
    answer: "Neeraj completed his Higher Secondary Education (Computer Science stream) from 2019 to 2021, securing 98.3% in core subjects.",
    followUps: ["B.Tech degree & CGPA", "Current role"],
  },
  {
    keywords: ["education", "study", "qualification", "academic", "background", "education history",
      "educational qualification", "his qualifications", "academic background", "academic history",
      "educational background", "his education", "your education", "school and college"],
    answer: "Education: B.Tech in Computer Science Engineering, APJ Abdul Kalam Technological University (2021–2025, CGPA 9.15). Before that, Higher Secondary Education in Computer Science (2019–2021, 98.3%).",
    followUps: ["ZKTeco experience", "Featured projects"],
  },
  {
    keywords: ["cgpa", "gpa", "what is his cgpa", "what was his cgpa", "final cgpa", "b.tech cgpa"],
    answer: "Neeraj graduated with a CGPA of 9.15 in his B.Tech (Computer Science Engineering, 2021–2025)."
  },
  {
    keywords: ["percentage", "12th marks", "12th percentage", "higher secondary marks", "plus two marks",
      "hsc percentage", "what percentage did he get", "school percentage"],
    answer: "Neeraj scored 98.3% in his Higher Secondary core subjects (Computer Science stream, 2019–2021)."
  },
  {
    keywords: ["marks", "grade", "score in", "how did he score", "academic performance", "academic scores"],
    answer: "Neeraj graduated with a CGPA of 9.15 in his B.Tech, and scored 98.3% in his Higher Secondary core subjects."
  },
  {
    keywords: ["current job", "current role", "current company", "where does he work", "where do you work",
      "working now", "present job", "currently doing", "career milestones", "milestones",
      "current position", "current employer", "which company does he work for", "present company",
      "what is he doing now", "what does he do currently", "current designation", "zkteco"],
    answer: "Neeraj is currently working as a Software Engineer Trainee at ZKTeco India, Bengaluru (Feb 2026 – Present). He works on two enterprise systems: an AI-Powered Organization Management Platform (FastAPI, React, PostgreSQL, AWS S3, JWT/RBAC, Docker, AI Chat) and a biometric-integrated Time & Attendance Management System (Python, Django, DRF, SQL).",
    followUps: ["Does he know Docker?", "Role fit check", "Featured projects"],
  },
  {
    keywords: ["how long", "since when", "years of experience", "how many years", "experience duration",
      "started working", "when did he start working", "total experience", "work experience duration"],
    answer: "Neeraj has been working as a Software Engineer Trainee at ZKTeco India since February 2026, following his Full Stack with Python internship at Cloud Innovations and B.Tech CSE (2021–2025)."
  },
  {
    keywords: ["work", "job", "experience", "company", "employ", "trainee", "career", "role",
      "designation", "profession", "internship", "his job", "your job", "professional experience",
      "job title", "what is his job", "what does he do for work", "occupation", "employment"],
    answer: "Neeraj is currently a Software Engineer Trainee at ZKTeco India (Feb 2026 – Present), building FastAPI & Django backends, REST APIs, PostgreSQL schemas, AWS S3 storage, and biometric attendance sync. Earlier, he interned as a Full Stack with Python Intern at Cloud Innovations.",
    followUps: ["What skills does he have?", "Sentinel project", "Preview Resume"],
  },
  {
    keywords: [
      "brain tumor", "brain tumor project", "brain tumour", "tumor detection", "tumour detection",
      "mri project", "medical ai project", "medical imaging project", "tell me about brain tumor",
      "explain brain tumor", "how did you build brain tumor", "what is brain tumor project"
    ],
    answer: "Brain Tumor Detection System — a medical imaging solution that detects brain tumors from MRI scans using CNNs for deep spatial feature extraction and Genetic Algorithms for weight optimization. It reaches 96.4% test accuracy with 42ms inference time. You can explore the interactive 4-stage Architecture modal on this page!",
    richCard: PROJECT_CARDS["brain-tumor"],
    followUps: ["Open architecture diagram", "Tell me about Sentinel"],
  },
  {
    keywords: [
      "architecture", "pipeline", "system design", "system architecture", "workflow",
      "mri pipeline", "how does brain tumor work", "tumor pipeline", "clahe", "cnn extraction",
      "genetic algorithm", "optimizer", "diagnostic output", "4 stages", "four stages"
    ],
    answer: "The Brain Tumor System features a 4-stage pipeline: 1) MRI Preprocessing (skull stripping, CLAHE contrast enhancement, 224x224 normalization), 2) Deep CNN Feature Extraction (multi-layer convolutions capturing deep morphological tumor signatures), 3) Genetic Algorithm Optimizer (metaheuristic feature selection reducing vector dimension by 38%), and 4) Diagnostic Output (tumor classification with 96.4% test accuracy and 42ms inference latency). Click 'Explore Architecture' to view the interactive diagram!",
    followUps: ["Open architecture diagram", "All projects"],
  },
  {
    keywords: [
      "api playground", "rest api console", "swagger", "openapi", "api console",
      "mock api", "test api", "curl snippets"
    ],
    answer: "Neeraj's portfolio features an interactive REST API Console where you can test simulated backend endpoints, view status codes, response headers, latency metrics, and cURL snippets in real-time.",
    followUps: ["Go to API Playground", "Does he know FastAPI?"],
  },
  {
    keywords: [
      "traceo", "traceo project", "activity tracker", "productivity tracker",
      "desktop agent", "chrome extension", "telemetry", "tell me about traceo",
      "explain traceo", "how did you build traceo", "what is traceo"
    ],
    answer: "Traceo is an end-to-end activity and productivity tracking ecosystem. It integrates a native Python Win32 daemon (monitoring foreground window intervals with offline disk queuing), a Chrome Manifest V3 extension (tracking web dwell time & YouTube learning), and a FastAPI + PostgreSQL backend feeding a real-time React analytics dashboard with strict user privacy controls. GitHub: github.com/poojakp2003/Traceo",
    richCard: PROJECT_CARDS.traceo,
    followUps: ["Open Traceo project", "Tell me about Sentinel"],
  },
  {
    keywords: [
      "check balance", "check balance project", "balance project", "balance app",
      "account balance project", "explain check balance", "tell me about check balance", "check balance live"
    ],
    answer: "Check Balance is an interactive financial ledger web app allowing users to audit balances with zero-latency optimistic UI updates. Deployed live on Vercel at check-balance-pi.vercel.app.",
    richCard: PROJECT_CARDS["check-balance"],
    followUps: ["Open Check Balance", "All projects"],
  },
  {
    keywords: [
      "projects", "project", "what projects", "what are your projects", "what projects has he done",
      "projects has he built", "list projects", "show projects", "tell me about projects", "tell me about your projects",
      "tell me about his projects", "featured projects", "main projects"
    ],
    answer: "Neeraj's featured projects include: 1) Sentinel (AI Agent Trust & Governance Layer for IBM Bob), 2) Brain Tumor Detection System (medical ML pipeline with CNNs and Genetic Algorithms, 96.4% accuracy), 3) Traceo (cross-platform productivity telemetry ecosystem with Python daemon, Chrome extension, FastAPI backend, and React dashboard), and 4) Check Balance (real-time financial auditing web app).",
    followUps: ["Tell me about Sentinel", "Tell me about Traceo", "Open Projects"],
  },
  {
    keywords: [
      "all projects", "more projects", "other projects", "github repo", "repositories",
      "full project list", "see all his work", "browse projects", "project portfolio"
    ],
    answer: "You can browse all of Neeraj's projects on GitHub: github.com/NEERAJ-2003?tab=repositories"
  },
  {
    keywords: ["hire", "hiring", "available for work", "open to work", "freelance", "opportunit",
      "looking for a job", "recruit", "collaborat", "is he open to opportunities",
      "is he looking for a job", "can we hire him", "interested in working with us",
      "job opening", "vacancy", "would he consider", "open to relocation", "willing to relocate",
      "open to remote work", "remote opportunities", "full time role", "part time role"],
    answer: "Neeraj is open to new opportunities and collaborations — the best way to reach out is via email at devbyneeraj@gmail.com or connect on LinkedIn: linkedin.com/in/neeraj-k-r-a1456b294",
    followUps: ["Role fit check", "Preview Resume", "Contact details"],
  },
  {
    keywords: ["why should we hire", "why hire him", "why should i hire", "what makes him a good fit",
      "what makes him stand out", "unique strengths", "why is he a good candidate"],
    answer: "Neeraj combines strong Python/FastAPI/Django backend skills (90%/85%) with REST API and PostgreSQL expertise (85%), AWS S3 & Docker experience at ZKTeco India, a 9.15 CGPA, 160+ LeetCode problems solved, and AI/ML project delivery — making him a strong fit for backend or full-stack roles.",
    followUps: ["Role fit check", "ZKTeco experience"],
  },
  {
    keywords: ["where is he based", "where is he located", "location", "based in", "live in", "city",
      "from where", "where does he live", "which city", "current location", "his address",
      "where is he from", "hometown"],
    answer: "Neeraj is based in Bengaluru, India, where he currently works at ZKTeco India."
  },
  {
    keywords: ["github", "linkedin", "instagram", "profile link", "social media", "social links",
      "his github", "his linkedin", "his instagram", "find him on linkedin", "find him on github",
      "social profiles", "online presence"],
    answer: "GitHub: github.com/NEERAJ-2003 | LinkedIn: linkedin.com/in/neeraj-k-r-a1456b294 | Instagram: @_neeraj.kr_"
  },
  {
    keywords: ["whatsapp"],
    answer: "You can message Neeraj on WhatsApp at +91 9744733146, or via wa.me/9744733146."
  },
  {
    keywords: ["who is", "about him", "introduce", "tell me about", "what does he do",
      "what does neeraj do", "architecting logic", "give me an intro", "brief about him",
      "tell me about neeraj", "describe him", "his profile", "his background story", "his intro",
      "elevator pitch", "summary about him"],
    answer: "This is Neeraj KR — a Software Engineer specializing in FastAPI, Django, REST APIs, React, PostgreSQL, and AWS S3, currently working as a Software Engineer Trainee at ZKTeco India.",
    followUps: ["ZKTeco experience", "Role fit check", "Featured projects"],
  },
  {
    keywords: [
      "his name", "full name", "what is his name", "what's his name", "whats his name",
      "what is neeraj's name", "whats neerajs name", "neeraj's name", "neerajs name", "neeraj name",
      "developer name", "creator name", "author name", "who built this portfolio",
      "what is the developer's name", "whats the developers name", "name of the developer"
    ],
    answer: "His name is Neeraj KR."
  },
  {
    keywords: ["leetcode", "problems solved", "coding practice", "competitive coding",
      "how many leetcode problems", "leetcode profile", "leetcode stats", "leetcode rank"],
    answer: "Neeraj has solved 160+ problems on LeetCode as part of sharpening his data structures and algorithms skills."
  },
  {
    keywords: ["achievement", "achievements", "stats", "highlight", "accomplishment", "his stats", "quick stats",
      "key numbers", "at a glance", "his achievements", "notable achievements", "accolades",
      "awards", "recognition"],
    answer: "Quick stats: 160+ LeetCode problems solved, 9+ projects built, 9.15 CGPA in B.Tech."
  },
  {
    keywords: ["resume", "cv", "download resume", "download cv", "can i get his resume",
      "share his resume", "resume link", "cv link", "send resume", "view resume", "preview resume", "see his resume"],
    answer: "You can preview and download Neeraj's official resume right on this portfolio by clicking 'Preview Resume' in the hero or using the action button below! You can also reach him via email at devbyneeraj@gmail.com."
  },
  {
    keywords: ["dino game", "the game", "play the game", "survive game", "what is this game",
      "hidden game", "easter egg", "can you survive"],
    answer: "That's a little Chrome-dino-style mini game built right into the Contact section — tap or press Enter/Space to jump over obstacles and try to beat the high score!"
  },
  {
    keywords: [
      "what is your name", "whats your name", "what's your name", "your name", "who are you",
      "are you ai", "are you a bot", "are you human", "your name freya",
      "what is freya", "who is freya", "are you real", "what should i call you", "name of bot", "bot name"
    ],
    answer: "I'm Freya, an AI assistant built into Neeraj's portfolio. I can answer questions about his resume, evaluate role fit, show project cards, and even control themes or sections on this page!"
  },
  {
    keywords: ["salary", "expected salary", "ctc", "compensation", "pay expectations", "notice period"],
    answer: "That's best discussed directly with Neeraj — reach out via email at devbyneeraj@gmail.com or phone/WhatsApp at +91 9744733146 and he can go over specifics with you."
  },
];

function bestKBMatch(q) {
  let best = null, bestScore = 0;
  for (const entry of KB) {
    const sc = scoreKeywords(q, entry.keywords);
    if (sc > bestScore) { best = entry; bestScore = sc; }
  }
  return { entry: best, score: bestScore };
}

export function getGreeting() {
  const h = new Date().getHours();
  if (h >= 6 && h < 12) return "Good Morning";
  if (h >= 12 && h < 16) return "Good Afternoon";
  if (h >= 16 && h < 19) return "Good Evening";
  return "Good Night";
}

// ── Smalltalk ──
const GREETING_REGEX = /\b(h+e*l+o+|h+i+|h+e+y+|h+a+i+|y+o+|h+o+l+a+|h+o+w+d+y+|w+a+s+s*u+p+|s+u+p+|w+h+a+t+s+u+p+|g+r+e+e+t+i+n+g+s*|n+a+m+a+s+t+e+|h+i+y+a+)\b/i;

const SMALLTALK = [
  {
    keywords: ["rate neeraj", "rate your creator", "how super is neeraj", "is he super"],
    answer: "Now im not ready to rate my creator"
  },
  {
    keywords: ["your current build version", "your version", "version", "what is your version", "whats your version", "what version", "which version", "current version", "freya version", "app version", "build version", "model version", "v2.0.0", "v1.1.0", "v1.0"],
    answer: "v2.1.0"
  },
  {
    keywords: ["who made you", "who created you", "who is your creator", "worked on you"],
    answer: "Neeraj build me as his ai assistant..."
  },
  {
    keywords: ["when he builded you", "when builded you", "date you created", "created date", "your build date"],
    answer: "August 2026"
  },
  {
    keywords: ["good morning", "morning"],
    answer: "Hey, good morning, I'm Freya. Have a nice day..."
  },
  {
    keywords: ["good afternoon", "afternoon"],
    answer: "Hey, good afternoon, I'm Freya."
  },
  {
    keywords: ["good evening", "evening"],
    answer: "Hey, good evening, I'm Freya."
  },
  {
    keywords: ["good night", "night"],
    answer: "Hey, Good night sweet dreams..."
  },
  {
    keywords: ["how are you", "how's it going", "what's up", "how you doing", "hows it going", "how are u"],
    answer: "Doing great, thanks for asking! I'm here to answer questions about Neeraj's portfolio — what would you like to know?"
  },
  {
    keywords: ["thank", "thanks", "thx", "appreciate", "cheers", "much appreciated", "thank you"],
    answer: "You're welcome! Let me know if you'd like to know anything else about Neeraj's work."
  },
  {
    keywords: ["bye", "goodbye", "see you", "cya", "take care", "catch you later"],
    answer: "Take care! Feel free to reach out to Neeraj directly at devbyneeraj@gmail.com if you'd like to connect further."
  },
  {
    keywords: ["ok", "okay", "cool", "nice", "great", "alright", "got it", "sounds good"],
    answer: "Glad that helps! Anything else you'd like to know about Neeraj?"
  },
  {
    isGreeting: true,
    keywords: [
      "hi", "hello", "hey", "yo", "hiya", "howdy", "hlo", "hloo", "hlooo", "helo",
      "helloo", "helllo", "heyy", "heyyy", "hii", "hiii", "hiiii", "hallo", "hai",
      "haai", "hola", "namaste", "sup", "wassup", "whatsup", "greetings"
    ],
    getAnswer: () => `${getGreeting()}! I'm Freya. Ask me anything about the portfolio.`
  },
];

function smalltalkMatch(q) {
  for (const entry of SMALLTALK) {
    if (entry.isGreeting && GREETING_REGEX.test(q)) return entry;
    if (entry.keywords.some((k) => hasWord(q, k))) return entry;
  }
  return null;
}

const PORTFOLIO_SCOPE = [
  "neeraj", "resume", "cv", "portfolio", "hire", "hiring", "available",
  "django", "python", "api", "sql", "postgresql", "postgres", "database",
  "backend", "frontend", "react", "fastapi", "docker", "aws", "s3", "git",
  "jwt", "rbac", "rag", "vercel", "linux", "sentinel", "traceo",
  "machine learning", "skill", "skills", "project", "projects", "contact",
  "connect", "email", "mail", "phone", "number", "github", "linkedin",
  "college", "university", "cgpa", "work", "job", "company", "experience",
  "leetcode", "freya", "architecture", "pipeline", "clahe", "system", "console"
];

const FALLBACK = "I can only help with the portfolio. Try rephrasing, or ask about Neeraj's skills, experience, projects, or role fit.";
const OFF_TOPIC = "That's outside what I can help with — I stick to questions about Neeraj's portfolio.";

// ══════════════════════════════════════════════════════════════════
// MAIN ANALYZER (Text + Rich Cards + Follow-Ups + Live UI Commands)
// ══════════════════════════════════════════════════════════════════
export function analyzeQuestion(question, uiContext = {}) {
  const corrected = normalizeTypos(question);
  const q = corrected.toLowerCase();

  // 1. Live portfolio UI actions (theme, mode, modal, skill filter, section scroll)
  const uiMatch = detectUiCommand(q, uiContext);
  if (uiMatch) {
    return {
      text: uiMatch.text,
      richCard: uiMatch.richCard || null,
      followUps: uiMatch.followUps || [],
      uiCommand: uiMatch.uiCommand || null,
      action: null,
    };
  }

  // 2. Recruiter Role-Fit / Multi-Skill Stack Match
  const roleFit = roleFitAnswer(q);
  if (roleFit) {
    return {
      text: roleFit.text,
      richCard: roleFit.richCard,
      followUps: roleFit.followUps,
      uiCommand: null,
      action: roleFit.action || null,
    };
  }

  // 3. Skills, Contact & KB competitive scoring
  const skillRes = skillsAnswer(corrected);
  const skillScore = skillRes ? 3 : 0;

  const contact = contactAnswer(corrected);
  const kb = bestKBMatch(q);

  const best = Math.max(skillScore, contact.score, kb.score);

  if (best > 0) {
    if (skillScore === best && skillRes) {
      return {
        text: skillRes.text,
        richCard: skillRes.richCard || null,
        followUps: skillRes.followUps || [],
        uiCommand: null,
        action: null,
      };
    }
    if (contact.score === best && contact.text) {
      return {
        text: contact.text,
        richCard: null,
        followUps: contact.followUps || [],
        uiCommand: null,
        action: null,
      };
    }
    if (kb.score === best && kb.entry) {
      return {
        text: kb.entry.answer,
        richCard: kb.entry.richCard || null,
        followUps: kb.entry.followUps || [],
        uiCommand: null,
        action: null,
      };
    }
  }

  const smalltalk = smalltalkMatch(q);
  if (smalltalk) {
    return {
      text: smalltalk.getAnswer ? smalltalk.getAnswer() : smalltalk.answer,
      richCard: null,
      followUps: smalltalk.isGreeting ? ["ZKTeco experience", "Role fit check", "Featured projects"] : [],
      uiCommand: null,
      action: null,
    };
  }

  return {
    text: PORTFOLIO_SCOPE.some((k) => hasWord(q, k)) ? FALLBACK : OFF_TOPIC,
    richCard: null,
    followUps: ["What are his skills?", "Featured projects", "Role fit check"],
    uiCommand: null,
    action: null,
  };
}

export function findAnswer(question, uiContext = {}) {
  return analyzeQuestion(question, uiContext).text;
}

export function isSmalltalk(question) {
  const q = normalizeTypos(question).toLowerCase();
  const smalltalk = smalltalkMatch(q);
  if (!smalltalk) return false;

  const skillRes = skillsAnswer(q);
  const skillScore = skillRes ? 3 : 0;
  const contact = contactAnswer(q);
  const kb = bestKBMatch(q);
  const best = Math.max(skillScore, contact.score, kb.score);

  return best === 0;
}

// Strict chat-management intent detector — never collides with portfolio KB
const CLEAR_CHAT_PATTERNS = [
  /\b(delete|clear|wipe|erase|remove|reset)\s*(this\s+|the\s+|my\s+|our\s+|all\s+)?(chat|chats|conversation|messages|history|session)\b/i,
  /\b(new|fresh)\s*(chat|session|conversation)\b/i,
];

const KB_GUARD_RE = /\b(project|projects|portfolio|build|built|architecture|fastapi|django|python|traceo|tumor|balance|sentinel)\b/i;

export function isClearChatCommand(question) {
  if (!question || typeof question !== "string") return false;
  if (KB_GUARD_RE.test(question)) return false;
  return CLEAR_CHAT_PATTERNS.some((re) => re.test(question));
}

export const THINKING_PHRASES = [
  "Thinking...",
  "Let me check...",
  "Looking that up...",
  "Digging through Neeraj's info...",
  "One sec...",
  "Give me a moment...",
  "Searching my notes...",
  "Piecing that together..."
];

export function pickThinkingPhrase(exclude) {
  let phrase;
  do {
    phrase = THINKING_PHRASES[Math.floor(Math.random() * THINKING_PHRASES.length)];
  } while (phrase === exclude && THINKING_PHRASES.length > 1);
  return phrase;
}
