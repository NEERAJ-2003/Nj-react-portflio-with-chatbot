const STACK = [
  "Python",
  "FastAPI",
  "Django",
  "REST APIs",
  "PostgreSQL",
  "Docker",
  "AWS S3",
  "SQL",
  "HTML5",
  "CSS3",
  "JavaScript",
  "React",
  "JWT & RBAC",
  "Git",
  "Linux",
  "AI / ML",
];

export default function TechMarquee() {
  // 4 copies total (two identical 2x halves) keeps the loop seamless with zero gap on ultra-wide screens
  const loop = [...STACK, ...STACK, ...STACK, ...STACK];
  return (
    <div className="marquee-wrap" aria-hidden="true">
      <div className="marquee-fade" />
      <div className="marquee-track">
        {loop.map((item, i) => (
          <span key={`${item}-${i}`} className="marquee-chip">
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
