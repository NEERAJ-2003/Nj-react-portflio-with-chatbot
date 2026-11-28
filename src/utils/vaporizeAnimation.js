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

  // Title: e.g. "✦  Good evening"
  const fullTitle = `✦  ${greetingText}`;
  offCtx.fillStyle = "#ffffff";
  offCtx.font = '700 20px "Manrope", -apple-system, sans-serif';
  offCtx.fillText(fullTitle, W / 2, centerY);

  // Measure title to identify the star icon area
  const titleMetrics = offCtx.measureText(fullTitle);
  const starThresholdX = W / 2 - titleMetrics.width / 2 + 28;

  // Subtitle
  offCtx.font = '400 12px "Space Grotesk", -apple-system, sans-serif';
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

  // Shuffle so particles fill letters organically
  for (let i = rawTargets.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = rawTargets[i];
    rawTargets[i] = rawTargets[j];
    rawTargets[j] = tmp;
  }

  // Cap target count for guaranteed 60fps efficiency on mobile & desktop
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
    return;
  }

  const containerRect = container.getBoundingClientRect();
  const bubbles = container.querySelectorAll(".chat-msg");

  if (!bubbles.length) {
    onComplete?.();
    return;
  }

  const W = container.clientWidth;
  const H = container.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Capture visible bubble bounds BEFORE resetting scrollTop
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

  // Fallback if all bubbles were scrolled out of view
  if (visibleBounds.length === 0) {
    visibleBounds.push({ bx: W * 0.15, by: H * 0.25, bw: W * 0.7, bh: H * 0.4, isUser: false });
  }

  // Fade out any action buttons and extra elements immediately
  const extras = container.querySelectorAll("button, .ai-thinking-wrap, .freya-teaser-pill");
  extras.forEach((el) => {
    el.style.transition = "opacity 0.22s ease";
    el.style.opacity = "0";
  });

  // Dissolve DOM message bubbles smoothly
  bubbleList.forEach((bubble) => {
    bubble.style.transition =
      "opacity 0.4s cubic-bezier(0.25, 1, 0.5, 1), transform 0.45s ease-out, filter 0.45s ease-out";
    const isUser = bubble.classList.contains("user");
    bubble.style.transformOrigin = isUser ? "right center" : "left center";
    bubble.style.transform = "translateX(4px) translateY(-4px) scale(0.98)";
    bubble.style.opacity = "0";
    bubble.style.filter = "blur(5px)";
  });

  // Create hardware-accelerated canvas overlay inside the chat box
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = [
    "position:absolute",
    "top:0",
    "left:0",
    "width:100%",
    "height:100%",
    "pointer-events:none",
    "z-index:30",
    "will-change:opacity",
  ].join(";");

  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    onComplete?.();
    return;
  }
  ctx.scale(dpr, dpr);
  container.appendChild(canvas);

  const isLightMode =
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-mode") === "light";

  // Pre-generate target points that spell out the greeting
  const targetPoints = sampleGreetingTextTargets(W, H, greetingText);

  // Sand color variations for natural textured granular look
  const SAND_GOLD = [accentColor, "#ffd166", "#f4a261", "#ffeaa7"];
  const SAND_SILVER = [accentColor, "#cbd5e1", "#94a3b8", "#e2e8f0"];

  const totalGrains = Math.min(920, Math.max(targetPoints.length + 60, visibleBounds.length * 140));
  const sandGrains = Array.from({ length: totalGrains });

  const titleTargetColor = isLightMode ? "#0f172a" : "#f5f5f7";
  const subTargetColor = isLightMode ? "#475569" : "#a1a1aa";

  for (let i = 0; i < totalGrains; i++) {
    const b = visibleBounds[i % visibleBounds.length];
    const palette = b.isUser ? SAND_GOLD : SAND_SILVER;

    const px = b.bx + Math.random() * b.bw;
    const py = b.by + Math.random() * b.bh;

    const horizontalRatio = Math.max(0, Math.min(1, (px - b.bx) / b.bw));
    const startDelay = horizontalRatio * 200 + Math.random() * 70;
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
      vx: (Math.random() - 0.2) * 1.5 + 0.7,
      vy: -Math.random() * 1.4 - 0.35,
      size: Math.random() * 0.8 + 1.35,
      alpha: Math.random() * 0.25 + 0.75,
      color: palette[i % palette.length],
      startDelay,
      gatherDelay: 420 + Math.random() * 220,
      convergeDuration: 820 + Math.random() * 280,
      arcOffset: (Math.random() - 0.5) * 44,
      flutterSpeed: Math.random() * 0.007 + 0.004,
      flutterPhase: Math.random() * Math.PI * 2,
      target,
      targetColor,
    };
  }

  const startTime = performance.now();
  const revealTime = 1880;
  const totalDuration = 2120;
  let greetingRevealed = false;

  function render(now) {
    const elapsed = now - startTime;
    ctx.clearRect(0, 0, W, H);

    // Mount real DOM greeting underneath once particles have locked into place
    if (!greetingRevealed && elapsed >= revealTime) {
      greetingRevealed = true;
      container.scrollTop = 0;
      onRevealGreeting?.();
    }

    for (let i = 0; i < totalGrains; i++) {
      const g = sandGrains[i];

      // 1. Static in place before erosion peels off
      if (elapsed < g.startDelay) {
        ctx.fillStyle = g.color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(g.originX, g.originY, g.size, g.size);
        continue;
      }

      // 2. Flight / Wind Drift Phase
      if (elapsed < g.gatherDelay) {
        const flightTime = elapsed - g.startDelay;
        g.x += g.vx;
        g.y += g.vy + Math.sin(flightTime * g.flutterSpeed + g.flutterPhase) * 0.3;
        g.vx *= 0.992;
        g.vy += 0.006;
        g.scatterX = g.x;
        g.scatterY = g.y;

        ctx.fillStyle = g.color;
        ctx.globalAlpha = g.alpha;
        ctx.fillRect(g.x, g.y, g.size, g.size);
        continue;
      }

      // 3. Convergence / Combine Phase into Greeting Text
      if (g.target) {
        const gatherElapsed = elapsed - g.gatherDelay;
        const p = Math.min(1, gatherElapsed / g.convergeDuration);
        const inv = 1 - p;
        const ease = 1 - inv * inv * inv; // fast cubic-out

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

    // Cross-dissolve canvas out as the real DOM greeting fades in underneath
    if (elapsed > revealTime) {
      canvas.style.opacity = String(Math.max(0, (totalDuration - elapsed) / (totalDuration - revealTime)));
    }

    if (elapsed < totalDuration) {
      requestAnimationFrame(render);
    } else {
      canvas.remove();
      onComplete?.();
    }
  }

  requestAnimationFrame(render);
}
