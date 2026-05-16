import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Wand2, CheckCircle2, AlertCircle, Copy, Download, RefreshCw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [domain, setDomain] = useState('general');
  const [tone, setTone] = useState('professional');
  
  const [status, setStatus] = useState<'idle' | 'preprocessing' | 'generating' | 'postprocessing' | 'done' | 'error'>('idle');
  const [result, setResult] = useState<{ content: string; script: string; image_url: string; processed_prompt: string } | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    // Simulate pipeline steps
    setStatus('preprocessing');
    await new Promise((r) => setTimeout(r, 1000));
    
    setStatus('generating');
    
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, tone, domain }),
      });
      
      setStatus('postprocessing');
      await new Promise((r) => setTimeout(r, 800));

      if (!response.ok) throw new Error('API Error');

      const data = await response.json();
      setResult(data);
      setImageLoaded(false);
      setStatus('done');
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  const handleGenerateImageOnly = async () => {
    if (!result) return;
    setIsGeneratingImage(true);
    try {
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: result.processed_prompt || prompt }),
      });
      if (!response.ok) throw new Error('Image generation failed');
      const data = await response.json();
      setResult(prev => prev ? { ...prev, image_url: data.image_url } : prev);
      setImageLoaded(false);
    } catch (err) {
      console.error(err);
      alert('Failed to generate image. Please try again.');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    const textToCopy = `Content:\n${result.content}`;
    
    let success = false;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(textToCopy).then(() => {
        const btn = document.getElementById('copy-btn');
        if (btn) { btn.style.color = '#4ade80'; setTimeout(() => btn.style.color = '', 2000); }
      }).catch(err => {
        console.error('Clipboard API failed', err);
        fallbackCopy(textToCopy);
      });
    } else {
      fallbackCopy(textToCopy);
    }
  };

  const fallbackCopy = (text: string) => {
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      // Avoid scrolling to bottom
      textArea.style.top = "0";
      textArea.style.left = "0";
      textArea.style.position = "fixed";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      
      if (successful) {
        const btn = document.getElementById('copy-btn');
        if (btn) { btn.style.color = '#4ade80'; setTimeout(() => btn.style.color = '', 2000); }
      } else {
        alert('Failed to copy to clipboard. Please select the text manually.');
      }
    } catch (err) {
      console.error('Fallback copy failed', err);
      alert('Failed to copy to clipboard. Please select the text manually.');
    }
  };

  const handleDownload = () => {
    if (result) {
      const element = document.createElement("a");
      const file = new Blob([`Content:\n${result.content}`], {type: 'text/markdown'});
      element.href = URL.createObjectURL(file);
      element.download = "ai_content.txt";
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
    }
  };

  const handleImageDownload = async () => {
    if (!result?.image_url) return;
    try {
      const response = await fetch(result.image_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `generated_image.jpg`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading image:', error);
      alert('Failed to download image due to browser restrictions. Try right-clicking the image and selecting "Save Image As".');
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 font-sans relative overflow-hidden">
      {/* Background Orbs - Rainbow theme */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none flex justify-center items-center opacity-60">
        <div className="w-[500px] h-[500px] rounded-full bg-red-500 blur-[130px] mix-blend-screen absolute -top-[10%] -left-[10%] opacity-50 animate-pulse"></div>
        <div className="w-[600px] h-[600px] rounded-full bg-yellow-400 blur-[150px] mix-blend-screen absolute top-[20%] -right-[15%] opacity-40"></div>
        <div className="w-[400px] h-[400px] rounded-full bg-green-500 blur-[100px] mix-blend-screen absolute bottom-[10%] left-[10%] opacity-30"></div>
        <div className="w-[500px] h-[500px] rounded-full bg-blue-500 blur-[130px] mix-blend-screen absolute bottom-[20%] right-[30%] opacity-40 animate-pulse"></div>
        <div className="w-[500px] h-[500px] rounded-full bg-purple-500 blur-[130px] mix-blend-screen absolute top-[40%] left-[40%] opacity-30"></div>
      </div>

      <div className="max-w-6xl mx-auto p-6 md:p-12 relative z-10 flex flex-col min-h-screen">
        <header className="flex justify-between items-center mb-16">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
              <Sparkles size={20} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">GenAI<span className="text-white/60">Platform</span></h1>
          </div>
          <div className="text-sm px-4 py-2 rounded-full glass-panel flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span> Multi-Agent Active
          </div>
        </header>

        <main className="flex-1 grid md:grid-cols-2 gap-12 items-start">
          {/* Left Column - Input */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <h2 className="text-5xl font-extrabold mb-6 leading-tight">
              AI <span className="gradient-text">Content</span> Generator
            </h2>
            <p className="text-gray-400 text-lg mb-8">
              Harness the power of autonomous AI agents. Just describe what you need, and watch our multi-agent pipeline generate, refine and format your content.
            </p>

            <div className="glass-panel rounded-2xl p-6 mb-6 relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-red-500 via-yellow-500 to-blue-500 rounded-2xl opacity-0 group-focus-within:opacity-20 transition-opacity duration-300 pointer-events-none"></div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-400 mb-2">What do you want to create?</label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., Write a 500-word blog post about AI in healthcare..."
                  className="w-full h-32 bg-gray-900/50 border border-gray-700/50 rounded-xl p-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Domain</label>
                  <select 
                    value={domain} onChange={(e) => setDomain(e.target.value)}
                    className="w-full bg-gray-900/50 border border-gray-700/50 rounded-xl p-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none"
                  >
                    <option value="general">General</option>
                    <option value="coding">Coding / Tech</option>
                    <option value="marketing">Marketing</option>
                    <option value="healthcare">Healthcare</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Tone</label>
                  <select 
                    value={tone} onChange={(e) => setTone(e.target.value)}
                    className="w-full bg-gray-900/50 border border-gray-700/50 rounded-xl p-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none"
                  >
                    <option value="professional">Professional</option>
                    <option value="casual">Casual</option>
                    <option value="humorous">Humorous</option>
                    <option value="persuasive">Persuasive</option>
                  </select>
                </div>
              </div>

              <button 
                onClick={handleGenerate}
                disabled={status !== 'idle' && status !== 'done' && status !== 'error'}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-red-500 via-yellow-500 to-purple-500 text-white font-bold flex flex-col items-center justify-center gap-1 hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none relative overflow-hidden shadow-lg shadow-yellow-500/20"
              >
                <div className="flex items-center gap-2">
                  <Wand2 size={20} />
                  <span>Generate Magic</span>
                </div>
              </button>
            </div>
            
            <div className="text-sm text-gray-500 flex items-center gap-2 mt-4 ml-2">
              <Sparkles size={16} className="text-purple-400" />
              <span>Powered by Open-Source AI Models</span>
            </div>
          </motion.div>

          {/* Right Column - Status / Output */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
            <AnimatePresence mode="wait">
              {status === 'idle' && (
                <motion.div 
                  key="idle"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="glass-panel rounded-2xl h-[500px] flex flex-col items-center justify-center p-8 text-center"
                >
                  <div className="w-20 h-20 rounded-full bg-gray-800/50 flex items-center justify-center mb-6">
                    <Sparkles className="text-gray-500 w-10 h-10" />
                  </div>
                  <h3 className="text-xl font-medium text-white mb-2">Awaiting Instructions</h3>
                  <p className="text-gray-400 max-w-sm">
                    Enter a prompt to see the multi-agent pipeline in action. The agents will preprocess, generate, and polish your content.
                  </p>
                </motion.div>
              )}

              {(status === 'preprocessing' || status === 'generating' || status === 'postprocessing') && (
                <motion.div 
                  key="loading"
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  className="glass-panel rounded-2xl h-[500px] flex flex-col p-8 items-center justify-center text-center"
                >
                   <RefreshCw className="animate-spin text-purple-400 w-16 h-16 mb-6" />
                   <h3 className="text-xl font-medium text-white mb-2">Generating Content...</h3>
                   <p className="text-gray-400">Please wait while the AI generates your article, script, and image.</p>
                </motion.div>
              )}

              {status === 'done' && result && (
                <motion.div 
                  key="done"
                  initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                  className="glass-panel rounded-2xl bg-white/10 border-indigo-500/30 overflow-hidden flex flex-col h-auto min-h-[500px]"
                >
                  <div className="bg-gray-900/60 p-4 border-b border-white/10 flex justify-between items-center backdrop-blur-xl">
                    <div className="flex items-center gap-2">
                       <CheckCircle2 size={18} className="text-green-400" />
                       <span className="text-sm font-medium">Content Generated</span>
                    </div>
                    <div className="flex gap-2">
                      <button id="copy-btn" onClick={handleCopy} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors" title="Copy text">
                        <Copy size={16} className="text-gray-300" />
                      </button>
                      <button onClick={handleDownload} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors" title="Download">
                        <Download size={16} className="text-gray-300" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="p-6 flex-1 overflow-y-auto custom-scrollbar">
                    
                    {result.image_url ? (
                      <div className="mb-8 rounded-xl overflow-hidden border border-white/10 shadow-lg relative group min-h-[300px] bg-gray-900 flex items-center justify-center">
                        {!imageLoaded && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-purple-400 z-10">
                            <RefreshCw className="animate-spin w-10 h-10 mb-4" />
                            <span className="text-sm font-medium">Loading Image...</span>
                          </div>
                        )}
                        <img 
                          src={result.image_url} 
                          alt="Generated Content" 
                          className={`w-full h-auto object-cover transition-opacity duration-700 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
                          onLoad={() => setImageLoaded(true)} 
                        />
                        {imageLoaded && (
                          <button 
                            onClick={handleImageDownload}
                            className="absolute bottom-4 right-4 bg-gray-900/80 hover:bg-black text-white p-2 rounded-lg backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2 z-20 shadow-xl"
                            title="Download Image"
                          >
                            <Download size={16} /> <span className="text-sm font-medium">Download Image</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="mb-8 p-6 rounded-xl border border-dashed border-gray-700 bg-gray-900/50 flex flex-col items-center justify-center text-center">
                        <Wand2 className="text-gray-500 mb-3" size={32} />
                        <h4 className="text-lg font-medium text-white mb-2">No Image Generated</h4>
                        <p className="text-sm text-gray-400 mb-4">You can request an AI-generated image for this content.</p>
                        <button 
                          onClick={handleGenerateImageOnly}
                          disabled={isGeneratingImage}
                          className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
                        >
                          {isGeneratingImage ? <RefreshCw className="animate-spin" size={16} /> : <Sparkles size={16} />}
                          {isGeneratingImage ? 'Generating Image...' : 'Generate Image'}
                        </button>
                      </div>
                    )}
                    
                    <h4 className="text-xl font-semibold text-white mb-4 border-b border-white/10 pb-2">Generated Content</h4>
                    <div className="prose prose-invert prose-indigo max-w-none text-gray-200 mb-8">
                      <ReactMarkdown>{result.content}</ReactMarkdown>
                    </div>
                  </div>
                </motion.div>
              )}

              {status === 'error' && (
                <motion.div 
                  key="error"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="glass-panel rounded-2xl h-[500px] flex flex-col items-center justify-center p-8 text-center border-red-500/30 bg-red-950/20"
                >
                  <AlertCircle size={48} className="text-red-500 mb-4" />
                  <h3 className="text-xl font-medium text-white mb-2">Generation Failed</h3>
                  <p className="text-gray-400">
                    Our agents couldn't process your request. Is the backend server running on port 8000?
                  </p>
                  <button onClick={() => setStatus('idle')} className="mt-6 px-6 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-lg transition-colors">
                    Try Again
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </main>
      </div>
    </div>
  );
}

function PipelineStep({ title, desc, active, done, icon }: { title: string, desc: string, active: boolean, done: boolean, icon: React.ReactNode }) {
  return (
    <div className={`flex items-start gap-4 p-4 rounded-xl transition-all duration-500 ${active ? 'bg-white/10 shadow-lg scale-105' : 'opacity-60'} ${done ? 'opacity-40' : ''}`}>
      <div className="mt-1">
        {done ? <CheckCircle2 className="text-green-500" /> : icon}
      </div>
      <div>
        <h4 className={`font-medium ${active ? 'text-white' : 'text-gray-300'}`}>{title}</h4>
        <p className="text-sm text-gray-400 mt-1">{desc}</p>
      </div>
    </div>
  );
}
