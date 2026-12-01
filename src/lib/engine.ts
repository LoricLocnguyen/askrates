/* Askrates · Socratic Tutor engine (bản mẫu — luật hỏi chính thức: Trân & Kim Anh) */

export type AxisKey = "problem" | "evidence" | "econ" | "adv";

export interface AxisInfo {
  name: string;
  dig: string;
}

export const AXES: Record<AxisKey, AxisInfo> = {
  problem: {
    name: "Vấn đề",
    dig: "Kể một ví dụ thật — có người cụ thể, thời điểm cụ thể — cho thấy vấn đề này đau đến mức họ sẵn sàng trả tiền để hết đau.",
  },
  evidence: {
    name: "Bằng chứng",
    dig: "Bằng chứng mạnh nhất bạn đang có là gì? Nó là hành vi đã xảy ra, hay chỉ là lời hứa và cảm tính?",
  },
  econ: {
    name: "Kinh tế đơn vị",
    dig: "Viết phép tính ngay tại đây: giá bán trừ toàn bộ chi phí phục vụ một khách thì còn bao nhiêu? Từng con số lấy từ đâu?",
  },
  adv: {
    name: "Lợi thế",
    dig: "Lợi thế đó cần bao lâu để một đối thủ có tiền sao chép được? Điều gì khiến họ không copy nhanh được?",
  },
};

export interface PlanQuestion {
  axis: AxisKey;
  need: "evidence" | "number" | "general";
  q: () => string;
}

export function basePlan(): PlanQuestion[] {
  return [
    { axis: "problem", need: "evidence", q: () => "Vấn đề này xảy ra với ai, và lần gần nhất nó thực sự xảy ra là khi nào? Kể lại lần đó, càng cụ thể càng tốt." },
    { axis: "problem", need: "general", q: () => "Hiện người đó đang giải quyết vấn đề này bằng cách nào, và cách đó làm họ tốn những gì — tiền, thời gian hay công sức?" },
    { axis: "evidence", need: "number", q: () => "Bạn đã trực tiếp nói chuyện với bao nhiêu người gặp vấn đề này? Họ nói gì — kể nguyên văn một câu bạn nhớ nhất." },
    { axis: "evidence", need: "evidence", q: () => "Có ai đã cam kết thật chưa: trả tiền, đặt cọc, đăng ký dùng thử, hay giới thiệu thêm người? Cụ thể là gì, bao nhiêu người?" },
    { axis: "econ", need: "number", q: () => "Bạn định thu bao nhiêu tiền từ một khách? Và để phục vụ một khách, bạn tốn những khoản chi phí nào?" },
    { axis: "econ", need: "number", q: () => "Một khách thường ở lại với bạn bao lâu? Và bạn phải bỏ ra bao nhiêu — tiền hoặc công sức — để có được một khách?" },
    { axis: "adv", need: "general", q: () => "Mười khách hàng đầu tiên sẽ đến từ đâu? Nói cụ thể từng kênh hoặc từng nhóm người, không nói “chạy quảng cáo” chung chung." },
    { axis: "adv", need: "general", q: () => "Nếu ngày mai một đối thủ lớn sao chép y hệt ý tưởng này, bạn còn lại lợi thế gì mà họ không copy nhanh được?" },
    { axis: "problem", need: "evidence", q: () => "Giả định nào trong ý tưởng này nếu sai thì toàn bộ ý tưởng sụp đổ? Bạn định kiểm chứng nó bằng cách nào trong 7 ngày tới?" },
  ];
}

const VAGUE = ["mọi người", "ai cũng", "tất cả", "sinh viên", "người dùng", "khách hàng", "thị trường", "giới trẻ", "bất kỳ", "bất kì", "nhiều người", "ai ai"];
const FUTURE = ["sẽ ", "dự định", "kế hoạch", "mong muốn", "hy vọng", "chắc chắn", "tin rằng", "nghĩ là", "có lẽ"];

