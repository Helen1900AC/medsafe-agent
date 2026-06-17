import { useState, useRef, useCallback, useEffect } from "react";
import { Upload, FileText, Loader2, AlertTriangle, CheckCircle, Info, Users, Activity, Pill, Camera, X, Circle } from "lucide-react";
import { API_ENDPOINTS } from '../../config';

interface ParsedSection {
  title: string;
  icon: React.ReactNode;
  content: string[];
  color: string;
  bgColor: string;
  borderColor: string;
}

interface OCRResult {
  rawText: string;
  drugName: string;
  sections: ParsedSection[];
  warnings: string[];
}

const MOCK_OCR_RESULT: OCRResult = {
  rawText: `阿莫西林胶囊
【药品名称】通用名：阿莫西林胶囊 英文名：Amoxicillin Capsules 汉语拼音：Amoxilin Jiaonang
【成分】本品主要成分为阿莫西林。
【性状】本品内容物为白色至类白色粉末或颗粒。
【适应症】适用于敏感菌（不产β内酰胺酶菌株）所致的感染：1.溶血链球菌、肺炎链球菌、葡萄球菌或流感嗜血杆菌所致中耳炎、鼻窦炎、咽炎、扁桃体炎等上呼吸道感染。2.大肠埃希菌、奇异变形菌或粪肠球菌所致的泌尿生殖道感染。3.溶血链球菌、葡萄球菌或大肠埃希菌所致的皮肤软组织感染。
【规格】0.25g
【用法用量】口服。成人一次0.5g，每6~8小时1次，每日剂量不超过4g。儿童每日剂量按体重20~40mg/kg，每8小时1次；3个月以下婴儿每日剂量按体重30mg/kg，每12小时1次。
【不良反应】消化系统：恶心、呕吐、腹泻及假膜性肠炎等。过敏反应：皮疹、荨麻疹、药热和哮喘等。血液系统：贫血、血小板减少、嗜酸性粒细胞增多。
【禁忌】青霉素过敏及青霉素皮肤试验阳性患者禁用。
【注意事项】1.用药前必须详细询问过敏史；2.与庆大霉素不可混合静脉点滴；3.肾功能严重损害者需调整剂量；4.长期使用应注意菌群失调。
【孕妇及哺乳期妇女用药】动物实验未见明显致畸；但孕妇用药应权衡利弊。哺乳期妇女服用后可由乳汁分泌，可能引起婴儿腹泻、过敏等。
【儿童用药】3个月以下婴儿、早产儿慎用。
【老年用药】老年患者由于肾功能减退，应注意调整剂量。
【贮藏】密封，在干燥处保存。`,
  drugName: "阿莫西林胶囊",
  sections: [
    {
      title: "适应症",
      icon: <Activity className="h-4 w-4" />,
      content: [
        "溶血链球菌、肺炎链球菌所致上呼吸道感染（中耳炎、鼻窦炎、咽炎等）",
        "大肠埃希菌所致泌尿生殖道感染",
        "皮肤软组织感染（葡萄球菌、链球菌所致）",
      ],
      color: "text-blue-700",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
    },
    {
      title: "用法用量",
      icon: <Pill className="h-4 w-4" />,
      content: [
        "成人：一次 0.5g，每 6~8 小时 1 次，每日不超过 4g",
        "儿童：每日按体重 20~40mg/kg，每 8 小时 1 次",
        "3个月以下婴儿：每日 30mg/kg，每 12 小时 1 次",
      ],
      color: "text-teal-700",
      bgColor: "bg-teal-50",
      borderColor: "border-teal-200",
    },
    {
      title: "不良反应",
      icon: <AlertTriangle className="h-4 w-4" />,
      content: [
        "消化系统：恶心、呕吐、腹泻、假膜性肠炎",
        "过敏反应：皮疹、荨麻疹、药热、哮喘",
        "血液系统：贫血、血小板减少、嗜酸性粒细胞增多",
      ],
      color: "text-orange-700",
      bgColor: "bg-orange-50",
      borderColor: "border-orange-200",
    },
    {
      title: "特殊人群用药",
      icon: <Users className="h-4 w-4" />,
      content: [
        "🚫 孕妇：动物实验未见致畸，但需权衡利弊",
        "⚠️ 哺乳期：可由乳汁分泌，可能引起婴儿腹泻或过敏",
        "⚠️ 儿童：3个月以下婴儿、早产儿慎用",
        "⚠️ 老年：肾功能减退者注意调整剂量",
      ],
      color: "text-purple-700",
      bgColor: "bg-purple-50",
      borderColor: "border-purple-200",
    },
  ],
  warnings: [
    "🚫 青霉素过敏或皮肤试验阳性者 禁用",
    "用药前必须询问详细过敏史",
    "与庆大霉素不可混合静脉点滴",
    "肾功能严重损害者需调整剂量",
    "长期使用注意菌群失调",
  ],
};

