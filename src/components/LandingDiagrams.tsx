"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/* Corner-bracket card, dark bento style — original implementation. */
function CornerCard({
  title,
  desc,
  className,
  children,
}: {
  title: string;
  desc: string;
  className?: string;
  children: React.ReactNode;
}) {
  const corner = "pointer-events-none absolute h-3.5 w-3.5 border-white/35";
  return (
    <section
      className={cn(
        "relative flex flex-col border border-white/10 bg-[#101013]/90 p-5 sm:p-6",
        className,
      )}
    >
      <span className={cn(corner, "left-0 top-0 border-l border-t")} />
      <span className={cn(corner, "right-0 top-0 border-r border-t")} />
      <span className={cn(corner, "bottom-0 left-0 border-b border-l")} />
      <span className={cn(corner, "bottom-0 right-0 border-b border-r")} />
      <div className="mb-4 flex min-h-[112px] flex-1 items-center justify-center">
        {children}
      </div>
      <h3 className="text-[15px] font-semibold text-white">{title}</h3>
      <p className="mt-1.5 text-[13px] leading-relaxed text-neutral-400">{desc}</p>
    </section>
  );
}

/* ---- Card 1: session flow with a pulse travelling along the path ---- */
function FlowDiagram() {
  const nodes = [
    { x: 40, label: "Ý tưởng", desc: "Vấn đề & đối tượng" },
    { x: 150, label: "Truy vấn", desc: "Từng câu trọng tâm" },
    { x: 260, label: "Đào sâu", desc: "Làm rõ chỗ mơ hồ" },
    { x: 370, label: "Thẻ kết quả", desc: "4 trục có căn cứ" },
  ];
  return (
    <svg viewBox="0 0 410 128" className="w-full max-w-[520px]" role="img" aria-label="Sơ đồ luồng một phiên truy vấn">
      <path id="flow-path" d="M40 52 H370" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" strokeDasharray="4 5" />
      <circle r="4" fill="#a5dcff">
        <animateMotion dur="4.5s" repeatCount="indefinite" path="M40 52 H370" />
      </circle>
      <circle r="9" fill="none" stroke="#a5dcff" opacity="0.5">
        <animateMotion dur="4.5s" repeatCount="indefinite" path="M40 52 H370" />
        <animate attributeName="r" values="5;12;5" dur="1.6s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.6;0.1;0.6" dur="1.6s" repeatCount="indefinite" />
      </circle>
      {nodes.map((n, i) => (
        <g key={n.label}>
          <circle cx={n.x} cy={52} r={17} fill="#17171c" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2">
            <animate attributeName="stroke" values="rgba(255,255,255,0.35);#a5dcff;rgba(255,255,255,0.35)" dur="4.5s" begin={`${i * 1.12}s`} repeatCount="indefinite" />
          </circle>
          <text x={n.x} y={57} textAnchor="middle" fontSize="12" fill="#fff" fontWeight="700">
            {i + 1}
          </text>
          <text x={n.x} y={90} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#e4e4e7">
            {String(i + 1).padStart(2, "0")} {n.label}
          </text>
          <text x={n.x} y={106} textAnchor="middle" fontSize="9.5" fill="#8b8b93">
            {n.desc}
          </text>
        </g>
      ))}
      <text x={205} y={26} textAnchor="middle" fontSize="10.5" fill="#8b8b93" letterSpacing="2">
        8–12 LƯỢT · MỖI LƯỢT 1 CÂU
      </text>
    </svg>
  );
}

/* ---- Card 2: the 4-axis result card as animated bars ---- */
const AXIS_BARS = [
  { name: "Vấn đề", pct: 80, score: "2.4/3" },
  { name: "Bằng chứng", pct: 93, score: "2.8/3" },
  { name: "Kinh tế đơn vị", pct: 63, score: "1.9/3" },
  { name: "Lợi thế", pct: 83, score: "2.5/3" },
];

function AxesDiagram() {
  return (
    <div className="w-full max-w-[420px] space-y-3.5">
      {AXIS_BARS.map((a, i) => (
        <div key={a.name}>
          <div className="mb-1 flex items-baseline justify-between text-[12px]">
            <span className="text-neutral-300">{a.name}</span>
            <span className="font-medium text-[#a5dcff]">{a.score}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="landing-bar h-full rounded-full bg-gradient-to-r from-sky-200 to-[#a5dcff]"
              style={{ width: `${a.pct}%`, animationDelay: `${i * 0.35}s` }}
            />
          </div>
        </div>
      ))}
      <p className="pt-1 text-center text-[11px] tracking-[0.18em] text-neutral-500">
        + 3 CÂU HỎI CHƯA TRẢ LỜI ĐƯỢC
      </p>
    </div>
  );
}

/* ---- Card 3: the questioning loop, cycling like a live session ---- */
const LOOP_STEPS = [
  {
    q: "Ai đang đau nhất vì vấn đề này, và họ đang xoay xở ra sao?",
    a: "Sinh viên ở trọ xa nhà, tối hay phải tự nấu ăn…",
    fb: "Có tình huống thật rồi — đào sâu tiếp.",
  },
  {
    q: "Họ đang trả bao nhiêu tiền hoặc thời gian cho cách xoay xở đó?",
    a: "Khoảng 40 nghìn một bữa, tuần 4–5 lần.",
    fb: "Đã có con số thật, không phải cảm tính.",
  },
  {
    q: "Vì sao họ chưa chuyển sang giải pháp của bạn ngay hôm nay?",
    a: "Vì chưa ai bán combo bữa tối cho khu trọ này.",
    fb: "Đó có thể là lợi thế — cần bằng chứng thêm.",
  },
];

