/**
 * Fine Sand Disintegration & Text Convergence Engine
 * ─────────────────────────────────────────────────────────────────────────
 * 1. Disintegrates chat message bubbles into hundreds of ultra-fine sand grains
 *    peeling away in an erosion wave and drifting into the breeze.
 * 2. The sand grains animatically swirl, curve, and converge into the center
 *    to assemble and generate the Claude-style greeting text:
 *    "✦ [Greeting], Neeraj" + "Ask me anything about the portfolio"
 * 3. Once fully formed with a luminous sand shimmer, cleanly hands over
 *    to the real DOM greeting component.
 * ─────────────────────────────────────────────────────────────────────────
 */

function sampleGreetingTextTargets(W, H, greetingText) {
  const offscreen = document.createElement("canvas");
  offscreen.width = W;
  offscreen.height = H;
  const offCtx = offscreen.getContext("2d");
  if (!offCtx) return [];

  offCtx.textAlign = "center";
  offCtx.textBaseline = "middle";

  const centerY = H / 2 - 13;

  // Match .freya-greeting-text & .freya-greeting-sub typography
  const fullTitle = `✦  ${greetingText}`;
  offCtx.fillStyle = "#ffffff";
  offCtx.font = '600 20px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif';
  offCtx.fillText(fullTitle, W / 2, centerY);

  const titleMetrics = offCtx.measureText(fullTitle);
  const starThresholdX = W / 2 - titleMetrics.width / 2 + 28;

  offCtx.font = '400 12.5px -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", sans-serif';
  offCtx.fillText("Ask me anything about the portfolio", W / 2, centerY + 28);

  const imgData = offCtx.getImageData(0, 0, W, H).data;
  const rawTargets = [];

  for (let py = 0; py < H; py += 2) {
    for (let px = 0; px < W; px += 2) {
      const alpha = imgData[(py * W + px) * 4 + 3];
      if (alpha > 80) {
        const isTitle = py < centerY + 14;
        rawTargets.push({
          x: px,
          y: py,
          isTitle,
          isStar: isTitle && px < starThresholdX,
        });
      }
    }
  }

  for (let i = rawTargets.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = rawTargets[i];
    rawTargets[i] = rawTargets[j];
    rawTargets[j] = tmp;
  }

  const MAX_TARGETS = 820;
  return rawTargets.length > MAX_TARGETS ? rawTargets.slice(0, MAX_TARGETS) : rawTargets;
}

