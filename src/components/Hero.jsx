import { useEffect, useRef, useState } from "react";

const PHRASES = ["Software Engineer", "Python Developer", "Problem Solver"];

export default function Hero({ onOpenResume }) {
  const canvasRef = useRef(null);
  const heroRef = useRef(null);
  const typingRef = useRef(null);
  const [clock, setClock] = useState("");

  // Light-cycling mesh canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = heroRef.current;
    const ctx = canvas.getContext("2d");
    let rafId;

    function resizeCanvas() {
      canvas.width = hero.offsetWidth;
      canvas.height = hero.offsetHeight;
    }
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const THEME_PALETTES = {
      cobalt: [
        [105, 156, 255],
        [156, 72, 234],
        [72, 180, 210],
        [220, 130, 255],
      ],
      emerald: [
        [0, 245, 160],
        [0, 229, 255],
        [16, 185, 129],
        [52, 211, 153],
      ],
      violet: [
        [191, 90, 242],
        [255, 82, 154],
        [147, 51, 234],
        [232, 121, 249],
      ],
      amber: [
        [255, 176, 32],
        [255, 107, 53],
        [245, 158, 11],
        [251, 191, 36],
      ],
    };

    const particles = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00035,
      vy: (Math.random() - 0.5) * 0.00035,
      r: 0.8 + Math.random() * 1.6,
    }));

    let t = 0;
    function lv(a, b, f) {
      return a + (b - a) * f;
    }

    function drawCanvas() {
      const activeTheme = document.documentElement.getAttribute("data-theme") || "cobalt";
      const colors = THEME_PALETTES[activeTheme] || THEME_PALETTES.cobalt;
      const W = canvas.width,
        H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      t += 0.003;
      const cycleLen = Math.PI * 2;
      const phase = (t % (cycleLen * colors.length)) / cycleLen;
      const fromIdx = Math.floor(phase) % colors.length;
      const toIdx = (fromIdx + 1) % colors.length;
      const raw = phase - Math.floor(phase);
      const smooth = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
      const col = colors[fromIdx].map((v, i) => Math.round(lv(v, colors[toIdx][i], smooth)));

      particles.forEach((p) => {
        p.x += p.vx + Math.sin(t + p.y * 8) * 0.00008;
        p.y += p.vy + Math.cos(t + p.x * 8) * 0.00008;
        if (p.x < 0) p.x = 1;
        if (p.x > 1) p.x = 0;
        if (p.y < 0) p.y = 1;
        if (p.y > 1) p.y = 0;
      });

      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        const ax = a.x * W;
        const ay = a.y * H;
        ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},0.45)`;
        ctx.beginPath();
        ctx.arc(ax, ay, a.r, 0, Math.PI * 2);
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = ax - b.x * W;
          const dy = ay - b.y * H;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${0.18 * (1 - dist / 120)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(b.x * W, b.y * H);
            ctx.stroke();
          }
        }
      }

      rafId = requestAnimationFrame(drawCanvas);
    }
    drawCanvas();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, []);

  // Typing effect
  useEffect(() => {
    const el = typingRef.current;
    let phraseIndex = 0,
      charIndex = 0,
      isDeleting = false,
      typeSpeed = 100;
    let timer;

    function type() {
      const cur = PHRASES[phraseIndex];
      if (isDeleting) {
        el.textContent = cur.substring(0, charIndex - 1);
        charIndex--;
        typeSpeed = 50;
      } else {
        el.textContent = cur.substring(0, charIndex + 1);
        charIndex++;
        typeSpeed = 150;
      }
      if (!isDeleting && charIndex === cur.length) {
        isDeleting = true;
        typeSpeed = 2000;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        phraseIndex = (phraseIndex + 1) % PHRASES.length;
        typeSpeed = 500;
      }
      timer = setTimeout(type, typeSpeed);
    }
    type();

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    function tick() {
      setClock(
        new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }).format(new Date())
      );
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <section ref={heroRef} className="relative min-h-[100dvh] md:min-h-screen flex items-center justify-center pt-20 overflow-hidden" id="home">
      <canvas id="hero-canvas" ref={canvasRef} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 w-full relative z-10 text-center min-w-0">
        <div className="hero-enter flex flex-wrap items-center justify-center gap-3 mb-8">
          <span className="status-pill">
            <span className="status-dot" />
            Open to roles
          </span>
          <span className="status-pill">Bengaluru · {clock || "--:--"} IST</span>
        </div>
        <h1
          className="hero-name text-on-surface mb-6 leading-none drop-shadow-2xl sm:whitespace-nowrap"
          style={{ fontSize: "clamp(1.75rem, 8.2vw, 8.5rem)" }}
        >
          NEERAJ
          <span className="text-transparent bg-clip-text bg-gradient-to-br from-primary via-primary-dim to-tertiary inline-block filter drop-shadow-[0_0_30px_var(--theme-accent-glow)]">
            &nbsp;KR
          </span>
        </h1>

        <div className="hero-enter hero-enter-delay text-xl sm:text-2xl md:text-4xl font-mono text-on-surface-variant mb-10 sm:mb-12 min-h-[3rem] flex items-center justify-center tracking-tight">
          <span className="typing-container text-primary font-medium min-h-[1.5em]" ref={typingRef} id="typing-text">
            Python Developer
          </span>
        </div>

        <div className="hero-enter hero-enter-cta flex flex-col sm:flex-row justify-center items-center gap-4 md:gap-6">
          <a
            className="btn-shine w-52 sm:w-48 py-3.5 sm:py-4 rounded-xl bg-gradient-to-r from-primary to-tertiary-dim text-on-primary-container font-bold shadow-2xl neon-glow-primary hover:scale-105 transition-all duration-300 text-sm font-label flex items-center justify-center gap-2"
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              window.dispatchEvent(new CustomEvent("portfolio-navigate", { detail: "#contact" }));
              document.querySelector("#contact")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <span className="material-symbols-outlined text-base">send</span>
            <span>Connect</span>
          </a>
          <button
            onClick={onOpenResume}
            className="btn-shine w-52 sm:w-48 py-3.5 sm:py-4 rounded-xl bg-surface-container hover:bg-surface-container-high border border-primary/30 text-on-surface font-bold shadow-2xl hover:scale-105 transition-all duration-300 text-sm font-label flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-base text-primary">description</span>
            <span>Preview Resume</span>
          </button>
        </div>
      </div>
    </section>
  );
}