function LoopDiagram() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % LOOP_STEPS.length), 3600);
    return () => clearInterval(t);
  }, []);
  const cur = LOOP_STEPS[step];
  return (
    <div className="w-full max-w-[420px]">
      <div className="mb-3 flex items-center justify-between text-[11px] tracking-[0.18em] text-neutral-500">
        <span>PHIÊN TRUY VẤN</span>
        <span className="text-[#a5dcff]">LƯỢT {step * 3 + 2}/12</span>
      </div>
      <div key={step} className="landing-fade space-y-2.5">
        <div className="max-w-[88%] rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.07] px-3.5 py-2.5 text-[13px] leading-relaxed text-neutral-100">
          <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            Askrates · Socratic
          </span>
          {cur.q}
        </div>
        <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-gradient-to-br from-orange-400 to-orange-600 px-3.5 py-2.5 text-[13px] leading-relaxed text-white">
          {cur.a}
        </div>
        <p className="text-[12px] italic text-neutral-400">{cur.fb}</p>
      </div>
      <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400 [animation-delay:0ms]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400 [animation-delay:150ms]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400 [animation-delay:300ms]" />
        <span className="ml-2 text-[11px] text-neutral-500">mỗi lượt 1 câu · dưới 60 từ</span>
      </div>
    </div>
  );
}

/* ---- Card 4: specificity line chart + the no-fabrication rule ---- */
function ChartDiagram() {
  return (
    <div className="w-full max-w-[420px]">
      <svg viewBox="0 0 300 130" className="w-full" role="img" aria-label="Biểu đồ độ cụ thể của câu trả lời tăng qua các lượt">
        {[28, 58, 88, 118].map((y) => (
          <line key={y} x1="8" x2="292" y1={y} y2={y} stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
        ))}
        <path
          id="spec-path"
          d="M10 108 C 60 100, 80 84, 120 78 S 190 52, 225 40 S 275 22, 290 16"
          fill="none"
          stroke="#a5dcff"
          strokeWidth="2"
          pathLength={100}
          className="landing-draw"
        />
        <circle r="4" fill="#a5dcff">
          <animateMotion dur="5s" repeatCount="indefinite" path="M10 108 C 60 100, 80 84, 120 78 S 190 52, 225 40 S 275 22, 290 16" />
        </circle>
        <g>
          <rect x="216" y="2" width="76" height="18" rx="4" fill="#1d1d22" stroke="rgba(255,255,255,0.2)" />
          <text x="254" y="14.5" textAnchor="middle" fontSize="10" fill="#e4e4e7">
            cụ thể +164%
          </text>
        </g>
        <text x="10" y="126" fontSize="9.5" fill="#8b8b93" letterSpacing="2">
          ĐỘ CỤ THỂ CỦA CÂU TRẢ LỜI
        </text>
      </svg>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {["The Mom Test", "Problem–Solution Fit", "Unit Economics", "Unfair Advantage"].map((f) => (
          <span key={f} className="rounded-full border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] text-neutral-300">
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function LandingDiagrams() {
  return (
    <div className="mt-16 w-full pb-6">
      <div className="mb-8 text-center">
        <span className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-300">
          Sơ đồ vận hành
        </span>
        <h2 className="mt-5 font-sans text-3xl font-bold leading-tight tracking-[-0.02em] sm:text-5xl">
          Một ý tưởng vào.
          <br />
          Một thẻ kết quả trung thực đi ra.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-neutral-400">
          Askrates không giảng bài và không bịa số — nó hỏi, đào sâu, rồi tóm phiên của bạn thành
          một thẻ kết quả có căn cứ.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <CornerCard
          className="md:col-span-2"
          title="Luồng một phiên"
          desc="Dán ý tưởng vào, agent truy vấn 8–12 lượt, gặp câu trả lời mơ hồ thì đào sâu tối đa 2 lần, cuối phiên chốt thành thẻ kết quả."
        >
          <FlowDiagram />
        </CornerCard>
        <CornerCard
          title="Thẻ kết quả 4 trục"
          desc="Vấn đề · Bằng chứng · Kinh tế đơn vị · Lợi thế — chấm theo độ cụ thể của chính câu trả lời của bạn, sửa được, tải về được."
        >
          <AxesDiagram />
        </CornerCard>
        <CornerCard
          title="Vòng lặp truy vấn"
          desc="Mỗi lượt đúng một câu hỏi trọng tâm kèm nhận xét ngắn. Trả lời càng cụ thể, câu hỏi sau càng sắc."
        >
          <LoopDiagram />
        </CornerCard>
        <CornerCard
          className="md:col-span-2"
          title="Không bịa số liệu"
          desc="Agent không tự đưa quy mô thị trường hay tỉ lệ bạn chưa cung cấp. Thiếu số thì nó giao việc đi lấy số thật, theo 4 khung tư duy bên trên."
        >
          <ChartDiagram />
        </CornerCard>
      </div>
    </div>
  );
}
