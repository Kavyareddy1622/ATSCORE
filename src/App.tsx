import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Briefcase, CheckCircle2, AlertCircle, Sparkles, Wand2, Loader2, ArrowRight, Upload, X, ShieldCheck, Sun, Moon, Info } from 'lucide-react';
import { analyzeResume, type ATSAnalysis } from './services/gemini';
import { cn } from './lib/utils';
import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

export default function App() {
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<ATSAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Update document theme for potential scrollbar/background color matching
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  const extractTextFromPDF = async (file: File) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        const base64 = result.split(',')[1];
        setPdfBase64(base64);
      };
      reader.readAsDataURL(file);

      const loadingTask = pdfjsLib.getDocument({ 
        data: arrayBuffer,
        cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/standard_fonts/`,
      });
      const pdf = await loadingTask.promise;
      let fullText = '';
      
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .filter((item: any) => 'str' in item)
          .map((item: any) => item.str)
          .join(' ');
        fullText += pageText + '\n';
      }
      
      setResumeText(fullText);
      setFileName(file.name);
      setError(null);
    } catch (err) {
      console.error('PDF extraction failed:', err);
      setFileName(file.name);
      setError(`Notice: Layout text extraction for preview failed. Native Scan will still proceed.`);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type === 'application/pdf') {
        extractTextFromPDF(file);
      } else if (file.type === 'text/plain') {
        const reader = new FileReader();
        reader.onload = (event) => {
          setResumeText(event.target?.result as string);
          setFileName(file.name);
          setPdfBase64(null);
        };
        reader.readAsText(file);
      } else {
        setError('Unsupported file type. Please upload a PDF or .txt file.');
      }
    }
  };

  const clearFile = () => {
    setFileName(null);
    setResumeText('');
    setPdfBase64(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyze = async () => {
    if ((!resumeText.trim() && !pdfBase64) || !jobDescription.trim()) {
      setError('REQUIRED: Resume data and Job Specification missing.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setAnalysis(null);

    try {
      const result = await analyzeResume(resumeText, jobDescription, pdfBase64 || undefined);
      setAnalysis(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'SYSTEM ERROR: Analysis sequence failed.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const THEME = {
    bg: isDarkMode ? 'bg-[#08070b]' : 'bg-[#f8f9ff]',
    text: isDarkMode ? 'text-white' : 'text-[#0f1226]',
    textMuted: isDarkMode ? 'text-indigo-300/40' : 'text-indigo-900/50',
    card: isDarkMode ? 'bg-white/[0.03]' : 'bg-white',
    border: isDarkMode ? 'border-white/[0.08]' : 'border-indigo-100',
    input: isDarkMode ? 'bg-black/20' : 'bg-indigo-50/50',
    secondaryCard: isDarkMode ? 'bg-indigo-500/5' : 'bg-indigo-50/30',
    accent: isDarkMode ? 'text-indigo-400' : 'text-indigo-600',
    gradient: isDarkMode 
      ? 'from-indigo-500 via-purple-500 to-rose-500' 
      : 'from-indigo-600 via-violet-600 to-pink-600',
  };

  return (
    <div className={cn("min-h-screen font-sans selection:bg-indigo-500 selection:text-white transition-colors duration-500 relative overflow-hidden", THEME.bg, THEME.text)}>
      {/* Animated Background Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-500/10 rounded-full blur-[120px] animate-pulse-gentle pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-rose-500/10 rounded-full blur-[120px] animate-pulse-gentle delay-1000 pointer-events-none" />
      <div className="absolute top-[20%] right-[10%] w-[20%] h-[20%] bg-purple-500/5 rounded-full blur-[100px] animate-float pointer-events-none" />

      {/* Header */}
      <header className={cn("max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row justify-between items-center border-b transition-all", THEME.border)}>
        <div className="flex flex-col md:flex-row items-center gap-10">
          <h1 className={cn("text-7xl md:text-8xl font-black tracking-tighter leading-none bg-gradient-to-br bg-clip-text text-transparent", THEME.gradient)}>
            ATS<br />CORE<span className={cn("text-indigo-500", !isDarkMode && "text-indigo-600")}>+</span>
          </h1>
          <button 
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={cn("p-4 rounded-3xl border transition-all hover:scale-110 active:scale-95 shadow-2xl backdrop-blur-xl bg-white/5", THEME.border)}
          >
            {isDarkMode ? <Sun className="w-5 h-5 text-indigo-400" /> : <Moon className="w-5 h-5 text-indigo-600" />}
          </button>
        </div>
        <div className={cn("text-right uppercase tracking-[0.3em] text-[10px] font-bold mt-4 md:mt-0 font-mono leading-relaxed", isDarkMode ? "opacity-30" : "opacity-60", THEME.textMuted)}>
          Diagnostic System / V3.0 PLATINUM<br />
          Engine: Gemini-1.5 / Prisma_Vision
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          
          {/* Input Panel */}
          <div className="lg:col-span-5 space-y-10 relative">
            {/* Scanning Overlay */}
            <AnimatePresence>
              {isAnalyzing && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-50 rounded-[2.5rem] bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center p-10 overflow-hidden"
                >
                  <motion.div 
                    initial={{ y: -100 }}
                    animate={{ y: [0, 400, 0] }}
                    transition={{ repeat: Infinity, duration: 2.5, ease: "linear" }}
                    className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-500 to-transparent shadow-[0_0_20px_#10b981]"
                  />
                  <div className="relative z-10 text-center space-y-6">
                    <div className="w-20 h-20 rounded-full border border-emerald-500/20 flex items-center justify-center mx-auto mb-4 relative">
                      <div className="absolute inset-0 rounded-full border border-emerald-500/40 animate-ping" />
                      <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-emerald-500 text-[10px] font-black uppercase tracking-[0.4em] animate-pulse">Processing Payload</p>
                      <h4 className="text-white text-lg font-black uppercase tracking-tighter">Neural Mapping...</h4>
                    </div>
                    <div className="flex gap-1 justify-center">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <motion.div 
                          key={i}
                          animate={{ height: [8, 24, 8] }}
                          transition={{ repeat: Infinity, duration: 1, delay: i * 0.1 }}
                          className="w-1 bg-emerald-500/40 rounded-full"
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-6">
              <p className={cn("text-[10px] uppercase tracking-[0.5em] font-black", THEME.textMuted)}>01 / Calibration Buffer</p>
              <div className={cn("h-0.5 w-[150px] bg-gradient-to-r via-indigo-500/50 to-transparent", THEME.gradient)}></div>
            </div>

            <div className="space-y-10">
              {/* Job Info */}
              <div className="space-y-4 group">
                <label className={cn("text-[11px] uppercase tracking-[0.2em] font-bold flex items-center gap-3 transition-colors group-focus-within:text-indigo-500", isDarkMode ? "opacity-40" : "opacity-70")}>
                  <div className="p-1 px-2 rounded-md bg-white/5 border border-white/5">0A</div>
                  Target Specification
                </label>
                <textarea
                  className={cn("w-full h-48 p-8 border rounded-[2.5rem] transition-all outline-none text-sm leading-relaxed font-mono placeholder:opacity-20 shadow-2xl resize-none backdrop-blur-md", THEME.input, THEME.border, "focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/30")}
                  placeholder="Paste Neural Target Specification..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />
              </div>

              {/* Resume Info */}
              <div className="space-y-4 group">
                <div className="flex justify-between items-center">
                  <label className={cn("text-[11px] uppercase tracking-[0.2em] font-bold flex items-center gap-3 transition-colors group-focus-within:text-indigo-500", isDarkMode ? "opacity-40" : "opacity-70")}>
                    <div className="p-1 px-2 rounded-md bg-white/5 border border-white/5">0B</div>
                    Neural Datastream
                  </label>
                  {fileName && (
                    <button 
                      onClick={clearFile}
                      className={cn("text-[11px] font-black transition-all flex items-center gap-2 px-4 py-1.5 rounded-full border border-rose-500/20 text-rose-500 hover:bg-rose-500 hover:text-white")}
                    >
                      <X className="w-4 h-4" /> Purge Cache
                    </button>
                  )}
                </div>
                
                {fileName ? (
                  <div className={cn("w-full p-14 border rounded-[2.5rem] flex flex-col items-center justify-center gap-6 group shadow-3xl relative overflow-hidden backdrop-blur-xl", THEME.input, THEME.border)}>
                    <div className="absolute top-0 right-0 p-6 opacity-[0.03] group-hover:rotate-12 transition-transform">
                      <ShieldCheck className="w-32 h-32" />
                    </div>
                    <div className={cn("w-20 h-20 rounded-[2rem] border-2 flex items-center justify-center shadow-[0_0_40px_rgba(99,102,241,0.2)] transition-transform group-hover:scale-110 group-hover:-rotate-3 bg-white dark:bg-[#0a0a0f]", THEME.border)}>
                      <FileText className={cn("w-8 h-8", THEME.accent)} />
                    </div>
                    <div className="text-center space-y-2">
                      <p className={cn("text-base font-black tracking-tight", THEME.text)}>{fileName}</p>
                      <div className="flex items-center gap-3 justify-center">
                        <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_15px_#10b981]"></div>
                        <p className={cn("text-[10px] uppercase tracking-[0.2em] font-black font-mono", THEME.textMuted)}>S_DATASTREAM ACTIVE</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={cn("w-full p-14 border border-dashed rounded-[2.5rem] flex flex-col items-center justify-center gap-8 cursor-pointer transition-all group overflow-hidden relative", THEME.secondaryCard, THEME.border, "hover:bg-indigo-500/10 hover:border-indigo-500/30 shadow-2xl")}
                  >
                    <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="w-20 h-20 rounded-[2rem] bg-indigo-500/5 border border-indigo-500/10 flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all shadow-xl backdrop-blur-sm">
                      <Upload className={cn("w-8 h-8 transition-colors", THEME.accent)} />
                    </div>
                    <div className="text-center space-y-2 relative z-10">
                      <p className={cn("text-sm font-black uppercase tracking-[0.2em] leading-none", THEME.text)}>Inject Processor Payload</p>
                      <p className={cn("text-[10px] font-bold uppercase tracking-[0.1em]", THEME.textMuted)}>PDF • DAT • MULTIMODAL READY</p>
                    </div>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileUpload} 
                      className="hidden" 
                      accept=".pdf,.txt"
                    />
                  </div>
                )}
                
                <div className="relative py-4">
                  <div className="absolute inset-0 flex items-center">
                    <span className={cn("w-full border-t", THEME.border)}></span>
                  </div>
                  <div className="relative flex justify-center text-[9px] uppercase tracking-tighter">
                    <span className={cn("px-6 font-black transition-colors rounded-full border opacity-60", THEME.bg, THEME.border, THEME.textMuted)}>OR RAW BUFFER</span>
                  </div>
                </div>

                <textarea
                  className={cn("w-full h-32 p-7 border rounded-[2rem] transition-all outline-none text-xs leading-relaxed font-mono placeholder:opacity-10 opacity-30 focus:opacity-100 resize-none", THEME.input, THEME.border, "focus:ring-2 focus:ring-zinc-500/20")}
                  placeholder="Direct Raw Injection..."
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                />
              </div>

              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className={cn(
                  "group relative w-full py-8 rounded-[2.5rem] font-black uppercase tracking-[0.4em] text-[12px] transition-all transform active:scale-[0.98] flex items-center justify-center gap-4 overflow-hidden shadow-2xl",
                  isAnalyzing 
                    ? "bg-indigo-900/20 text-indigo-300/30 cursor-not-allowed" 
                    : "bg-gradient-to-r text-white ring-1 ring-white/20",
                  !isAnalyzing && THEME.gradient
                )}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                {isAnalyzing ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <>
                    Initiate Deep Pulse Scan
                    <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                  </>
                )}
              </button>
              {error && (
                <div className={cn("p-6 border rounded-[1.5rem] flex items-start gap-4 shadow-sm", isDarkMode ? "bg-zinc-900/50 border-white/5" : "bg-rose-50 border-rose-100")}>
                  <AlertCircle className={cn("w-4 h-4 shrink-0 mt-0.5 shadow-sm", isDarkMode ? "text-zinc-400" : "text-rose-500")} />
                  <p className={cn("text-[10px] uppercase font-black tracking-wider leading-relaxed", isDarkMode ? "text-zinc-400" : "text-rose-600")}>{error}</p>
                </div>
              )}
            </div>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {analysis ? (
                <motion.div
                  key="results"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-12"
                >
                  <div className="space-y-3">
                    <p className={cn("text-[10px] uppercase tracking-[0.3em] font-black", THEME.textMuted)}>02 / Diagnostic Report</p>
                    <div className="h-0.5 w-16 bg-gradient-to-r from-emerald-400 to-transparent"></div>
                  </div>

                  {/* Score Header */}
                  <div className={cn("p-12 rounded-[4rem] border relative overflow-hidden flex flex-col md:flex-row items-center gap-12 group transition-all shadow-3xl", THEME.card, THEME.border)}>
                    <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform">
                      <ShieldCheck className="w-64 h-64" />
                    </div>
                    
                    <div className="relative z-10 text-center md:text-left">
                      <p className={cn("text-[10px] uppercase tracking-[0.5em] font-black mb-2", isDarkMode ? "opacity-30" : "opacity-50", THEME.textMuted)}>Compatibility Index</p>
                      <div className="flex items-baseline gap-2">
                        <motion.h3 
                          initial={{ scale: 0.5, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="text-[11rem] font-black leading-none tracking-tighter italic"
                        >
                          {analysis.score}
                        </motion.h3>
                        <span className="text-4xl opacity-10 font-black italic">%</span>
                      </div>
                    </div>

                    <div className="flex-1 space-y-10 relative z-10 w-full md:pt-14">
                      <div className={cn("h-3 w-full rounded-full overflow-hidden shadow-inner", isDarkMode ? "bg-white/5" : "bg-indigo-100/50")}>
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${analysis.score}%` }}
                          transition={{ duration: 2, ease: "circOut" }}
                          className={cn("h-full rounded-full shadow-[0_0_40px_-5px] relative overflow-hidden bg-gradient-to-r", 
                            THEME.gradient
                          )}
                        >
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
                        </motion.div>
                      </div>
                      <div className={cn("p-10 rounded-[2.5rem] border text-sm font-bold leading-relaxed tracking-wide italic shadow-2xl backdrop-blur-xl", THEME.secondaryCard, THEME.border)}>
                        <p className={cn(isDarkMode ? "text-indigo-100" : "text-indigo-950")}>" {analysis.summary} "</p>
                      </div>
                    </div>
                  </div>

                  {/* Feedback Hub */}
                  <div className="grid gap-10">
                    {/* Corrections */}
                    <div className="space-y-6">
                      <div className="flex items-center gap-4">
                        <h4 className={cn("text-[10px] uppercase tracking-[0.4em] font-black", isDarkMode ? "opacity-30" : "opacity-60", THEME.textMuted)}>Refactor Hub: Neural Correction Log</h4>
                        <div className={cn("h-px flex-1", THEME.border, "border-t opacity-40")}></div>
                      </div>
                      
                      <div className="grid gap-5">
                        {analysis.mistakes.map((m, i) => (
                          <motion.div 
                            key={i} 
                            whileHover={{ y: -5 }}
                            className={cn("p-10 border rounded-[3rem] transition-all shadow-xl group relative overflow-hidden", THEME.card, THEME.border)}
                          >
                            <div className="absolute top-0 right-0 p-6 opacity-[0.03]">
                              <Wand2 className="w-16 h-16" />
                            </div>
                            <div className="grid md:grid-cols-2 gap-12 relative z-10">
                              <div className="space-y-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse" />
                                  <p className="text-[10px] uppercase font-black text-rose-500 tracking-[0.2em]">S_ERROR_LOG</p>
                                </div>
                                <p className="text-sm font-black leading-relaxed">{m.issue}</p>
                              </div>
                              <div className={cn("space-y-4 border-l pl-10", THEME.border)}>
                                <div className="flex items-center gap-3">
                                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                                  <p className="text-[10px] uppercase font-black text-emerald-500 tracking-[0.2em]">PROC_RECTIFY</p>
                                </div>
                                <p className={cn("text-sm font-bold italic leading-relaxed", isDarkMode ? "opacity-100" : "opacity-100 text-zinc-900")}>"{m.correction}"</p>
                                <button 
                                  onClick={() => copyToClipboard(m.correction)}
                                  className={cn("text-[9px] uppercase font-black hover:opacity-100 transition-opacity flex items-center gap-1", isDarkMode ? "opacity-30" : "opacity-60")}
                                >
                                  <Info className="w-3 h-3" /> Copy Phrasing
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>

                    {/* Keywords Grid */}
                    <div className="grid xl:grid-cols-2 gap-10">
                      {/* Matched */}
                      <div className={cn("p-12 border rounded-[4rem] space-y-10 shadow-2xl relative overflow-hidden", THEME.card, THEME.border)}>
                        <div className="flex items-center justify-between border-b pb-8 border-zinc-500/10">
                          <h4 className={cn("text-[10px] uppercase tracking-[0.4em] font-black", THEME.textMuted)}>Active Matches</h4>
                          <div className={cn("text-[10px] font-black px-4 py-1.5 rounded-full border shadow-sm", THEME.border, THEME.input)}>
                            {analysis.matchedKeywords.length} DATA_UNITS
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                          {analysis.matchedKeywords.map((tag, i) => (
                            <span key={i} className={cn("px-5 py-2 text-[10px] font-black uppercase tracking-widest rounded-full border transition-all hover:scale-110 cursor-default shadow-sm", 
                              isDarkMode ? "bg-white text-black border-white" : "bg-black text-white border-black")}>
                                {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      {/* Targets */}
                      <div className={cn("p-12 border rounded-[4rem] space-y-10 shadow-2xl relative overflow-hidden", THEME.card, THEME.border)}>
                         <div className="flex items-center justify-between border-b pb-8 border-zinc-500/10">
                          <h4 className={cn("text-[10px] uppercase tracking-[0.4em] font-black", THEME.textMuted)}>Signal Deficits</h4>
                          <span className={cn("text-[9px] font-black px-4 py-1.5 rounded-full border border-rose-500/30 text-rose-500 bg-rose-500/5 shadow-sm")}>CRITICAL_GAP</span>
                        </div>
                        <div className="space-y-5">
                          {analysis.missingKeywords.map((item, i) => (
                            <div key={i} className={cn("p-7 border rounded-[2rem] space-y-4 transition-all hover:border-zinc-500/40 shadow-sm", THEME.secondaryCard, THEME.border)}>
                              <div className="flex justify-between items-center">
                                <span className={cn("px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-full border shadow-sm", 
                                  isDarkMode ? "bg-zinc-800 text-white border-white/10" : "bg-zinc-200 text-zinc-900 border-zinc-800/10")}>
                                  {item.value}
                                </span>
                              </div>
                              <div className="space-y-3">
                                <p className={cn("text-[11px] leading-relaxed font-bold", THEME.textMuted)}>
                                  {item.reason}
                                </p>
                                {item.jdReference && (
                                  <div className={cn("pt-4 italic text-[10px] border-t px-2 leading-relaxed opacity-60", THEME.border, THEME.textMuted)}>
                                    " {item.jdReference} "
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Protocol */}
                    <div className={cn("p-16 rounded-[5rem] shadow-3xl relative overflow-hidden group border-4", isDarkMode ? "bg-white text-black border-white/10" : "bg-zinc-950 text-white border-zinc-900/10")}>
                      <div className="absolute top-0 right-0 p-16 opacity-5 group-hover:scale-125 transition-transform duration-1000 rotate-12">
                        <Sparkles className="w-80 h-80" />
                      </div>
                      <div className="relative z-10">
                        <div className="flex items-center gap-6 mb-16">
                          <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xl", isDarkMode ? "bg-black" : "bg-white")}>
                            <ShieldCheck className={cn("w-7 h-7", isDarkMode ? "text-white" : "text-black")} />
                          </div>
                          <div>
                            <p className={cn("text-[11px] uppercase tracking-[0.5em] font-black mb-1", isDarkMode ? "opacity-50" : "opacity-70")}>Optimization Strategy</p>
                            <h3 className="text-4xl font-black uppercase tracking-tighter">Neural Protocol_X</h3>
                          </div>
                        </div>
                        <div className="grid md:grid-cols-2 gap-x-20 gap-y-12">
                          {analysis.suggestions.map((item, i) => (
                            <motion.div 
                              key={i} 
                              initial={{ opacity: 0, x: -20 }}
                              whileInView={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.1 }}
                              className="flex gap-8 group items-start"
                            >
                              <span className={cn("text-3xl font-black transition-opacity group-hover:opacity-100 italic", isDarkMode ? "opacity-15" : "opacity-30")}>0{i + 1}</span>
                              <div className="space-y-3">
                                <p className="text-base font-black leading-tight tracking-tight uppercase group-hover:translate-x-2 transition-transform duration-300">{item.value}</p>
                                <p className={cn("text-[11px] font-bold leading-relaxed max-w-xs", isDarkMode ? "opacity-60" : "opacity-80")}>{item.reason}</p>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Meta Signals */}
                    <div className={cn("grid md:grid-cols-2 gap-16 border-t pt-16 transition-colors px-4", THEME.border)}>
                      <div className="space-y-8">
                        <p className={cn("text-[11px] uppercase tracking-[0.5em] font-black opacity-30", THEME.textMuted)}>03 / Positive Vectors</p>
                        <div className="space-y-5">
                          {analysis.strengths.map((s, i) => (
                            <div key={i} className="flex items-center gap-5 text-[11px] font-black uppercase tracking-tighter hover:translate-x-2 transition-transform">
                              <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full shadow-[0_0_15px_#10b981] animate-pulse" />
                              <span className="opacity-80">{s}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-8">
                        <p className={cn("text-[11px] uppercase tracking-[0.5em] font-black opacity-30", THEME.textMuted)}>04 / Risk Identifiers</p>
                        <div className="space-y-5">
                          {analysis.weaknesses.map((w, i) => (
                            <div key={i} className="flex items-center gap-5 text-[11px] font-black uppercase tracking-tighter hover:translate-x-2 transition-transform text-rose-500/70">
                              <div className="w-2.5 h-2.5 bg-rose-500 rounded-full shadow-[0_0_15px_#ef4444] opacity-50" />
                              <span className="opacity-100">{w}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div key="empty" className={cn("h-[850px] border rounded-[5rem] flex flex-col items-center justify-center p-16 text-center transition-all relative overflow-hidden group shadow-3xl", THEME.secondaryCard, THEME.border)}>
                  <div className="absolute inset-0 bg-gradient-to-br from-transparent via-indigo-500/5 to-transparent animate-shimmer" />
                  <div className="w-48 h-48 rounded-full border-2 flex items-center justify-center mb-14 relative transition-all group-hover:scale-110 shadow-2xl bg-white/[0.02]" style={{ borderColor: isDarkMode ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.1)' }}>
                    <div className="absolute inset-0 rounded-full border-2 border-indigo-500/20 animate-ping group-hover:animate-none"></div>
                    <div className={cn("w-6 h-6 transition-all shadow-[0_0_60px_rgba(99,102,241,1)] group-hover:rotate-45", isDarkMode ? "bg-indigo-400" : "bg-indigo-600")}></div>
                  </div>
                  <h3 className={cn("text-6xl font-black uppercase tracking-tighter mb-8 bg-gradient-to-r bg-clip-text text-transparent animate-gradient-x", THEME.gradient)}>Calibration_Ready</h3>
                  <p className={cn("max-w-md text-[13px] uppercase tracking-[0.3em] font-black transition-opacity leading-relaxed", THEME.textMuted)}>
                    Inject Neural Datastream and Target Specification to Initiate V3.0 Processing Sequence.
                  </p>
                  <motion.div 
                    animate={{ y: [0, 15, 0], scale: [1, 1.1, 1] }}
                    transition={{ repeat: Infinity, duration: 3 }}
                    className="mt-28 p-6 bg-white/[0.02] rounded-full border"
                  >
                    <ArrowRight className={cn("w-12 h-12", THEME.accent)} />
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <footer className={cn("max-w-7xl mx-auto px-6 py-24 mt-40 border-t flex flex-col md:flex-row justify-between items-center text-[10px] font-mono uppercase tracking-[0.5em] transition-colors relative z-10", THEME.border, isDarkMode ? "opacity-30" : "opacity-60")}>
        <div className="mb-8 md:mb-0 flex items-center gap-6">
          <div className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse shadow-[0_0_20px_#6366f1]"></div>
          CORE_PRISMA PROTOCOL: ACTIVE_READY
        </div>
        <div className="flex gap-16">
          <span className="hover:opacity-100 transition-opacity cursor-crosshair tracking-widest font-bold">NODE_STATUS: STABLE</span>
          <span>© {new Date().getFullYear()} CORE_ATS_PLUS</span>
        </div>
      </footer>
    </div>
  );
}


