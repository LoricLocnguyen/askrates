"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUp, Copy, Download, Trash2 } from "lucide-react";
import { TSS_LOGO } from "@/lib/assets";
import LiquidGlassNavbar, {
  type AskratesView,
} from "@/components/ui/liquid-glass-navbar";
import ShaderBackground from "@/components/ShaderBackground";
import LandingDiagrams from "@/components/LandingDiagrams";
import {
  AXES,
  analyze,
  axisData,
  basePlan,
  feedbackFor,
  loadSessions,
  openQuestions,
  STORAGE_KEY,
  type Answer,
  type AxisKey,
  type AxisResult,
  type PlanQuestion,
  type SavedSession,
} from "@/lib/engine";

type Phase = "intro" | "compose" | "session" | "result" | "history";

interface Msg {
  who: "agent" | "user";
  text: string;
  fb?: string;
}

interface Session {
  idea: string;
  queue: PlanQuestion[];
  answers: Answer[];
  digUsed: number;
  startedAt: string;
  saved?: boolean;
}

const EXAMPLES = [
  {
    chip: "App đặt lịch cắt tóc SV",
    idea: "App đặt lịch cắt tóc cho sinh viên: đặt trước khỏi chờ, thợ cắt tóc trả phí theo tháng để nhận khách đều.",
  },
  {
    chip: "Đồ ăn khuya ký túc xá",
    idea: "Bán đồ ăn khuya trong ký túc xá: đặt qua app trước 22h, giao tận phòng, nấu theo đơn gom sẵn.",
  },
  {
    chip: "Gia sư ôn thi cuối kỳ",
    idea: "Nền tảng ghép sinh viên giỏi với sinh viên cần ôn thi cuối kỳ theo từng môn, học nhóm nhỏ 3-5 người, trả phí theo buổi.",
  },
];

const HOW_CARDS: [string, string][] = [
  ["Bước 1 · Nêu ý tưởng", "Viết ý tưởng trong vài câu: làm gì, cho ai, giải quyết chuyện gì. Ngắn quá thì agent không có gì để hỏi."],
  ["Bước 2 · Trả lời truy vấn", "8–12 lượt, mỗi lượt đúng một câu hỏi. Trả lời bằng chuyện thật — chung chung là bị hỏi đào sâu ngay."],
  ["Bước 3 · Nhận thẻ kết quả", "Thẻ 4 trục tóm từ chính câu trả lời của bạn: sửa được, tải file .md hoặc sao chép để chia sẻ với nhóm."],
  ["Luật Mom Test", "Chỉ hành vi đã xảy ra mới là bằng chứng. Ý định, lời hứa và cảm tính không được tính điểm."],
  ["Không bịa số liệu", "Agent không tự nghĩ ra con số thị trường. Mọi con số trên thẻ kết quả đều lấy từ câu trả lời của bạn."],
  ["Chấm theo độ cụ thể", "Có người thật, việc thật, con số thật, thời điểm thật — trục đó điểm cao. Mơ hồ thì điểm thấp, vậy thôi."],
];

const RUBRIC: { axis: AxisKey; desc: string; items: string[]; featured?: boolean }[] = [
  {
    axis: "problem",
    desc: "Vấn đề có thật, có đau, và có người đang phải trả giá vì nó không?",
    items: [
      "Lần gần nhất nó thực sự xảy ra là khi nào, với ai?",
      "Người ta đang đối phó bằng cách nào, tốn tiền hay tốn sức?",
      "Giả định nào sai thì toàn bộ ý tưởng sụp đổ?",
    ],
  },
  {
    axis: "evidence",
    desc: "Đã có ai hành động thật chưa — hay mới dừng ở lời nói và cảm tính?",
    items: [
      "Bạn đã nói chuyện với bao nhiêu người gặp vấn đề này?",
      "Ai đã trả tiền, đặt cọc hoặc đăng ký dùng thử?",
      "Nguyên văn một câu họ nói mà bạn còn nhớ?",
    ],
    featured: true,
  },
  {
    axis: "econ",
    desc: "Một khách mang về bao nhiêu — và tốn bao nhiêu để phục vụ, để có được họ?",
    items: [
      "Bạn thu bao nhiêu tiền từ một khách?",
      "Chi phí phục vụ một khách gồm những khoản nào?",
      "Khách ở lại bao lâu? Tốn bao nhiêu để có một khách?",
    ],
  },
  {
    axis: "adv",
    desc: "Ngày mai đối thủ lớn copy y hệt — bạn còn lại gì mà họ không lấy nhanh được?",
    items: [
      "10 khách hàng đầu tiên đến từ kênh cụ thể nào?",
      "Lợi thế này cần bao lâu để sao chép?",
      "Cộng đồng, dữ liệu hay quan hệ nào chỉ bạn mới có?",
    ],
  },
];