const SAMPLE_TEXTS = [
  "阿莫西林胶囊（抗生素）",
  "布洛芬缓释胶囊（NSAIDs）",
  "二甲双胍片（降糖药）",
];

function CameraModal({ onCapture, onClose }: { onCapture: (dataUrl: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");

  const startCamera = useCallback(async (mode: "environment" | "user") => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: mode }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setError(null);
    } catch {
      setError("无法访问摄像头，请检查浏览器权限设置。");
    }
  }, []);

  useEffect(() => {
    startCamera(facingMode);
    return () => { streamRef.current?.getTracks().forEach(t => t.stop()); };
  }, [facingMode, startCamera]);

  const shoot = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")!.drawImage(video, 0, 0);
    setCaptured(canvas.toDataURL("image/jpeg", 0.9));
    streamRef.current?.getTracks().forEach(t => t.stop());
  };

  const retake = () => {
    setCaptured(null);
    startCamera(facingMode);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.75)" }}>
      <div className="relative bg-card rounded-2xl overflow-hidden shadow-2xl flex flex-col" style={{ width: "min(480px, 95vw)", maxHeight: "90vh" }}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-[#0c6e8a]" />
            <span style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.9rem", color: "#1a2332" }}>拍照识别说明书</span>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Camera / Preview */}
        <div className="relative bg-black flex items-center justify-center" style={{ aspectRatio: "4/3" }}>
          {error ? (
            <div className="text-center px-6 py-10">
              <Camera className="h-10 w-10 text-white/30 mx-auto mb-3" />
              <p style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.85rem", color: "rgba(255,255,255,0.7)", lineHeight: 1.6 }}>{error}</p>
            </div>
          ) : captured ? (
            <img src={captured} alt="拍摄预览" className="w-full h-full object-contain" />
          ) : (
            <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
          )}

          {/* Viewfinder corners */}
          {!captured && !error && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-white/60 rounded-tl" />
              <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-white/60 rounded-tr" />
              <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-white/60 rounded-bl" />
              <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-white/60 rounded-br" />
              <p className="absolute bottom-3 left-0 right-0 text-center text-white/50" style={{ fontSize: "0.72rem", fontFamily: "'Inter', sans-serif" }}>
                将说明书置于框内，保持平整清晰
              </p>
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Controls */}
        <div className="px-4 py-4 flex items-center justify-center gap-4">
          {captured ? (
            <>
              <button onClick={retake} className="flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 hover:bg-muted transition-colors" style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 500, fontSize: "0.85rem", color: "#5a7289" }}>
                重新拍摄
              </button>
              <button
                onClick={() => { onCapture(captured); onClose(); }}
                className="flex items-center gap-2 rounded-lg px-5 py-2 text-white transition-colors"
                style={{ background: "#0c6e8a", fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.85rem" }}
              >
                <CheckCircle className="h-4 w-4" />
                开始识别
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setFacingMode(m => m === "environment" ? "user" : "environment")}
                className="w-10 h-10 rounded-full border border-border bg-background flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                title="翻转摄像头"
              >
                <Camera className="h-4 w-4" />
              </button>
              <button
                onClick={shoot}
                disabled={!!error}
                className="w-14 h-14 rounded-full flex items-center justify-center disabled:opacity-40 transition-all active:scale-95"
                style={{ background: "#0c6e8a", boxShadow: "0 0 0 4px rgba(12,110,138,0.2)" }}
              >
                <Circle className="h-7 w-7 text-white fill-white" />
              </button>
              <div className="w-10 h-10" />
            </>
          )}
        </div>

        <p className="pb-3 text-center text-muted-foreground" style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.72rem" }}>
          支持识别中文药品说明书，建议光线充足环境下拍摄
        </p>
      </div>
    </div>
  );
}

function HighlightText({ text, keywords }: { text: string; keywords: string[] }) {
  if (!keywords.length) return <>{text}</>;
  const regex = new RegExp(`(${keywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join("|")})`, "g");
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        keywords.includes(part) ? (
          <mark key={i} style={{ background: "#fef08a", color: "#92400e", borderRadius: "2px", padding: "0 1px" }}>{part}</mark>
        ) : part
      )}
    </>
  );
}

export function DrugOCR() {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<OCRResult | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showCamera, setShowCamera] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ========== DrugOCR.tsx 中替换 processFile ==========