export interface Analysis {
  words: number;
  hasNumber: boolean;
  vagueHits: string[];
  futureHits: string[];
  pastEvidence: boolean;
  score: number;
}

export function analyze(ans: string): Analysis {
  const a = " " + ans.toLowerCase() + " ";
  const words = ans.trim().split(/\s+/).filter(Boolean).length;
  const hasNumber = /\d/.test(ans);
  const vagueHits = VAGUE.filter((v) => a.includes(v));
  const futureHits = FUTURE.filter((v) => a.includes(v));
  const pastEvidence = /(đã |tuần trước|tháng trước|hôm qua|hôm kia|lần gần nhất|vừa rồi|thực tế|tuần qua)/.test(a);
  let score = 0;
  if (words >= 25) score++;
  if (hasNumber) score++;
  if (pastEvidence) score++;
  if (vagueHits.length === 0 && words >= 12) score++;
  return { words, hasNumber, vagueHits, futureHits, pastEvidence, score: Math.min(3, score) };
}

export function feedbackFor(q: PlanQuestion, an: Analysis): string {
  const notes: string[] = [];
  if (an.words < 10) notes.push("Câu trả lời còn rất ngắn, thiếu chi tiết cụ thể.");
  if (q.need === "evidence" && an.futureHits.length)
    notes.push("Bạn đang kể ý định tương lai. Theo The Mom Test, đó chưa phải bằng chứng — chỉ hành vi đã xảy ra mới tính.");
  if (q.need === "number" && !an.hasNumber)
    notes.push("Chưa có con số nào cả. Chỗ này không cần số đẹp, cần số thật.");
  if (an.vagueHits.length && an.words >= 10)
    notes.push("Đối tượng còn chung chung ở chữ “" + an.vagueHits[0] + "”. Càng cụ thể càng kiểm chứng được.");
  if (an.score >= 3) notes.push("Câu này chắc tay: có chi tiết, có bằng chứng cụ thể.");
  return notes.slice(0, 2).join(" ");
}

export interface Answer {
  axis: AxisKey;
  q: string;
  a: string;
  score: number;
}

export interface AxisResult {
  score: number;
  label: string;
  cls: "" | "mid" | "good";
  text: string;
}

export function axisData(answers: Answer[], axis: AxisKey): AxisResult {
  const list = answers.filter((x) => x.axis === axis);
  if (!list.length)
    return { score: 0, label: "Chưa có dữ liệu", cls: "", text: "(Chưa có câu trả lời ở trục này.)" };
  const avg = list.reduce((s, x) => s + x.score, 0) / list.length;
  const best = list.slice().sort((a, b) => b.score - a.score || b.a.length - a.a.length)[0];
  const label = avg < 1 ? "Mỏng" : avg < 2 ? "Đang hình thành" : "Tương đối chắc";
  const cls = avg < 1 ? "" : avg < 2 ? "mid" : "good";
  return { score: avg, label, cls, text: best.a };
}

export function openQuestions(answers: Answer[], data: Record<AxisKey, AxisResult>): string[] {
  const open: string[] = [];
  answers
    .filter((x) => x.score === 0)
    .slice(0, 2)
    .forEach((x) => open.push("Chưa trả lời được: “" + x.q + "”"));
  (Object.keys(AXES) as AxisKey[])
    .sort((a, b) => data[a].score - data[b].score)
    .forEach((ax) => {
      if (open.length < 3) open.push(AXES[ax].dig);
    });
  return open.slice(0, 3);
}

export interface SavedSession {
  id: number;
  date: string;
  idea: string;
  answers: Answer[];
  card: Record<AxisKey, { label: string; score: number; text: string }>;
  open: string[];
}

export const STORAGE_KEY = "socratic_sessions_v1";

export function loadSessions(): SavedSession[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as SavedSession[];
  } catch {
    return [];
  }
}