export function triggerVaporize({
  container,
  onRevealGreeting,
  onComplete,
  accentColor = "#699cff",
  greetingText = "Good evening",
}) {
  if (!container) {
    onComplete?.();
    return () => {};
  }

  const containerRect = container.getBoundingClientRect();
  const bubbles = container.querySelectorAll(".chat-msg");

  if (!bubbles.length) {
    onComplete?.();
    return () => {};
  }

  const W = container.clientWidth;
  const H = container.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const initialScrollTop = container.scrollTop;

  // Capture visible bubble bounds relative to the visible viewport of container
  const bubbleList = Array.from(bubbles);
  const visibleBounds = [];
  for (const bubble of bubbleList) {
    const rect = bubble.getBoundingClientRect();
    const bx = Math.max(0, rect.left - containerRect.left);
    const by = Math.max(0, rect.top - containerRect.top);
    const br = Math.min(W, rect.right - containerRect.left);
    const bb = Math.min(H, rect.bottom - containerRect.top);
    if (br - bx > 6 && bb - by > 6) {
      visibleBounds.push({
        bx,
        by,
        bw: br - bx,
        bh: bb - by,
        isUser: bubble.classList.contains("user"),
      });
    }
  }

  if (visibleBounds.length === 0) {
    visibleBounds.push({ bx: W * 0.15, by: H * 0.25, bw: W * 0.7, bh: H * 0.4, isUser: false });
  }

  // Lock scroll during the animation so canvas stays aligned with viewport
  const prevOverflowY = container.style.overflowY;
  container.style.overflowY = "hidden";

  // Fade out all labels, action buttons, and extra elements immediately
  const extras = container.querySelectorAll("button, .ai-thinking-wrap, .freya-teaser-pill, .freya-msg-label");
  extras.forEach((el) => {
    el.style.transition = "opacity 0.2s ease";
    el.style.opacity = "0";
  });

  // Dissolve DOM message bubbles smoothly
  bubbleList.forEach((bubble) => {
    bubble.style.transition =
      "opacity 0.36s cubic-bezier(0.25, 1, 0.5, 1), transform 0.4s ease-out, filter 0.4s ease-out";
    const isUser = bubble.classList.contains("user");
    bubble.style.transformOrigin = isUser ? "right center" : "left center";
    bubble.style.transform = "translateX(4px) translateY(-4px) scale(0.98)";
    bubble.style.opacity = "0";
    bubble.style.filter = "blur(5px)";
  });

  // Pin canvas directly over the currently scrolled viewport of #chat-messages
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = [
    "position:absolute",
    `top:${initialScrollTop}px`,
    "left:0",
    `width:${W}px`,
    `height:${H}px`,
    "pointer-events:none",
    "z-index:30",
    "will-change:opacity",
  ].join(";");

  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    container.style.overflowY = prevOverflowY;
    onComplete?.();
    return () => {};
  }
  ctx.scale(dpr, dpr);
  container.appendChild(canvas);

  const isLightMode =
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-mode") === "light";

  const targetPoints = sampleGreetingTextTargets(W, H, greetingText);

  const SAND_GOLD = [accentColor, "#ffd166", "#f4a261", "#ffeaa7"];
  const SAND_SILVER = [accentColor, "#cbd5e1", "#94a3b8", "#e2e8f0"];

  const totalGrains = Math.min(900, Math.max(targetPoints.length + 50, visibleBounds.length * 120));
  const sandGrains = Array.from({ length: totalGrains });

  const titleTargetColor = isLightMode ? "#0f172a" : "#f5f5f7";
  const subTargetColor = isLightMode ? "#475569" : "#a1a1aa";

  for (let i = 0; i < totalGrains; i++) {
    const b = visibleBounds[i % visibleBounds.length];
    const palette = b.isUser ? SAND_GOLD : SAND_SILVER;

    const px = b.bx + Math.random() * b.bw;
    const py = b.by + Math.random() * b.bh;

    const horizontalRatio = Math.max(0, Math.min(1, (px - b.bx) / b.bw));
    const startDelay = horizontalRatio * 180 + Math.random() * 60;
    const target = i < targetPoints.length ? targetPoints[i] : null;

    let targetColor = titleTargetColor;
    if (target?.isStar) {
      targetColor = accentColor;
    } else if (target && !target.isTitle) {
      targetColor = subTargetColor;
    }

    sandGrains[i] = {
      originX: px,
      originY: py,
      x: px,
      y: py,
      scatterX: px,
      scatterY: py,
      vx: (Math.random() - 0.2) * 1.45 + 0.65,
      vy: -Math.random() * 1.35 - 0.3,
      size: Math.random() * 0.75 + 1.35,
      alpha: Math.random() * 0.25 + 0.75,
      color: palette[i % palette.length],
      startDelay,
      gatherDelay: 380 + Math.random() * 200,
      convergeDuration: 760 + Math.random() * 260,
      arcOffset: (Math.random() - 0.5) * 40,
      flutterSpeed: Math.random() * 0.007 + 0.004,
      flutterPhase: Math.random() * Math.PI * 2,
      target,
      targetColor,
    };
  }

  const startTime = performance.now();
  const revealTime = 1650;
  const totalDuration = 1900;
  let greetingRevealed = false;
  let cancelled = false;
  let rafId = null;

  function cleanup() {
    if (cancelled) return;
    cancelled = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (canvas.parentNode) {
      canvas.remove();
    }
    container.style.overflowY = prevOverflowY;
    container.scrollTop = 0;
  }

  function render(now) {
    if (cancelled || !container.isConnected) {
      cleanup();
      onComplete?.();
      return;
    }

    const elapsed = now - startTime;
    ctx.clearRect(0, 0, W, H);

    // Mount real DOM greeting underneath once particles have locked into place
    if (!greetingRevealed && elapsed >= revealTime) {
      greetingRevealed = true;
      canvas.style.top = "0px";
      container.scrollTop = 0;
      onRevealGreeting?.();
    }

    for (let i = 0; i < totalGrains; i++) {
      const g = sandGrains[i];

      if (elapsed < g.startDelay) {
        ctx.fillStyle = g.color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(g.originX, g.originY, g.size, g.size);
        continue;
      }

      if (elapsed < g.gatherDelay) {
        const flightTime = elapsed - g.startDelay;
        g.x += g.vx;
        g.y += g.vy + Math.sin(flightTime * g.flutterSpeed + g.flutterPhase) * 0.28;
        g.vx *= 0.992;
        g.vy += 0.006;
        g.scatterX = g.x;
        g.scatterY = g.y;

        ctx.fillStyle = g.color;
        ctx.globalAlpha = g.alpha;
        ctx.fillRect(g.x, g.y, g.size, g.size);
        continue;
      }

      if (g.target) {
        const gatherElapsed = elapsed - g.gatherDelay;
        const p = Math.min(1, gatherElapsed / g.convergeDuration);
        const inv = 1 - p;
        const ease = 1 - inv * inv * inv;

        const arc = Math.sin(p * Math.PI) * g.arcOffset;
        g.x = g.scatterX + (g.target.x - g.scatterX) * ease + Math.cos(p * Math.PI * 0.5) * (g.arcOffset * 0.25);
        g.y = g.scatterY + (g.target.y - g.scatterY) * ease + arc;

        if (p > 0.6) {
          ctx.fillStyle = g.targetColor;
          ctx.globalAlpha = Math.min(1, 0.45 + ease * 0.55);
        } else {
          ctx.fillStyle = g.color;
          ctx.globalAlpha = Math.max(0.25, g.alpha * (1 - p * 0.25));
        }

        const currentSize = p >= 1 ? 1.6 : g.size;
        ctx.fillRect(g.x, g.y, currentSize, currentSize);
      } else if (g.alpha > 0.02) {
        g.x += g.vx * 0.4;
        g.y += g.vy * 0.4;
        g.alpha -= 0.02;
        if (g.alpha > 0.02) {
          ctx.fillStyle = g.color;
          ctx.globalAlpha = g.alpha;
          ctx.fillRect(g.x, g.y, g.size, g.size);
        }
      }
    }

    if (elapsed > revealTime) {
      canvas.style.opacity = String(Math.max(0, (totalDuration - elapsed) / (totalDuration - revealTime)));
    }

    if (elapsed < totalDuration) {
      rafId = requestAnimationFrame(render);
    } else {
      cleanup();
      onComplete?.();
    }
  }

  rafId = requestAnimationFrame(render);

  return () => {
    cleanup();
  };
}