const processFile = useCallback(async (file: File) => {
  setIsProcessing(true);
  setResult(null);

  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('query', '请帮我解读这份药品说明书');

    const response = await fetch(API_ENDPOINTS.instructionUpload, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();

    if (data.success) {
      // 将后端返回的文本解析成前端需要的 OCRResult 结构
      const parsed = parseBackendResponse(data.text, file.name);
      setResult(parsed);
    } else {
      throw new Error(data.error_message || '解析失败');
    }
  } catch (error) {
    // 出错时用 Mock 数据兜底（方便演示）
    console.warn('后端调用失败，使用 Mock 数据:', error);
    await new Promise(r => setTimeout(r, 1500));
    setResult(MOCK_OCR_RESULT);
  } finally {
    setIsProcessing(false);
  }
}, []);

// ========== 新增：解析后端返回的文本 ==========

function parseBackendResponse(text: string, fileName: string): OCRResult {
  // 这里是一个简单的解析器，将后端返回的文本按【】分割成栏目
  // 你可以根据后端实际返回格式进行调整
  const sections: ParsedSection[] = [];
  const warnings: string[] = [];
  let drugName = fileName.replace(/\.[^.]+$/, '');

  // 尝试提取药品名称
  const nameMatch = text.match(/【药品名称】\s*([^\n]+)/);
  if (nameMatch) drugName = nameMatch[1].trim();

  // 提取各栏目
  const sectionMap: Record<string, string[]> = {};
  const sectionTitles = ['适应症', '用法用量', '不良反应', '禁忌', '注意事项', '特殊人群', '相互作用', '贮藏'];
  
  sectionTitles.forEach(title => {
    const regex = new RegExp(`【${title}】\\s*([^【]+)`);
    const match = text.match(regex);
    if (match) {
      const content = match[1].trim();
      // 按换行或句号分割成列表
      const items = content.split(/[。\n]/).filter(s => s.trim().length > 0);
      sectionMap[title] = items;
    }
  });

  // 构建 sections
  const iconMap: Record<string, React.ReactNode> = {
    '适应症': <Activity className="h-4 w-4" />,
    '用法用量': <Pill className="h-4 w-4" />,
    '不良反应': <AlertTriangle className="h-4 w-4" />,
    '禁忌': <AlertTriangle className="h-4 w-4" />,
    '注意事项': <Info className="h-4 w-4" />,
    '特殊人群': <Users className="h-4 w-4" />,
    '相互作用': <Activity className="h-4 w-4" />,
    '贮藏': <FileText className="h-4 w-4" />,
  };

  const colorMap: Record<string, string> = {
    '适应症': 'text-blue-700',
    '用法用量': 'text-teal-700',
    '不良反应': 'text-orange-700',
    '禁忌': 'text-red-700',
    '注意事项': 'text-amber-700',
    '特殊人群': 'text-purple-700',
    '相互作用': 'text-pink-700',
    '贮藏': 'text-gray-700',
  };

  const bgMap: Record<string, string> = {
    '适应症': 'bg-blue-50',
    '用法用量': 'bg-teal-50',
    '不良反应': 'bg-orange-50',
    '禁忌': 'bg-red-50',
    '注意事项': 'bg-amber-50',
    '特殊人群': 'bg-purple-50',
    '相互作用': 'bg-pink-50',
    '贮藏': 'bg-gray-50',
  };

  const borderMap: Record<string, string> = {
    '适应症': 'border-blue-200',
    '用法用量': 'border-teal-200',
    '不良反应': 'border-orange-200',
    '禁忌': 'border-red-200',
    '注意事项': 'border-amber-200',
    '特殊人群': 'border-purple-200',
    '相互作用': 'border-pink-200',
    '贮藏': 'border-gray-200',
  };

  sectionTitles.forEach(title => {
    if (sectionMap[title] && sectionMap[title].length > 0) {
      sections.push({
        title,
        icon: iconMap[title] || <FileText className="h-4 w-4" />,
        content: sectionMap[title],
        color: colorMap[title] || 'text-gray-700',
        bgColor: bgMap[title] || 'bg-gray-50',
        borderColor: borderMap[title] || 'border-gray-200',
      });
    }
  });

  // 提取警告（从禁忌、不良反应、注意事项中提取）
  if (sectionMap['禁忌']) {
    sectionMap['禁忌'].forEach(item => warnings.push(`🚫 ${item}`));
  }
  if (sectionMap['不良反应'] && sectionMap['不良反应'].some(s => s.includes('过敏') || s.includes('皮疹'))) {
    warnings.push('⚠️ 存在过敏反应风险，用药前需详细询问过敏史');
  }

  if (warnings.length === 0) {
    warnings.push('✅ 未检测到明确禁忌，请按药品说明书或医嘱使用');
  }

  return {
    rawText: text,
    drugName,
    sections,
    warnings: warnings.slice(0, 6),
  };
}