function BrandMark() {
  return (
    <svg className="h-[30px] w-[30px]" viewBox="0 0 34 34" aria-hidden="true">
      <g fill="currentColor">
        <rect x="6" y="5" width="5" height="24" />
        <rect x="23" y="5" width="5" height="24" />
        <rect x="6" y="5" width="22" height="5" />
        <rect x="11" y="16" width="12" height="5" />
      </g>
    </svg>
  );
}

export default function TutorApp() {
  const [view, setView] = useState<AskratesView>("home");
  const [phase, setPhase] = useState<Phase>("intro");
  const [idea, setIdea] = useState("");
  const [draft, setDraft] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [card, setCard] = useState<Record<AxisKey, AxisResult> | null>(null);
  const [open, setOpen] = useState<string[]>([]);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [sessions, setSessions] = useState<SavedSession[]>([]);
  const [copied, setCopied] = useState(false);
  const ideaRef = useRef<HTMLTextAreaElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSessions(loadSessions());
  }, []);
  useEffect(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const total = session ? session.answers.length + session.queue.length : 0;
  const currentAxis = session?.queue[0]?.axis;

  function askNext(s: Session, fb: string) {
    const q = s.queue[0];
    if (!q) {
      finishSession(s, fb);
      return;
    }
    setMessages((m) => [...m, { who: "agent", text: q.q(), fb: fb || undefined }]);
  }

  function startSession() {
    if (idea.trim().split(/\s+/).filter(Boolean).length < 8) {
      alert("Ý tưởng hơi ngắn — viết ít nhất vài câu: làm gì, cho ai, giải quyết chuyện gì.");
      return;
    }
    const s: Session = {
      idea: idea.trim(),
      queue: basePlan(),
      answers: [],
      digUsed: 0,
      startedAt: new Date().toISOString(),
    };
    setSession(s);
    setMessages([
      {
        who: "agent",
        text: "Tôi sẽ không giảng bài, chỉ hỏi. Bạn trả lời bằng chuyện thật và số thật — chỗ nào mơ hồ tôi sẽ soi chỗ đó.",
      },
    ]);
    setPhase("session");
    askNext(s, "");
  }

  function sendAnswer() {
    const txt = draft.trim();
    if (!txt || !session) return;
    const q = session.queue[0];
    if (!q) return;
    setDraft("");
    const an = analyze(txt);
    const answers = [...session.answers, { axis: q.axis, q: q.q(), a: txt, score: an.score }];
    let queue = session.queue.slice(1);
    let digUsed = session.digUsed;
    const fb = feedbackFor(q, an);
    if (an.score <= 1 && digUsed < 2 && queue.length > 0 && answers.length + queue.length < 12) {
      digUsed++;
      queue = [{ axis: q.axis, need: q.need, q: () => AXES[q.axis].dig }, ...queue];
    }
    const s: Session = { ...session, answers, queue, digUsed };
    setSession(s);
    setMessages((m) => [...m, { who: "user", text: txt }]);
    if (!queue.length) {
      finishSession(s, fb);
      return;
    }
    askNext(s, fb);
  }

  function finishSession(s: Session, lastFb?: string) {
    if (lastFb) setMessages((m) => [...m, { who: "agent", text: lastFb }]);
    const data = {} as Record<AxisKey, AxisResult>;
    (Object.keys(AXES) as AxisKey[]).forEach((ax) => (data[ax] = axisData(s.answers, ax)));
    const openQs = openQuestions(s.answers, data);
    setCard(data);
    setOpen(openQs);
    const e: Record<string, string> = {};
    (Object.keys(AXES) as AxisKey[]).forEach((ax) => (e[ax] = data[ax].text));
    setEdits(e);
    if (!s.saved) {
      const saved: SavedSession = {
        id: Date.now(),
        date: s.startedAt,
        idea: s.idea,
        answers: s.answers,
        card: Object.fromEntries(
          Object.entries(data).map(([k, v]) => [k, { label: v.label, score: v.score, text: v.text }]),
        ) as SavedSession["card"],
        open: openQs,
      };
      const all = [saved, ...loadSessions()].slice(0, 30);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      setSessions(all);
      setSession({ ...s, saved: true });
    }
    setPhase("result");
  }

  function viewSaved(sv: SavedSession) {
    setSession({ idea: sv.idea, queue: [], answers: sv.answers, digUsed: 0, startedAt: sv.date, saved: true });
    const data = {} as Record<AxisKey, AxisResult>;
    (Object.keys(AXES) as AxisKey[]).forEach((ax) => {
      const d = sv.card[ax] || { label: "—", score: 0, text: "" };
      data[ax] = {
        score: d.score,
        label: d.label,
        cls: d.score < 1 ? "" : d.score < 2 ? "mid" : "good",
        text: d.text,
      };
    });
    setCard(data);
    setOpen(sv.open);
    const e: Record<string, string> = {};
    (Object.keys(AXES) as AxisKey[]).forEach((ax) => (e[ax] = data[ax].text));
    setEdits(e);
    setView("home");
    setPhase("result");
  }

  function cardText(): string {
    if (!session) return "";
    let out = "# Thẻ kết quả — Askrates (Socratic Tutor)\n\n**Ý tưởng:** " + session.idea + "\n";
    (Object.keys(AXES) as AxisKey[]).forEach((ax) => {
      out += "\n## " + AXES[ax].name + "\n" + (edits[ax] || "").trim() + "\n";
    });
    out += "\n## Ba câu hỏi chưa trả lời được\n" + open.map((x, i) => i + 1 + ". " + x).join("\n") + "\n";
    return out;
  }

  function goHome() {
    setView("home");
    setPhase("intro");
  }

  function goCompose() {
    setView("home");
    setPhase("compose");
    setTimeout(() => ideaRef.current?.focus(), 60);
  }

  const scoreCls = (cls: string) =>
    cls === "good"
      ? "bg-green-900 text-green-200"
      : cls === "mid"
        ? "bg-yellow-900 text-yellow-200"
        : "bg-red-900 text-red-200";

  return (
    <div className="relative min-h-screen text-white">
      <ShaderBackground view={view} />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 sm:px-8">
        {/* Header */}
        <header className="flex items-center justify-between gap-4 py-5">
          <button type="button" onClick={goHome} className="flex items-center gap-3 text-lg font-medium tracking-tight">
            <BrandMark />
            <span>Askrates</span>
          </button>
          <div className="hidden md:block">
            <LiquidGlassNavbar current={view} onNavigate={setView} />
          </div>
          <button
            type="button"
            onClick={goCompose}
            className="rounded-xl bg-gradient-to-b from-neutral-700 to-neutral-900 px-5 py-2.5 text-sm font-medium shadow-lg ring-1 ring-white/10 transition hover:brightness-125"
          >
            Bắt đầu phiên
          </button>
        </header>
        <div className="flex justify-center pb-2 md:hidden">
          <LiquidGlassNavbar current={view} onNavigate={setView} />
        </div>

        <main className="flex flex-1 flex-col items-center justify-center py-6">
          {view === "home" && phase === "intro" && (
            <>
              <h1 className="text-center font-pixel text-[42px] leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
                Pitch your idea.
                <br />
                Survive the questions.
              </h1>
              <p className="mt-6 max-w-2xl text-center text-[15px] leading-relaxed text-neutral-300">
                Agent truy vấn ý tưởng khởi nghiệp kiểu Socrates — hỏi 8–12 lượt, mỗi lượt một câu,
                không bịa số liệu. Cuối phiên bạn nhận thẻ kết quả 4 trục, tóm từ chính câu trả lời của bạn.
              </p>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={goCompose}
                  className="rounded-full bg-[#a5dcff] px-8 py-3.5 text-[15px] font-semibold text-slate-900 shadow-[0_10px_36px_rgba(165,220,255,0.35)] transition hover:brightness-110 active:scale-95"
                >
                  Get Started
                </button>
                <button
                  type="button"
                  onClick={() => setView("how")}
                  className="rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-[15px] font-medium text-white backdrop-blur transition hover:bg-white/10 active:scale-95"
                >
                  Cách hoạt động
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPhase("history")}
                className="mt-6 text-sm text-neutral-400 underline underline-offset-4 transition hover:text-white"
              >
                Xem các phiên đã lưu trên máy này →
              </button>
              <LandingDiagrams />
            </>
          )}

          {view === "home" && phase === "compose" && (
            <>
              <button
                type="button"
                onClick={() => setPhase("intro")}
                className="mb-6 inline-flex w-full max-w-[708px] items-center gap-2 text-sm text-neutral-400 transition hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" /> Quay lại
              </button>
              <h2 className="text-center font-pixel text-3xl leading-tight tracking-tight sm:text-4xl">
                Ý tưởng của bạn là gì?
              </h2>
              <p className="mt-4 max-w-xl text-center text-sm leading-relaxed text-neutral-400">
                Viết vài dòng mô tả ý tưởng — Askrates sẽ truy vấn bạn 8–12 lượt để soi rõ vấn đề,
                bằng chứng, kinh tế đơn vị và lợi thế.
              </p>
              <form
                className="glass mt-10 w-full max-w-[708px] rounded-[26px] p-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  startSession();
                }}
              >
                <textarea
                  ref={ideaRef}
                  value={idea}
                  onChange={(e) => setIdea(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      startSession();
                    }
                  }}
                  rows={3}
                  placeholder="Mô tả ý tưởng khởi nghiệp của bạn: làm gì, cho ai, giải quyết chuyện gì…"
                  className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-white outline-none placeholder:text-neutral-500"
                />
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex.chip}
                      type="button"
                      onClick={() => {
                        setIdea(ex.idea);
                        ideaRef.current?.focus();
                      }}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-neutral-300 transition hover:bg-white/10 hover:text-white"
                    >
                      {ex.chip}
                    </button>
                  ))}
                  <span className="ml-auto hidden text-xs text-neutral-400 sm:block">8–12 lượt · mỗi lượt 1 câu</span>
                  <button
                    type="submit"
                    aria-label="Bắt đầu phiên truy vấn"
                    className="grid h-10 w-10 place-items-center rounded-full bg-[#a5dcff] text-slate-900 shadow-lg transition hover:brightness-110 active:scale-95"
                  >
                    <ArrowUp className="h-5 w-5" />
                  </button>
                </div>
              </form>
              <button
                type="button"
                onClick={() => setPhase("history")}
                className="mt-5 text-sm text-neutral-400 underline underline-offset-4 transition hover:text-white"
              >
                Xem các phiên đã lưu trên máy này →
              </button>
            </>
          )}

          {view === "home" && phase === "session" && session && (
            <section className="glass flex h-[68vh] w-full max-w-[880px] flex-col rounded-3xl p-5">
              <div className="mb-3 flex flex-wrap items-center gap-3 text-[13px] text-neutral-300">
                <span>
                  Lượt {session.answers.length + 1}/{total}
                </span>
                <div className="h-2 min-w-[70px] flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-orange-300 to-orange-500 transition-all duration-500"
                    style={{ width: `${Math.round((session.answers.length / total) * 100)}%` }}
                  />
                </div>
                <span>Trục: {currentAxis ? AXES[currentAxis].name : ""}</span>
                <button
                  type="button"
                  disabled={session.answers.length < 8}
                  onClick={() => finishSession(session)}
                  className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[13px] text-white transition enabled:hover:bg-white/20 disabled:opacity-40"
                >
                  Kết thúc &amp; xem thẻ
                </button>
              </div>
              <div ref={chatRef} className="chat-scroll flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={
                      m.who === "agent"
                        ? "max-w-[82%] self-start rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.07] px-3.5 py-2.5 text-[14.5px] leading-relaxed"
                        : "max-w-[82%] self-end rounded-2xl rounded-br-md bg-gradient-to-br from-orange-400 to-orange-600 px-3.5 py-2.5 text-[14.5px] leading-relaxed text-white"
                    }
                  >
                    <div className="mb-1 text-[11px] font-bold uppercase tracking-wider opacity-70">
                      {m.who === "agent" ? "Askrates · Socratic" : "Bạn"}
                    </div>
                    {m.fb && <span className="mb-1 block text-[13.5px] italic opacity-90">{m.fb}</span>}
                    <span>{m.text}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-end gap-2.5">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendAnswer();
                    }
                  }}
                  rows={2}
                  placeholder="Trả lời bằng chuyện thật: ai, khi nào, đã xảy ra việc gì, con số bao nhiêu…"
                  className="flex-1 resize-none rounded-2xl border border-white/15 bg-white/[0.06] px-3.5 py-3 text-[14.5px] text-white outline-none placeholder:text-neutral-500 focus:border-orange-300"
                />
                <button
                  type="button"
                  onClick={sendAnswer}
                  aria-label="Gửi câu trả lời"
                  className="grid h-10 w-10 flex-none place-items-center rounded-full bg-[#a5dcff] text-slate-900 shadow-lg transition hover:brightness-110 active:scale-95"
                >
                  <ArrowUp className="h-5 w-5" />
                </button>
              </div>
            </section>
          )}

          {view === "home" && phase === "result" && card && (
            <section className="glass w-full max-w-[880px] rounded-3xl p-5 sm:p-6">
              <h2 className="text-xl font-semibold">Thẻ kết quả phiên truy vấn</h2>
              <p className="mb-4 mt-1 text-[13.5px] leading-relaxed text-neutral-400">
                Thẻ được tóm từ chính câu trả lời của bạn — sửa từng ô cho khớp ý mình trước khi lưu
                hoặc chia sẻ. Điểm phản ánh độ cụ thể của bằng chứng bạn đưa ra, không phải điểm của ý tưởng.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {(Object.keys(AXES) as AxisKey[]).map((ax) => (
                  <div key={ax} className="rounded-2xl border border-white/10 bg-white/[0.05] p-3.5">
                    <h3 className="mb-2 flex items-center justify-between gap-2 text-[15px] font-semibold">
                      {AXES[ax].name}
                      <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${scoreCls(card[ax].cls)}`}>
                        {card[ax].label} · {card[ax].score.toFixed(1)}/3
                      </span>
                    </h3>
                    <textarea
                      value={edits[ax] || ""}
                      onChange={(e) => setEdits((prev) => ({ ...prev, [ax]: e.target.value }))}
                      className="min-h-[84px] w-full resize-y rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-[13.5px] text-white outline-none focus:border-orange-300"
                    />
                    <div className="mt-1.5 text-xs text-neutral-500">
                      Tóm từ câu trả lời cụ thể nhất của bạn ở trục này — sửa lại cho khớp ý bạn.
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-2xl border border-dashed border-orange-300/40 bg-orange-300/[0.06] p-4">
                <h3 className="mb-1.5 text-[15px] font-semibold">Ba câu hỏi bạn chưa trả lời được</h3>
                <ul className="list-disc pl-5 text-sm leading-relaxed">
                  {open.map((x, i) => (
                    <li key={i} className="my-1">{x}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([cardText()], { type: "text/markdown;charset=utf-8" });
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = "the-ket-qua-askrates.md";
                    a.click();
                    URL.revokeObjectURL(a.href);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-orange-400 to-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
                >
                  <Download className="h-4 w-4" /> Tải thẻ (.md)
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(cardText());
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    } catch {
                      alert("Trình duyệt không cho sao chép tự động — hãy tải file .md thay thế.");
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/20"
                >
                  <Copy className="h-4 w-4" /> {copied ? "Đã sao chép ✓" : "Sao chép thẻ"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSession(null);
                    setIdea("");
                    setPhase("intro");
                  }}
                  className="rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/20"
                >
                  Phiên mới
                </button>
              </div>
            </section>
          )}

          {view === "home" && phase === "history" && (
            <section className="glass w-full max-w-[880px] rounded-3xl p-5 sm:p-6">
              <h2 className="mb-2 text-xl font-semibold">Phiên đã lưu trên máy này</h2>
              {sessions.length === 0 && (
                <p className="text-sm text-neutral-400">Chưa có phiên nào. Bắt đầu phiên đầu tiên ở trang chủ nhé.</p>
              )}
              {sessions.map((sv) => (
                <div key={sv.id} className="mt-2 flex items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-sm">
                  <div className="min-w-0">
                    <b className="block truncate">{sv.idea}</b>
                    <small className="text-neutral-400">
                      {new Date(sv.date).toLocaleString("vi-VN")} · {sv.answers.length} lượt hỏi
                    </small>
                  </div>
                  <button
                    type="button"
                    onClick={() => viewSaved(sv)}
                    className="flex-none rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[13px] transition hover:bg-white/20"
                  >
                    Xem thẻ
                  </button>
                  <button
                    type="button"
                    aria-label="Xoá phiên"
                    onClick={() => {
                      const all = loadSessions().filter((x) => x.id !== sv.id);
                      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
                      setSessions(all);
                    }}
                    className="flex-none rounded-full border border-white/20 bg-white/10 p-2 transition hover:bg-white/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setPhase("intro")}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-medium transition hover:bg-white/20"
                >
                  <ArrowLeft className="h-4 w-4" /> Quay lại
                </button>
              </div>
            </section>
          )}

          {view === "how" && (
            <div className="w-full max-w-5xl">
              <div className="mb-8 text-center">
                <h1 className="font-pixel text-4xl leading-tight sm:text-5xl">
                  Ask hard questions
                  <br />
                  Get clear answers
                </h1>
                <p className="mt-3 text-neutral-300">
                  Ba bước, một phiên — và bốn luật giữ cho phiên hỏi không biến thành buổi khen nhau.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {HOW_CARDS.map(([t, d]) => (
                  <article key={t} className="glass rounded-3xl p-5">
                    <h2 className="mb-2 text-lg font-semibold">{t}</h2>
                    <p className="text-sm leading-relaxed text-neutral-300">{d}</p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {view === "rubric" && (
            <div className="w-full max-w-4xl">
              <div className="mb-8 text-center">
                <h1 className="font-pixel text-4xl leading-tight sm:text-5xl">
                  Four axes
                  <br />
                  One honest card
                </h1>
                <p className="mt-3 text-neutral-300">
                  Cuối phiên, ý tưởng của bạn được soi qua đúng 4 trục này — mỗi trục chấm theo bằng chứng bạn đã đưa ra.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {RUBRIC.map((r) => (
                  <article
                    key={r.axis}
                    className={`glass rounded-3xl p-5 ${r.featured ? "ring-1 ring-sky-300/40" : ""}`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <h2 className="text-lg font-semibold">{AXES[r.axis].name}</h2>
                      {r.featured && (
                        <span className="rounded-full border border-sky-200/30 bg-sky-200/10 px-2.5 py-1 text-[10px] font-semibold text-sky-100">
                          Trục quyết định
                        </span>
                      )}
                    </div>
                    <p className="mb-3 text-sm leading-relaxed text-neutral-300">{r.desc}</p>
                    <ul className="list-disc space-y-1.5 pl-5 text-sm text-neutral-200">
                      {r.items.map((it) => (
                        <li key={it}>{it}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          )}
        </main>

        {view === "home" && (
          <footer className="flex flex-col items-center gap-4 pb-8 pt-2">
            <p className="text-sm font-medium tracking-wide text-white/90">Build by TSS TEAM</p>
            <img src={TSS_LOGO} alt="TSS - FU Startup Club" width={180} height={102} className="h-[62px] w-auto" />
          </footer>
        )}
      </div>
    </div>
  );
}
