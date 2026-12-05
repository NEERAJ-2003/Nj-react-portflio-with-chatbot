import { useCallback, useEffect, useState } from "react";
import SplashScreen from "./components/SplashScreen";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import TechMarquee from "./components/TechMarquee";
import About from "./components/About";
import Experience from "./components/Experience";
import Skills from "./components/Skills";
import Projects, { PROJECTS_DATA } from "./components/Projects";
import ApiPlayground from "./components/ApiPlayground";
import DeveloperMetrics from "./components/DeveloperMetrics";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import Chatbot from "./components/Chatbot";
import BackToTop from "./components/BackToTop";
import ToastHost from "./components/ToastHost";
import ResumeModal from "./components/ResumeModal";
import ProjectModal from "./components/ProjectModal";
import { triggerPixelTransition } from "./utils/pixelTransition";

export default function App() {
  const [splashDone, setSplashDone] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mode, setMode] = useState(() => localStorage.getItem("portfolio-mode") || "dark");
  const [theme, setTheme] = useState(() => localStorage.getItem("portfolio-theme") || "cobalt");
  const [resumeOpen, setResumeOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);

  const handleSplashDone = useCallback(() => {
    setSplashDone(true);
  }, []);

  // Reset scroll position on reload (when no anchor hash) & lock page scroll during splash
  useEffect(() => {
    if (!window.location.hash) {
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "manual";
      }
      window.scrollTo(0, 0);
    }
  }, []);

  useEffect(() => {
    if (splashDone) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevTouchAction = body.style.touchAction;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.touchAction = "none";

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.touchAction = prevTouchAction;
    };
  }, [splashDone]);

  function applyMode(newMode, originEvent = null, themeOverride = null) {
    if (newMode === mode && !themeOverride && originEvent !== false) return;
    const update = () => {
      setMode(newMode);
      localStorage.setItem("portfolio-mode", newMode);
      document.documentElement.setAttribute("data-mode", newMode);
      if (themeOverride) {
        applyTheme(themeOverride);
      }
    };

    if (originEvent === false) {
      update();
      return;
    }

    triggerPixelTransition({
      targetMode: newMode,
      currentTheme: themeOverride || theme,
      originEvent,
      onSwap: update,
      duration: 2400,
    });
  }

  function toggleMode(originEvent) {
    applyMode(mode === "dark" ? "light" : "dark", originEvent);
  }

  function applyTheme(newTheme) {
    setTheme(newTheme);
    localStorage.setItem("portfolio-theme", newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
  }

  useEffect(() => {
    applyMode(mode, false);
  }, []);

  useEffect(() => {
    applyTheme(theme, false);
  }, []);

  // Service worker
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("/service-worker.js").catch(console.error);
      });
    }
  }, []);

  // Scroll Progress
  useEffect(() => {
    function onScroll() {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? (window.scrollY / max) * 100 : 0);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Global event listeners for modal triggers
  useEffect(() => {
    function handleOpenResume() {
      setResumeOpen(true);
    }
    function handleOpenProject(e) {
      const id = e?.detail?.id;
      const match = PROJECTS_DATA.find((p) => p.id === id);
      if (match) setSelectedProject(match);
    }
    function handleSetThemeCobalt() {
      applyTheme("cobalt");
    }
    function handleSetThemeEmerald() {
      applyTheme("emerald");
    }
    function handleSetThemeViolet() {
      applyTheme("violet");
    }
    function handleSetThemeAmber() {
      applyTheme("amber");
    }
    function handleToggleThemeMode() {
      toggleMode();
    }
    function handleSetModeDark() {
      applyMode("dark");
    }
    function handleSetModeLight() {
      applyMode("light");
    }
    function handleSetAppearance(e) {
      const { mode: nextMode, theme: nextTheme } = e?.detail || {};
      if (nextMode && nextTheme && nextMode !== mode) {
        applyMode(nextMode, null, nextTheme);
      } else if (nextMode && nextMode !== mode) {
        applyMode(nextMode);
      } else if (nextTheme) {
        applyTheme(nextTheme);
      }
    }

    window.addEventListener("open-resume-modal", handleOpenResume);
    window.addEventListener("open-project-modal", handleOpenProject);
    window.addEventListener("set-theme-cobalt", handleSetThemeCobalt);
    window.addEventListener("set-theme-emerald", handleSetThemeEmerald);
    window.addEventListener("set-theme-violet", handleSetThemeViolet);
    window.addEventListener("set-theme-amber", handleSetThemeAmber);
    window.addEventListener("toggle-theme-mode", handleToggleThemeMode);
    window.addEventListener("set-mode-dark", handleSetModeDark);
    window.addEventListener("set-mode-light", handleSetModeLight);
    window.addEventListener("set-appearance", handleSetAppearance);

    return () => {
      window.removeEventListener("open-resume-modal", handleOpenResume);
      window.removeEventListener("open-project-modal", handleOpenProject);
      window.removeEventListener("set-theme-cobalt", handleSetThemeCobalt);
      window.removeEventListener("set-theme-emerald", handleSetThemeEmerald);
      window.removeEventListener("set-theme-violet", handleSetThemeViolet);
      window.removeEventListener("set-theme-amber", handleSetThemeAmber);
      window.removeEventListener("toggle-theme-mode", handleToggleThemeMode);
      window.removeEventListener("set-mode-dark", handleSetModeDark);
      window.removeEventListener("set-mode-light", handleSetModeLight);
      window.removeEventListener("set-appearance", handleSetAppearance);
    };
  }, [mode, theme]);

  return (
    <>
      {!splashDone && <SplashScreen onDone={handleSplashDone} />}
      <div className={[
        "transition-opacity duration-500",
        splashDone ? "opacity-100" : "opacity-0 pointer-events-none",
      ].join(" ")}>
        <div className="scroll-progress" style={{ width: `${progress}%` }} />
        <Navbar
          currentMode={mode}
          onToggleMode={toggleMode}
          currentTheme={theme}
          onSetTheme={applyTheme}
        />
        <Hero
          onOpenResume={() => setResumeOpen(true)}
        />
        <TechMarquee />
        <About />
        <Skills />
        <Projects onSelectProject={(p) => setSelectedProject(p)} />
        <ApiPlayground />
        <DeveloperMetrics />
        <Experience />
        <Contact />
        <Footer />

        {/* Interactive Overlays */}
        <Chatbot />
        <BackToTop />
        <ToastHost />

        {/* Modals */}
        <ResumeModal isOpen={resumeOpen} onClose={() => setResumeOpen(false)} />
        <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
      </div>
    </>
  );
}
