import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { analyzeQuestion, getGreeting, isClearChatCommand } from "../chatbot/chatbotEngine";
import VoiceVisualizer from "./VoiceVisualizer";
import { triggerVaporize } from "../utils/vaporizeAnimation";

const CHAT_STORAGE_KEY = "freya-chat-messages";

function loadSavedMessages() {
  try {
    const raw = sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((m) => m && (m.sender === "user" || m.sender === "bot") && typeof m.text === "string" && m.text.trim().length > 0 && !m.confirmClear)
      .map((m) => ({ ...m, isStreaming: false }));
  } catch {
    return [];
  }
}

function RichMessageCard({ card, onUiAction }) {
  if (!card) return null;

  if (card.type === "project") {
    return (
      <div className="freya-rich-card">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <div className="min-w-0">
            <div className="text-xs font-headline font-bold text-on-surface truncate">
              {card.title}
            </div>
            <div className="text-[11px] text-on-surface-variant truncate">{card.subtitle}</div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30 shrink-0">
            {card.badge}
          </span>
        </div>

        <div className="flex flex-wrap gap-1 mb-2">
          {card.metrics.map((metric) => (
            <span
              key={metric}
              className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface"
            >
              {metric}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-outline-variant/25">
          <div className="flex flex-wrap gap-1 min-w-0">
            {card.tech.slice(0, 4).map((t) => (
              <span key={t} className="text-[10px] text-on-surface-variant font-mono">
                {t}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {card.repo && (
              <a
                href={card.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10.5px] font-medium text-on-surface-variant hover:text-primary"
              >
                GitHub
              </a>
            )}
            {card.liveUrl && (
              <a
                href={card.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10.5px] font-medium text-on-surface-variant hover:text-primary"
              >
                Live
              </a>
            )}
            <button
              type="button"
              onClick={() => onUiAction({ event: "open-project-modal", detail: { id: card.id }, closeChat: true })}
              className="text-[10.5px] font-semibold text-primary hover:underline cursor-pointer"
            >
              Details →
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (card.type === "skill") {
    return (
      <div className="freya-rich-card">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="min-w-0">
            <div className="text-xs font-headline font-bold text-on-surface truncate">
              {card.title}
            </div>
            <div className="text-[10.5px] text-on-surface-variant">{card.domain}</div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30 shrink-0">
            {card.badge}
          </span>
        </div>
        {card.usedIn.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {card.usedIn.slice(0, 3).map((u) => (
              <span
                key={u}
                className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface-variant"
              >
                {u}
              </span>
            ))}
          </div>
        )}
        <div className="flex justify-end pt-1 border-t border-outline-variant/25">
          <button
            type="button"
            onClick={() =>
              onUiAction({
                event: "filter-skills",
                detail: { domainId: card.domainId, skillName: card.filterQuery },
                closeChat: false,
              })
            }
            className="text-[10.5px] font-semibold text-primary hover:underline cursor-pointer"
          >
            View in Technical Arsenal →
          </button>
        </div>
      </div>
    );
  }

  if (card.type === "role-fit") {
    return (
      <div className="freya-rich-card">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-headline font-bold text-on-surface truncate">
            {card.title}
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30 shrink-0">
            {card.verdict}
          </span>
        </div>
        {card.matched?.length > 0 && (
          <div className="mb-1.5">
            <div className="text-[10px] text-on-surface-variant mb-1">Matched Stack:</div>
            <div className="flex flex-wrap gap-1">
              {card.matched.map((item) => (
                <span
                  key={item}
                  className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-primary/12 text-primary border border-primary/25"
                >
                  ✓ {item}
                </span>
              ))}
            </div>
          </div>
        )}
        {card.missing?.length > 0 && (
          <div className="mt-1.5">
            <div className="text-[10px] text-on-surface-variant mb-1">Not Listed:</div>
            <div className="flex flex-wrap gap-1">
              {card.missing.map((item) => (
                <span
                  key={item}
                  className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface-variant"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}

// ── AI Thinking Sparkle Cluster (matches 3-star reference design) ──────────────
function AiThinkingSparkle() {
  return (
    <span className="ai-thinking-wrap" aria-label="Freya is thinking">
      <svg
        className="ai-thinking-svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Main large outlined 4-point star on the left */}
        <path
          className="ai-star-main"
          d="M9.5 4.2L11.2 9.3L16.3 11L11.2 12.7L9.5 17.8L7.8 12.7L2.7 11L7.8 9.3L9.5 4.2Z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Top-right smaller filled 4-point star */}
        <path
          className="ai-star-top"
          d="M18.2 2.4L19.1 5.1L21.8 6L19.1 6.9L18.2 9.6L17.3 6.9L14.6 6L17.3 5.1L18.2 2.4Z"
          fill="currentColor"
        />
        {/* Bottom-right smaller filled 4-point star */}
        <path
          className="ai-star-bot"
          d="M18.2 13.8L19.1 16.5L21.8 17.4L19.1 18.3L18.2 21L17.3 18.3L14.6 17.4L17.3 16.5L18.2 13.8Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

// ── Code-card renderer ────────────────────────────────────────────────────────
const CODE_BLOCK_RE = /```(\w*)\n([\s\S]*?)```/g;

function CodeCard({ lang, code }) {
  const [copied, setCopied] = useState(false);
  const lines = code.split("\n");

  function handleCopy() {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div className="code-card rounded-xl overflow-hidden mt-2 mb-1 w-full font-mono text-xs leading-relaxed">
      {/* Header */}
      <div
        className="code-card-header flex items-center justify-between px-3 py-1.5"
        style={{ borderTop: "3px solid var(--color-primary)" }}
      >
        <span
          className="text-[11px] font-semibold uppercase tracking-widest"
          style={{ color: "var(--color-primary)" }}
        >
          {lang || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="text-[10px] px-2 py-0.5 rounded transition-all"
          style={{
            color: copied ? "var(--color-primary)" : "inherit",
            opacity: 0.7,
          }}
        >
          {copied ? "✓ copied" : "copy"}
        </button>
      </div>
      {/* Body */}
      <div className="flex overflow-x-auto">
        <div className="code-card-line-nums select-none px-2 py-3 text-right text-[11px] leading-relaxed min-w-[2.4rem]">
          {lines.map((_, i) => (
            <div key={i} className="leading-[1.6]">{i + 1}</div>
          ))}
        </div>
        <pre className="flex-1 px-3 py-3 whitespace-pre overflow-x-auto text-[12px] leading-[1.6] m-0">
          {code}
        </pre>
      </div>
    </div>
  );
}

function renderMessageContent(text, isStreaming = false) {
  // Only parse if the text has at least one complete code block
  if (!CODE_BLOCK_RE.test(text)) {
    return (
      <>
        <span>{text}</span>
        {isStreaming && <span className="freya-stream-dot" aria-hidden="true" />}
      </>
    );
  }

  const parts = [];
  let lastIndex = 0;
  CODE_BLOCK_RE.lastIndex = 0; // reset regex state after test

  let match;
  const re = new RegExp(CODE_BLOCK_RE.source, CODE_BLOCK_RE.flags);
  while ((match = re.exec(text)) !== null) {
    // Text before the code block
    if (match.index > lastIndex) {
      const before = text.slice(lastIndex, match.index).trim();
      if (before) parts.push(<span key={`t-${match.index}`}>{before}</span>);
    }
    parts.push(
      <CodeCard key={`c-${match.index}`} lang={match[1]} code={match[2].trimEnd()} />
    );
    lastIndex = match.index + match[0].length;
  }
  // Trailing text after last code block
  if (lastIndex < text.length) {
    const after = text.slice(lastIndex).trim();
    if (after) parts.push(<span key="t-end">{after}</span>);
  }
  return (
    <>
      {parts}
      {isStreaming && <span className="freya-stream-dot" aria-hidden="true" />}
    </>
  );
}


export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState(() => loadSavedMessages());
  const [isVaporizing, setIsVaporizing] = useState(false);
  const [skipGreetingAnim, setSkipGreetingAnim] = useState(false);
  const [input, setInput] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedTranscript, setRecordedTranscript] = useState("");
  const [interimSpeech, setInterimSpeech] = useState("");
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [showTeaser, setShowTeaser] = useState(false);
  const [isIntroActive, setIsIntroActive] = useState(false);
  const [isIntroFading, setIsIntroFading] = useState(false);
  const vaporizeCancelRef = useRef(null);
  const introTimerRef = useRef(null);
  const chatWindowRef = useRef(null);
  const flipFirstRectRef = useRef(null);
  const expandAnimRef = useRef(null);

  useEffect(() => {
    // Reveal starting teaser callout 1.8s after initial page mount
    const teaserTimer = setTimeout(() => {
      setShowTeaser(true);
    }, 1800);
    // Auto-dismiss after 10s if not interacted
    const autoDismissTimer = setTimeout(() => {
      setShowTeaser(false);
    }, 11000);
    return () => {
      clearTimeout(teaserTimer);
      clearTimeout(autoDismissTimer);
    };
  }, []);

  const messagesRef = useRef(null);
  const idRef = useRef(messages.reduce((max, m) => Math.max(max, Number(m.id) || 0), 0));
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const isRecordingRef = useRef(false);
  const recordedTranscriptRef = useRef("");
  const interimSpeechRef = useRef("");
  const voiceEnabledRef = useRef(voiceEnabled);
  const inputRef = useRef(null);

  const transcriptEndRef = useRef(null);
  const restartTimeoutRef = useRef(null);
  const fatalVoiceErrorRef = useRef(false);

  // Active query generation trackers for cancellation
  const activeTimerRef = useRef(null);
  const activePhraseTimerRef = useRef(null);
  const activeTypingTimerRef = useRef(null);
  const activeBotMsgIdRef = useRef(null);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  // Format seconds into MM:SS
  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  // Clean and speak response using Web Speech Synthesis
  function speakAnswer(text) {
    if (!("speechSynthesis" in window) || !voiceEnabledRef.current) return;
    try {
      window.speechSynthesis.cancel();
      const cleanText = text
        .replace(/[\u{1F300}-\u{1FAFF}]|[\u{2600}-\u{27BF}]/gu, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*_#`~]/g, "")
        .trim();
      if (!cleanText) return;
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      const voices = window.speechSynthesis.getVoices();
      const englishVoice =
        voices.find(
          (v) =>
            v.lang.startsWith("en") &&
            (v.name.includes("Natural") ||
              v.name.includes("Google") ||
              v.name.includes("Samantha") ||
              v.name.includes("Zira"))
        ) || voices.find((v) => v.lang.startsWith("en"));
      if (englishVoice) utterance.voice = englishVoice;
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn("Speech synthesis error:", err);
    }
  }

  // Auto-scroll live tracked speech container to keep latest words in view
  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollTop = transcriptEndRef.current.scrollHeight;
    }
  }, [recordedTranscript, interimSpeech]);

  // Cancel voice recording or collapse expanded laptop view on Escape key
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== "Escape") return;
      if (isRecordingRef.current) {
        cancelVoiceRecording(true);
      } else if (isExpanded) {
        toggleExpand(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isExpanded, open, isVaporizing]);

  function toggleExpand(nextState = null) {
    if (isVaporizing) return;
    const el = chatWindowRef.current;
    if (el && open && window.innerWidth >= 641) {
      const rect = el.getBoundingClientRect();
      if (expandAnimRef.current) {
        expandAnimRef.current.cancel();
        expandAnimRef.current = null;
      }
      flipFirstRectRef.current = rect;
    }
    setIsExpanded((prev) => (typeof nextState === "boolean" ? nextState : !prev));
  }

  useLayoutEffect(() => {
    const first = flipFirstRectRef.current;
    flipFirstRectRef.current = null;
    const el = chatWindowRef.current;
    if (!first || !el || !open || window.innerWidth < 641) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const last = el.getBoundingClientRect();
    if (!last.width || !last.height) return;

    const dx = first.left - last.left;
    const dy = first.top - last.top;
    const sx = first.width / last.width;
    const sy = first.height / last.height;

    el.style.transformOrigin = "top left";
    const anim = el.animate(
      [
        { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` },
        { transform: "translate3d(0, 0, 0) scale(1, 1)" },
      ],
      {
        duration: 420,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "none",
      }
    );
    expandAnimRef.current = anim;

    const cleanup = () => {
      el.style.transformOrigin = "";
      if (expandAnimRef.current === anim) {
        expandAnimRef.current = null;
      }
    };
    anim.onfinish = cleanup;
    anim.oncancel = cleanup;
  }, [isExpanded, open]);

  function stopRecognitionEngine() {
    clearTimeout(restartTimeoutRef.current);
    restartTimeoutRef.current = null;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }
  }

  function startVoiceRecording() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      window.dispatchEvent(
        new CustomEvent("portfolio-toast", {
          detail: "Voice input is not supported in this browser. Please try Chrome or Edge.",
        })
      );
      return;
    }

    if (isRecordingRef.current) return;

    fatalVoiceErrorRef.current = false;
    setRecordedTranscript("");
    setInterimSpeech("");
    recordedTranscriptRef.current = "";
    interimSpeechRef.current = "";
    setRecordingTime(0);
    setIsRecording(true);
    isRecordingRef.current = true;
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setRecordingTime((t) => t + 1);
    }, 1000);

    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let interim = "";
        let finalAccumulated = recordedTranscriptRef.current;
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalAccumulated =
              (finalAccumulated ? finalAccumulated.trim() + " " : "") + transcript.trim();
          } else {
            interim += transcript;
          }
        }
        recordedTranscriptRef.current = finalAccumulated;
        interimSpeechRef.current = interim;
        setRecordedTranscript(finalAccumulated);
        setInterimSpeech(interim);
      };

      recognition.onerror = (event) => {
        const err = event.error;
        console.warn("Speech recognition error:", err);
        if (err === "no-speech" || err === "aborted") return;

        if (err === "not-allowed" || err === "service-not-allowed") {
          fatalVoiceErrorRef.current = true;
          cancelVoiceRecording(false);
          window.dispatchEvent(
            new CustomEvent("portfolio-toast", {
              detail: "Microphone access is blocked. Please enable mic permissions in your browser.",
            })
          );
          return;
        }

        if (err === "audio-capture") {
          fatalVoiceErrorRef.current = true;
          cancelVoiceRecording(false);
          window.dispatchEvent(
            new CustomEvent("portfolio-toast", {
              detail: "Could not reach the microphone. Close other apps using it and try again.",
            })
          );
          return;
        }

        window.dispatchEvent(
          new CustomEvent("portfolio-toast", {
            detail: "Voice input was interrupted. Please try speaking again.",
          })
        );
      };

      recognition.onend = () => {
        if (!isRecordingRef.current || fatalVoiceErrorRef.current) return;
        clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = setTimeout(() => {
          if (!isRecordingRef.current || !recognitionRef.current || fatalVoiceErrorRef.current) return;
          try {
            recognitionRef.current.start();
          } catch {}
        }, 180);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error("Speech recognition start failed:", err);
      cancelVoiceRecording(false);
      window.dispatchEvent(
        new CustomEvent("portfolio-toast", {
          detail: "Unable to access your microphone. Please verify device permissions.",
        })
      );
    }
  }

  function cancelVoiceRecording(_showToast = true) {
    isRecordingRef.current = false;
    setIsRecording(false);
    clearInterval(timerRef.current);
    setRecordingTime(0);
    stopRecognitionEngine();
    setRecordedTranscript("");
    setInterimSpeech("");
    recordedTranscriptRef.current = "";
    interimSpeechRef.current = "";
  }

  function sendVoiceRecording() {
    isRecordingRef.current = false;
    setIsRecording(false);
    clearInterval(timerRef.current);
    setRecordingTime(0);
    stopRecognitionEngine();

    const finalRecorded = (
      (recordedTranscriptRef.current || "") +
      " " +
      (interimSpeechRef.current || "")
    ).trim();

    setRecordedTranscript("");
    setInterimSpeech("");
    recordedTranscriptRef.current = "";
    interimSpeechRef.current = "";

    if (!finalRecorded) {
      window.dispatchEvent(
        new CustomEvent("portfolio-toast", {
          detail: "I didn't catch that — please speak into your microphone and try again.",
        })
      );
      return;
    }

    // Send message to Freya AI and clear input field
    setInput("");
    handleSend(finalRecorded);
  }

  // Hide Freya AI when any modal popup (Resume, Case Study, Architecture) is open
  useEffect(() => {
    function checkModal() {
      const modalExists = Boolean(document.querySelector(".portfolio-modal-overlay"));
      setIsModalOpen(modalExists);
      if (modalExists) {
        setOpen(false);
        if (isRecordingRef.current) {
          cancelVoiceRecording(false);
        }
        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
      }
    }
    const observer = new MutationObserver(checkModal);
    observer.observe(document.body, { childList: true, subtree: true });
    checkModal();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
    try {
      const completed = messages
        .filter((m) => (m.sender === "user" || m.sender === "bot") && !m.isStreaming && m.text.trim().length > 0 && !m.confirmClear)
        .map((m) => ({ ...m, isStreaming: false }));
      if (completed.length > 0) {
        sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(completed));
      } else if (messages.length === 0) {
        sessionStorage.removeItem(CHAT_STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [messages]);

  const greetedRef = useRef(false);

  function nextId() {
    idRef.current += 1;
    return idRef.current;
  }

  function addMessage(text, sender, action = null) {
    const id = nextId();
    setMessages((prev) => [...prev, { id, text, sender, action }]);
    return id;
  }

  function updateMessage(id, text, sender, action = null, extra = null) {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id
          ? { ...m, text, sender: sender ?? m.sender, action: action ?? m.action, ...extra }
          : m
      )
    );
  }

  function dismissClearConfirmation(id) {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id
          ? { ...m, text: "No problem — keeping our current conversation.", confirmClear: false }
          : m
      )
    );
  }

  function cancelActiveGeneration() {
    if (activeTimerRef.current) {
      clearTimeout(activeTimerRef.current);
      activeTimerRef.current = null;
    }
    if (activePhraseTimerRef.current) {
      clearInterval(activePhraseTimerRef.current);
      activePhraseTimerRef.current = null;
    }
    if (activeTypingTimerRef.current) {
      clearInterval(activeTypingTimerRef.current);
      activeTypingTimerRef.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (activeBotMsgIdRef.current) {
      const unfinishedId = activeBotMsgIdRef.current;
      setMessages((prev) =>
        prev
          .filter((m) => m.id !== unfinishedId || (m.sender === "bot" && m.text.trim().length > 0))
          .map((m) => (m.id === unfinishedId ? { ...m, isStreaming: false } : m))
      );
      activeBotMsgIdRef.current = null;
    }
  }

  function typeOutMessage(id, text, speed = 95, action = null, onCompleteExtra = null) {
    if (activeTypingTimerRef.current) {
      clearInterval(activeTypingTimerRef.current);
      activeTypingTimerRef.current = null;
    }
    // Stream in word/token chunks for a smooth, natural AI response flow
    const tokens = text.match(/\S+\s*/g) || [text];
    let i = 0;
    updateMessage(id, "", null, action, { isStreaming: true });
    if (voiceEnabledRef.current) {
      speakAnswer(text);
    }
    activeTypingTimerRef.current = setInterval(() => {
      i++;
      const isDone = i >= tokens.length;
      const partial = isDone ? text : tokens.slice(0, i).join("");
      updateMessage(
        id,
        partial,
        null,
        action,
        isDone ? { isStreaming: false, ...onCompleteExtra } : { isStreaming: true }
      );
      if (isDone) {
        clearInterval(activeTypingTimerRef.current);
        activeTypingTimerRef.current = null;
        if (activeBotMsgIdRef.current === id) {
          activeBotMsgIdRef.current = null;
        }
      }
    }, speed);
  }

  function openChat() {
    flipFirstRectRef.current = null;
    setIsExpanded(false);
    setOpen(true);
    setShowTeaser(false);
    if (!greetedRef.current) {
      greetedRef.current = true;
      setIsIntroActive(true);
      setIsIntroFading(false);

      introTimerRef.current = setTimeout(() => {
        setIsIntroFading(true);
        setTimeout(() => {
          setIsIntroActive(false);
          setIsIntroFading(false);
          // Don't auto-send any message — greeting header shows in empty state
        }, 400);
      }, 1000);
    }
  }

  function skipIntro() {
    if (introTimerRef.current) {
      clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
    setIsIntroFading(true);
    setTimeout(() => {
      setIsIntroActive(false);
      setIsIntroFading(false);
    }, 180);
  }

  function clearChat() {
    if (isVaporizing) return;
    cancelActiveGeneration();
    if (isRecordingRef.current) {
      cancelVoiceRecording(false);
    }
    try {
      sessionStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // ignore
    }

    const container = messagesRef.current;
    if (!container || messages.length === 0) {
      setMessages([]);
      return;
    }

    setIsVaporizing(true);

    const activeThemeKey =
      (typeof document !== "undefined" && document.documentElement.getAttribute("data-theme")) ||
      "cobalt";
    const ACCENT_COLORS = {
      cobalt: "#699cff",
      emerald: "#00f5a0",
      violet: "#bf5af2",
      amber: "#ffb020",
    };
    const accent = ACCENT_COLORS[activeThemeKey] || "#699cff";

    if (vaporizeCancelRef.current) {
      vaporizeCancelRef.current();
      vaporizeCancelRef.current = null;
    }

    vaporizeCancelRef.current = triggerVaporize({
      container,
      accentColor: accent,
      greetingText: getGreeting(),
      onRevealGreeting: () => {
        setSkipGreetingAnim(true);
        setMessages([]);
      },
      onComplete: () => {
        vaporizeCancelRef.current = null;
        setMessages([]);
        setIsVaporizing(false);
      },
    });
  }

  useEffect(() => {
    function onOpen() {
      openChat();
    }
    window.addEventListener("open-freya", onOpen);
    return () => {
      window.removeEventListener("open-freya", onOpen);
      cancelActiveGeneration();
      if (isRecordingRef.current) {
        cancelVoiceRecording(false);
      }
    };
  }, []);

  function closeChat() {
    flipFirstRectRef.current = null;
    if (expandAnimRef.current) {
      expandAnimRef.current.cancel();
      expandAnimRef.current = null;
    }
    setOpen(false);
    cancelActiveGeneration();
    if (vaporizeCancelRef.current) {
      vaporizeCancelRef.current();
      vaporizeCancelRef.current = null;
      setMessages([]);
      setIsVaporizing(false);
    }
    if (isRecordingRef.current) {
      cancelVoiceRecording(false);
    }
  }

  function executeUiAction(uiAction) {
    if (!uiAction) return;
    if (uiAction.event) {
      window.dispatchEvent(new CustomEvent(uiAction.event, { detail: uiAction.detail }));
    } else if (uiAction.href) {
      document.querySelector(uiAction.href)?.scrollIntoView({ behavior: "smooth" });
    }
    if (uiAction.closeChat || uiAction.keepChatOpen === false) {
      setOpen(false);
    }
  }

  function handleSend(textToSend) {
    if (isVaporizing) return;
    const text = (textToSend || input).trim();
    if (!text) return;

    // Interrupt any previous pending question or ongoing typing
    cancelActiveGeneration();
    setSkipGreetingAnim(false);

    addMessage(text, "user");
    setInput("");

    // Check for explicit chat-clear / new-session command before KB lookup
    const isClearCmd = isClearChatCommand(text);

    // Scale thinking duration by input length:
    // Minimum 3000ms (3s) for short inputs ("hello", "hai"), increasing smoothly for longer prompts
    const id = addMessage("", "typing");
    activeBotMsgIdRef.current = id;
    const thinkDelay = Math.min(7000, 3000 + Math.max(0, text.length - 5) * 45);

    activeTimerRef.current = setTimeout(() => {
      if (isClearCmd) {
        updateMessage(id, "", "bot");
        typeOutMessage(
          id,
          "Would you like me to clear this chat and start a new session?",
          75,
          null,
          { confirmClear: true }
        );
        return;
      }

      const uiContext = {
        mode: document.documentElement.getAttribute("data-mode") || "dark",
        theme: document.documentElement.getAttribute("data-theme") || "cobalt",
      };
      const analysis = analyzeQuestion(text, uiContext);
      let action = analysis.action || null;

      if (!action && !analysis.richCard && !analysis.uiCommand) {
        const lower = text.toLowerCase();
        if (lower.includes("resume") || lower.includes("cv")) {
          action = { label: "📄 Preview PDF Resume", event: "open-resume-modal" };
        } else if (lower.includes("architecture") || lower.includes("pipeline") || lower.includes("clahe") || lower.includes("genetic")) {
          action = { label: "🧬 Explore Architecture", event: "open-arch-modal" };
        } else if (lower.includes("api playground") || lower.includes("rest api") || lower.includes("console") || lower.includes("swagger")) {
          action = { label: "⚡ Open REST API Console", href: "#api-playground" };
        } else if (lower.includes("contact") || lower.includes("hire") || lower.includes("email") || lower.includes("message")) {
          action = { label: "📬 Go to Contact Form", href: "#contact" };
        } else if (lower.includes("project") || lower.includes("tumor") || lower.includes("balance") || lower.includes("work")) {
          action = { label: "🚀 View Featured Projects", href: "#projects" };
        }
      }

      if (analysis.uiCommand) {
        executeUiAction(analysis.uiCommand);
      }

      updateMessage(id, "", "bot");
      typeOutMessage(id, analysis.text, 95, action, {
        richCard: analysis.richCard || null,
      });
    }, thinkDelay);
  }

  function handleActionClick(action) {
    if (action.event) {
      window.dispatchEvent(new CustomEvent(action.event, { detail: action.detail }));
      setOpen(false);
    } else if (action.href) {
      document.querySelector(action.href)?.scrollIntoView({ behavior: "smooth" });
      setOpen(false);
    }
  }

  const isGenerating = messages.some((m) => m.sender === "typing" || m.isStreaming);

  const sparkles = [
    { top: "5%", left: "50%", sx: "-22px", sy: "-14px", delay: "0s" },
    { top: "50%", left: "95%", sx: "16px", sy: "6px", delay: "0.9s" },
    { top: "90%", left: "20%", sx: "-10px", sy: "18px", delay: "1.8s" },
    { top: "20%", left: "10%", sx: "-18px", sy: "10px", delay: "2.5s" },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {open && !isModalOpen && (
        <div
          id="chat-mobile-backdrop"
          className="fixed inset-0 bg-black/65 backdrop-blur-[2px] z-[999] sm:hidden transition-opacity"
          onClick={closeChat}
          aria-hidden="true"
        />
      )}

      {/* Laptop Blurred Backdrop (kept mounted for smooth reverse fade) */}
      {!isModalOpen && (
        <div
          id="chat-expand-backdrop"
          className={`fixed inset-0 hidden sm:block z-[999] ${open && isExpanded ? "is-active" : ""}`}
          onClick={() => !isVaporizing && toggleExpand(false)}
          aria-hidden="true"
        />
      )}

      <div
        id="chat-toggle-wrap"
        className={open ? "chat-toggle-open" : ""}
        style={{ display: isModalOpen ? "none" : undefined }}
      >
        {!open && !isModalOpen && showTeaser && (
          <div
            className="freya-teaser-pill"
            onClick={openChat}
            role="button"
            tabIndex={0}
            aria-label="Open Freya AI chat"
          >
            <span className="freya-teaser-sparkle">✨</span>
            <div className="freya-teaser-text">
              <span className="freya-teaser-title">Ask Freya AI</span>
            </div>
            <button
              type="button"
              className="freya-teaser-close"
              onClick={(e) => {
                e.stopPropagation();
                setShowTeaser(false);
              }}
              aria-label="Dismiss message"
            >
              <span className="material-symbols-outlined text-[13px]">close</span>
            </button>
          </div>
        )}
        {!open && !isModalOpen && (
          <>
            <div className="freya-halo" />
            <div className="freya-halo delay" />
            {sparkles.map((s, i) => (
              <span
                key={i}
                className="freya-sparkle"
                style={{ top: s.top, left: s.left, "--sx": s.sx, "--sy": s.sy, animationDelay: s.delay }}
              />
            ))}
          </>
        )}
        <button
          id="chat-toggle-btn"
          className={open ? "is-open" : ""}
          aria-label="Open chat assistant"
          onClick={() => (open ? closeChat() : openChat())}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="freyaGradientBtn" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#dce8ff" />
              </linearGradient>
            </defs>
            <path
              d="M12 1.5c.6 3.6 1.4 5.9 2.9 7.6 1.5 1.5 3.8 2.3 7.6 2.9-3.8.6-6.1 1.4-7.6 2.9-1.5 1.7-2.3 4-2.9 7.6-.6-3.6-1.4-5.9-2.9-7.6C7.6 13.4 5.3 12.6 1.5 12c3.8-.6 6.1-1.4 7.6-2.9C10.6 7.4 11.4 5.1 12 1.5Z"
              fill="url(#freyaGradientBtn)"
            />
            <circle cx="19" cy="4" r="1.3" fill="url(#freyaGradientBtn)" />
            <circle cx="4.5" cy="18.5" r="1" fill="url(#freyaGradientBtn)" />
          </svg>
        </button>
      </div>

      <div
        ref={chatWindowRef}
        id="chat-window"
        className={`${open ? "open" : ""} ${isExpanded ? "is-expanded" : ""}`.trim()}
        style={{ display: isModalOpen ? "none" : undefined }}
      >
        {/* Splash Logo Starting Animation that smoothly changes to chat */}
        {isIntroActive && (
          <div
            className={`freya-splash-overlay ${isIntroFading ? "fade-out" : ""}`}
            onClick={skipIntro}
            title="Click to enter chat directly"
          >
            <div className="freya-splash-content">
              <div className="freya-avatar-halo-wrap splash">
                <div className="freya-avatar-pulse" />
                <div className="freya-avatar-ring" />
                <div className="freya-avatar-icon splash">
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M12 1.5c.6 3.6 1.4 5.9 2.9 7.6 1.5 1.5 3.8 2.3 7.6 2.9-3.8.6-6.1 1.4-7.6 2.9-1.5 1.7-2.3 4-2.9 7.6-.6-3.6-1.4-5.9-2.9-7.6C7.6 13.4 5.3 12.6 1.5 12c3.8-.6 6.1-1.4 7.6-2.9C10.6 7.4 11.4 5.1 12 1.5Z"
                      fill="url(#freyaGradientHeader)"
                    />
                    <circle cx="19" cy="4" r="1.3" fill="url(#freyaGradientHeader)" />
                    <circle cx="4.5" cy="18.5" r="1" fill="url(#freyaGradientHeader)" />
                  </svg>
                </div>
              </div>
              <div className="freya-splash-title">Freya AI Assistant</div>
              <div className="freya-splash-badge">
                <span>Trained on Neeraj's Portfolio</span>
              </div>
              <div className="freya-splash-hint">Connecting to workspace...</div>
            </div>
          </div>
        )}

        {/* Mobile Drag Indicator */}
        <div
          className="w-full flex justify-center pt-2 pb-0.5 sm:hidden cursor-pointer flex-shrink-0 bg-surface-container-lowest/70"
          onClick={closeChat}
          title="Tap or drag to close"
        >
          <div className="w-10 h-1.5 rounded-full bg-white/30" />
        </div>

        {/* Chat Main Content - Blurs seamlessly when voice recording is active */}
        <div
          className={`chat-main-content ${isRecording ? "chat-content-blurred" : ""} ${
            isIntroActive && !isIntroFading ? "opacity-0 pointer-events-none" : ""
          }`}
        >
          {/* Chat Header */}
          <div id="chat-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="freyaGradientHeader" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="var(--color-primary, #699cff)" style={{ stopColor: "var(--color-primary, #699cff)" }} />
                  <stop offset="100%" stopColor="var(--color-tertiary, #9c48ea)" style={{ stopColor: "var(--color-tertiary, #9c48ea)" }} />
                </linearGradient>
              </defs>
              <path
                d="M12 1.5c.6 3.6 1.4 5.9 2.9 7.6 1.5 1.5 3.8 2.3 7.6 2.9-3.8.6-6.1 1.4-7.6 2.9-1.5 1.7-2.3 4-2.9 7.6-.6-3.6-1.4-5.9-2.9-7.6C7.6 13.4 5.3 12.6 1.5 12c3.8-.6 6.1-1.4 7.6-2.9C10.6 7.4 11.4 5.1 12 1.5Z"
                fill="url(#freyaGradientHeader)"
              />
              <circle cx="19" cy="4" r="1.3" fill="url(#freyaGradientHeader)" />
              <circle cx="4.5" cy="18.5" r="1" fill="url(#freyaGradientHeader)" />
            </svg>
            <div id="chat-header-text">
              <div className="flex items-center gap-1.5">
                <div id="chat-header-title">Freya AI</div>
              </div>
            </div>
            <div className="flex items-center gap-1 ml-auto">
              <button
                id="chat-voice-toggle-btn"
                aria-label={voiceEnabled ? "Mute Freya's voice" : "Enable Freya's voice response"}
                title={voiceEnabled ? "Voice replies enabled (click to mute)" : "Enable voice replies"}
                onClick={() => {
                  const next = !voiceEnabled;
                  setVoiceEnabled(next);
                  if (!next && "speechSynthesis" in window) {
                    window.speechSynthesis.cancel();
                  }
                }}
                className={`w-7 h-7 flex items-center justify-center transition-colors rounded-lg hover:bg-surface-container ${
                  voiceEnabled ? "text-primary bg-primary/15" : "text-on-surface-variant hover:text-primary"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {voiceEnabled ? "volume_up" : "volume_off"}
                </span>
              </button>
              <button
                id="chat-clear-btn"
                aria-label="Clear chat"
                title="Clear conversation"
                onClick={clearChat}
                disabled={isVaporizing}
                className="w-7 h-7 flex items-center justify-center text-on-surface-variant hover:text-primary transition-all duration-300 rounded-lg hover:bg-surface-container active:scale-90 cursor-pointer disabled:opacity-40"
              >
                <span className={`material-symbols-outlined text-[18px] transition-transform duration-500 ${isVaporizing ? "rotate-[-45deg] scale-110 text-primary" : ""}`}>
                  delete_sweep
                </span>
              </button>
              <button
                type="button"
                id="chat-expand-btn"
                aria-label={isExpanded ? "Restore compact chat size" : "Expand chat window"}
                title={isExpanded ? "Compact view (Esc)" : "Expand view"}
                disabled={isVaporizing}
                onClick={() => toggleExpand()}
                className={`hidden sm:flex w-7 h-7 items-center justify-center transition-colors rounded-lg hover:bg-surface-container cursor-pointer disabled:opacity-40 ${
                  isExpanded ? "text-primary bg-primary/15" : "text-on-surface-variant hover:text-primary"
                }`}
              >
                <span className="material-symbols-outlined text-[17px]">
                  {isExpanded ? "close_fullscreen" : "open_in_full"}
                </span>
              </button>
              <button id="chat-close-btn" aria-label="Close chat" onClick={closeChat} style={{ marginLeft: 0 }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
          </div>

          {/* Chat Messages */}
          <div id="chat-messages" ref={messagesRef} className={`relative ${messages.length === 0 && !isIntroActive ? "freya-empty-state" : ""}`}>
            {/* Time-based greeting — shown only when no messages yet (like Claude) */}
            {messages.length === 0 && !isIntroActive && (
              <div className={`freya-greeting-screen ${skipGreetingAnim ? "no-slide" : ""}`}>
                <div className="freya-greeting-row">
                  <span className="freya-greeting-star material-symbols-outlined">auto_awesome</span>
                  <span className="freya-greeting-text">{getGreeting()}</span>
                </div>
                <p className="freya-greeting-sub">Ask me anything about the portfolio</p>
              </div>
            )}
            {messages.map((m) => {
              const isUser = m.sender === "user";
              const isFinishedBot = m.sender === "bot" && !m.isStreaming && m.text.trim().length > 0;
              return (
                <div
                  key={m.id}
                  className={`w-full flex flex-col ${isUser ? "items-end" : "items-start"} space-y-1`}
                >
                  {m.sender === "bot" && (
                    <div className="freya-msg-label">
                      <span className="material-symbols-outlined text-[12px] text-primary">auto_awesome</span>
                      <span>Freya</span>
                    </div>
                  )}
                  <div className={`chat-msg ${m.sender} ${m.isStreaming ? "is-streaming" : ""}`}>
                    {m.sender === "typing" ? (
                      <AiThinkingSparkle />
                    ) : (
                      renderMessageContent(m.text, Boolean(m.isStreaming))
                    )}
                  </div>

                  {/* Rich Inline Card (Project / Skill / Role-Fit) */}
                  {isFinishedBot && m.richCard && (
                    <RichMessageCard card={m.richCard} onUiAction={executeUiAction} />
                  )}

                  {/* Responsive Clear-Chat / New-Session Confirmation */}
                  {m.confirmClear && m.sender === "bot" && (
                    <div className="flex flex-wrap items-center gap-2 pl-1 pt-1.5 w-full">
                      <button
                        type="button"
                        onClick={clearChat}
                        disabled={isVaporizing}
                        className="px-3 py-1.5 min-h-[34px] rounded-xl bg-primary text-on-primary text-[11px] sm:text-xs font-label font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-40"
                      >
                        <span className="material-symbols-outlined text-[14px]">delete_sweep</span>
                        <span>Yes, Clear Chat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissClearConfirmation(m.id)}
                        disabled={isVaporizing}
                        className="px-3 py-1.5 min-h-[34px] rounded-xl bg-surface-container border border-outline-variant/40 text-on-surface-variant text-[11px] sm:text-xs font-label font-medium hover:text-on-surface hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {/* Action Button inside Chat */}
                  {isFinishedBot && m.action && (
                    <div className="flex justify-start pl-1 pt-1">
                      <button
                        onClick={() => handleActionClick(m.action)}
                        className="px-2.5 py-1 rounded-lg bg-primary/15 border border-primary/30 text-[11px] font-label text-primary font-bold hover:bg-primary hover:text-on-primary transition-all flex items-center gap-1 shadow-sm"
                      >
                        <span>{m.action.label}</span>
                        <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>


          {/* Standard Chat Input Area */}
          <div id="chat-input-area">
            <button
              type="button"
              id="chat-mic-btn"
              aria-label="Record voice input"
              title="Voice input (click to record)"
              onClick={startVoiceRecording}
            >
              <span className="material-symbols-outlined">mic</span>
            </button>
            <input
              ref={inputRef}
              type="text"
              id="chat-input"
              placeholder="Ask Freya or click mic to record..."
              autoComplete="off"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSend();
              }}
            />
            <button
              type="button"
              id="chat-send-btn"
              className={isGenerating ? "is-stop" : ""}
              aria-label={isGenerating ? "Stop generating" : "Send message"}
              title={isGenerating ? "Stop generating" : "Send message"}
              disabled={!isGenerating && !input.trim()}
              onClick={() => (isGenerating ? cancelActiveGeneration() : handleSend())}
            >
              <span className="material-symbols-outlined">{isGenerating ? "stop" : "send"}</span>
            </button>
          </div>
        </div>

        {isRecording && (
          <div
            className="chat-voice-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Voice input"
          >
            <div className="voice-overlay-header">
              <div className="voice-status-pill">
                <span className="voice-pulse-dot" />
                <span className="voice-status-rec">Listening</span>
                <span className="voice-status-timer">{formatTime(recordingTime)}</span>
              </div>
              <button
                type="button"
                className="voice-overlay-close-btn"
                onClick={() => cancelVoiceRecording(true)}
                aria-label="Cancel voice input"
                title="Cancel (Esc)"
              >
                <span className="material-symbols-outlined text-[17px]">close</span>
              </button>
            </div>

            <div className="voice-signal-section">
              <VoiceVisualizer isHearing={Boolean(recordedTranscript || interimSpeech)} />
            </div>

            <div className="voice-tracked-section">
              <div className="voice-tracked-badge">
                {recordedTranscript || interimSpeech ? "Transcript" : "Speak now"}
              </div>
              <div className="voice-tracked-box" ref={transcriptEndRef}>
                {recordedTranscript || interimSpeech ? (
                  <div className="voice-tracked-text">
                    <span className="voice-tracked-final">{recordedTranscript} </span>
                    <span className="voice-tracked-interim">{interimSpeech}</span>
                    <span className="voice-tracked-cursor" />
                  </div>
                ) : (
                  <div className="voice-tracked-empty">
                    <p className="voice-empty-title">Ask Freya anything about Neeraj</p>
                    <p className="voice-empty-subtitle">Example: backend skills, architecture, or resume</p>
                  </div>
                )}
              </div>
            </div>

            <div className="voice-overlay-actions">
              <button
                type="button"
                className="voice-btn-cancel"
                onClick={() => cancelVoiceRecording(true)}
                title="Cancel (Esc)"
              >
                Cancel
              </button>
              <button
                type="button"
                className={`voice-btn-send ${recordedTranscript || interimSpeech ? "ready" : "idle"}`}
                onClick={sendVoiceRecording}
                disabled={!recordedTranscript && !interimSpeech}
                title="Send to Freya"
              >
                Send
                <span className="material-symbols-outlined text-[16px]">send</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