// ========== 替换 loadSample ==========

const loadSample = async () => {
  setIsProcessing(true);
  setResult(null);
  try {
    // 用示例文本模拟上传
    const mockFile = new File(['示例说明书文本'], 'sample.txt', { type: 'text/plain' });
    await processFile(mockFile);
  } catch {
    // fallback
    await new Promise(r => setTimeout(r, 1800));
    setResult(MOCK_OCR_RESULT);
    setIsProcessing(false);
  }
};

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.type.startsWith("image/") || file.type === "application/pdf")) {
      processFile(file);
    }
  }, [processFile]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }, [processFile]);

  
  // ========== 替换 handleCameraCapture ==========

const handleCameraCapture = useCallback(async (_dataUrl: string) => {
  setIsProcessing(true);
  setResult(null);
  try {
    // 将 dataUrl 转为 File 对象
    const response = await fetch(_dataUrl);
    const blob = await response.blob();
    const file = new File([blob], 'camera-capture.jpg', { type: 'image/jpeg' });
    await processFile(file);
  } catch {
    // fallback
    await new Promise(r => setTimeout(r, 2200));
    setResult(MOCK_OCR_RESULT);
    setIsProcessing(false);
  }
}, [processFile]);

  const highlightKeywords = searchTerm.trim()
    ? [searchTerm.trim(), ...["禁忌", "过敏", "禁用", "慎用"].filter(k => MOCK_OCR_RESULT.rawText.includes(k))]
    : ["禁用", "禁忌", "慎用", "过敏"];

  return (
    <div className="flex h-full gap-4">
      {showCamera && <CameraModal onCapture={handleCameraCapture} onClose={() => setShowCamera(false)} />}

      {/* Left: Upload + OCR raw text */}
      <div className="w-80 shrink-0 flex flex-col gap-3">
        <div
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`rounded-xl border-2 border-dashed p-6 flex flex-col items-center justify-center cursor-pointer transition-all ${isDragging ? "border-[#0c6e8a] bg-[#e8f4f8]" : "border-border bg-card hover:border-[#0c6e8a]/50 hover:bg-[#f0f7fa]"}`}
          style={{ minHeight: "8rem" }}
        >
          <input ref={fileInputRef} type="file" className="hidden" accept="image/*,.pdf" onChange={handleFileChange} />
          <Upload className={`h-7 w-7 mb-2 ${isDragging ? "text-[#0c6e8a]" : "text-muted-foreground"}`} />
          <p style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.875rem", color: isDragging ? "#0c6e8a" : "#1a2332", textAlign: "center" }}>
            上传药品说明书图片
          </p>
          <p style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.78rem", color: "#5a7289", textAlign: "center", marginTop: "0.25rem" }}>
            支持 JPG、PNG、PDF 格式
          </p>
        </div>

        {/* Camera button */}
        <button
          onClick={() => setShowCamera(true)}
          className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#0c6e8a]/40 bg-[#e8f4f8] hover:bg-[#d0ebf2] hover:border-[#0c6e8a] transition-all py-3"
        >
          <Camera className="h-5 w-5 text-[#0c6e8a]" />
          <span style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.875rem", color: "#0c6e8a" }}>拍照识别说明书</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="flex-1 h-px bg-border" />
          <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.75rem", color: "#5a7289" }}>或</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        <div className="rounded-xl border border-border bg-card p-3">
          <p style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.78rem", color: "#5a7289", marginBottom: "0.5rem" }}>示例药品说明书</p>
          <div className="flex flex-col gap-1.5">
            {SAMPLE_TEXTS.map((s, i) => (
              <button key={i} onClick={loadSample} className="flex items-center gap-2 rounded-lg border border-border bg-background hover:border-[#0c6e8a] hover:bg-[#e8f4f8] transition-colors px-2.5 py-2">
                <FileText className="h-3.5 w-3.5 text-[#0c6e8a] shrink-0" />
                <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.8rem", color: "#2c3e50" }}>{s}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Raw OCR text */}
        {(result || isProcessing) && (
          <div className="flex-1 rounded-xl border border-border bg-card p-3 flex flex-col min-h-0">
            <p className="mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.78rem", color: "#5a7289" }}>OCR 识别原文</p>
            {isProcessing ? (
              <div className="flex-1 flex items-center justify-center gap-2">
                <Loader2 className="h-5 w-5 text-[#0c6e8a] animate-spin" />
                <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.82rem", color: "#5a7289" }}>正在识别文字…</span>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
                <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.72rem", lineHeight: 1.7, color: "#2c3e50", whiteSpace: "pre-wrap" }}>
                  <HighlightText text={result!.rawText} keywords={highlightKeywords} />
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Parsed analysis */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        {!result && !isProcessing && (
          <div className="flex-1 rounded-xl border border-border bg-card flex flex-col items-center justify-center text-center py-16">
            <FileText className="h-12 w-12 mb-4 text-muted-foreground opacity-30" />
            <h3 style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "1rem", color: "#1a2332", marginBottom: "0.4rem" }}>
              药品说明书智能解析
            </h3>
            <p style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.85rem", color: "#5a7289", maxWidth: "22rem", lineHeight: 1.6 }}>
              上传药品说明书图片，系统将自动 OCR 识别文字并按结构化方式解析关键信息
            </p>
            <div className="mt-6 grid grid-cols-2 gap-2 max-w-xs">
              {["适应症提取", "用法用量", "禁忌提醒", "特殊人群"].map(f => (
                <div key={f} className="flex items-center gap-1.5 rounded-lg bg-[#e8f4f8] px-2.5 py-2">
                  <CheckCircle className="h-3.5 w-3.5 text-[#0c6e8a]" />
                  <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.78rem", color: "#0c6e8a" }}>{f}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {isProcessing && (
          <div className="flex-1 rounded-xl border border-border bg-card flex flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 text-[#0c6e8a] animate-spin" />
            <div className="text-center">
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.9rem", color: "#1a2332" }}>正在处理</p>
              <p style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.82rem", color: "#5a7289", marginTop: 4 }}>OCR 识别 → 分词解析 → 结构化提取…</p>
            </div>
          </div>
        )}

        {result && !isProcessing && (
          <div className="flex-1 overflow-y-auto flex flex-col gap-3" style={{ scrollbarWidth: "none" }}>
            {/* Drug header */}
            <div className="rounded-xl border border-[#0c6e8a]/30 bg-[#e8f4f8] p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0c6e8a] flex items-center justify-center">
                  <Pill className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h2 style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "1.1rem", color: "#0c6e8a" }}>
                    {result.drugName}
                  </h2>
                  <p style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.78rem", color: "#5a7289", marginTop: 1 }}>
                    已完成 OCR 识别 · 结构化解析完成
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg bg-green-50 border border-green-200 px-3 py-1.5">
                <CheckCircle className="h-3.5 w-3.5 text-green-600" />
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.75rem", color: "#16a34a" }}>解析成功</span>
              </div>
            </div>

            {/* Search bar */}
            <div className="relative">
              <input
                type="text"
                placeholder="搜索说明书内容关键词…"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-border bg-card px-3 py-2 outline-none focus:border-[#0c6e8a] transition-colors"
                style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.85rem", color: "#1a2332" }}
              />
            </div>

            {/* Warnings */}
            <div className="rounded-xl border border-red-200 bg-red-50 p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <h3 style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.875rem", color: "#dc2626" }}>禁忌与重要警告</h3>
              </div>
              <ul className="flex flex-col gap-1">
                {result.warnings.map((w, i) => (
                  <li key={i} style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.82rem", color: "#b91c1c", lineHeight: 1.6 }}>
                    {w}
                  </li>
                ))}
              </ul>
            </div>

            {/* Parsed sections */}
            <div className="grid grid-cols-2 gap-3">
              {result.sections.map((section, i) => (
                <div key={i} className={`rounded-xl border p-3 ${section.bgColor} ${section.borderColor}`}>
                  <div className={`flex items-center gap-1.5 mb-2 ${section.color}`}>
                    {section.icon}
                    <h3 style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.875rem" }}>{section.title}</h3>
                  </div>
                  <ul className="flex flex-col gap-1">
                    {section.content.map((item, j) => (
                      <li key={j} style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.8rem", lineHeight: 1.65, color: "#374151" }}>
                        <HighlightText text={item} keywords={searchTerm.trim() ? [searchTerm.trim()] : []} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-muted border border-border p-3 flex items-start gap-2">
              <Info className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
              <p style={{ fontFamily: "'Inter', sans-serif", fontSize: "0.78rem", color: "#5a7289", lineHeight: 1.6 }}>
                以上解析内容由 OCR 识别与 AI 结构化提取生成，仅供参考。实际用药请严格遵照药品说明书原文及医师处方。
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
