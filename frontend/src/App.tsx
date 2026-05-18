import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Wand2, CheckCircle2, AlertCircle, Copy, Download, RefreshCw, Facebook, Instagram, Twitter, Linkedin, MessageCircle, Heart, Repeat, Share, Bookmark } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

type Platform = 'raw' | 'twitter' | 'instagram' | 'linkedin' | 'facebook';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [domain, setDomain] = useState('general');
  const [tone, setTone] = useState('professional');
  
  const [status, setStatus] = useState<'idle' | 'generating' | 'done' | 'error'>('idle');
  const [result, setResult] = useState<{ content: string; image_url: string; processed_prompt: string } | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [platform, setPlatform] = useState<Platform>('raw');
  const [contentType, setContentType] = useState<'post' | 'script'>('post');

  const handleGenerate = async (type: 'post' | 'script') => {
    if (!prompt.trim()) return;
    
    setContentType(type);
    setStatus('generating');
    setResult(null);
    setImageLoaded(false);
    setPlatform('raw');
    
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, tone, domain, type }),
      });
      
      if (!response.ok) throw new Error('API Error');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let buffer = "";
      let currentText = "";
      
      while (reader && !done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          
          let boundary = buffer.indexOf('\n\n');
          while (boundary !== -1) {
            const message = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            
            const lines = message.split('\n');
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const dataStr = line.substring(6);
                try {
                  const data = JSON.parse(dataStr);
                  if (data.type === 'image') {
                    setResult({ content: "", image_url: data.url, processed_prompt: prompt });
                    setStatus('done');
                  } else if (data.type === 'text') {
                    currentText += data.content;
                    setResult(prev => prev ? { ...prev, content: currentText } : { content: currentText, image_url: "", processed_prompt: prompt });
                    if (type === 'script') setStatus('done');
                  } else if (data.type === 'done') {
                    setStatus('done');
                  } else if (data.type === 'error') {
                    console.error("Streaming error:", data.content);
                  }
                } catch (e) {}
              }
            }
            boundary = buffer.indexOf('\n\n');
          }
        }
      }
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  const handleCopy = () => {
    if (!result) return;
    const textToCopy = result.content;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(textToCopy).then(() => {
        alert("Copied to clipboard!");
      });
    }
  };

  const handleDownloadZip = async () => {
    if (!result) return;
    try {
      const zip = new JSZip();
      
      zip.file("content.txt", result.content);
      
      if (result.image_url) {
        const response = await fetch(result.image_url);
        const blob = await response.blob();
        zip.file("image.jpg", blob);
      }
      
      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, "post-content.zip");
    } catch (e) {
      console.error("Failed to generate zip", e);
      alert("Failed to download zip file.");
    }
  };

  const reset = () => {
    setStatus('idle');
    setResult(null);
  };

  return (
    <div className="min-h-screen bg-gray-950 font-sans relative overflow-x-hidden text-gray-200">
      {/* Background Orbs */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none flex justify-center items-center opacity-60">
        <div className="w-[500px] h-[500px] rounded-full bg-indigo-500 blur-[130px] mix-blend-screen absolute -top-[10%] -left-[10%] opacity-30 animate-pulse"></div>
        <div className="w-[600px] h-[600px] rounded-full bg-purple-600 blur-[150px] mix-blend-screen absolute top-[20%] -right-[15%] opacity-20"></div>
        <div className="w-[400px] h-[400px] rounded-full bg-pink-500 blur-[100px] mix-blend-screen absolute bottom-[10%] left-[10%] opacity-20"></div>
      </div>

      <div className="max-w-6xl mx-auto p-6 md:p-12 relative z-10 flex flex-col min-h-screen">
        <header className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3 cursor-pointer" onClick={reset}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-pink-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
              <Sparkles size={20} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">GenAI<span className="text-white/60">Platform</span></h1>
          </div>
          {status !== 'idle' && (
            <button onClick={reset} className="px-4 py-2 text-sm bg-white/5 hover:bg-white/10 rounded-full transition-colors border border-white/10">
              New Generation
            </button>
          )}
        </header>

        <main className={`flex-1 transition-all duration-700 ease-in-out ${status === 'idle' ? 'grid md:grid-cols-2 gap-12' : 'max-w-3xl mx-auto w-full'}`}>
          
          {/* Prompt Section */}
          <AnimatePresence mode="popLayout">
            {status === 'idle' && (
              <motion.div 
                key="prompt-section"
                initial={{ opacity: 0, x: -20 }} 
                animate={{ opacity: 1, x: 0 }} 
                exit={{ opacity: 0, scale: 0.95, filter: 'blur(10px)' }}
                transition={{ duration: 1.2, ease: "easeInOut" }}
              >
                <h2 className="text-5xl font-extrabold mb-6 leading-tight text-white">
                  AI <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-pink-400">Content</span> Generator
                </h2>
                <p className="text-gray-400 text-lg mb-8">
                  Harness the power of autonomous AI agents. Describe your needs, and we'll craft the perfect social media post with a tailored image.
                </p>

                <div className="bg-gray-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 mb-6 shadow-2xl">
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-400 mb-2">What do you want to create?</label>
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="e.g., I want to display my UV sun screen, make sure to display a woman using it..."
                      className="w-full h-32 bg-gray-950/50 border border-gray-700/50 rounded-xl p-4 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2">Platform Goal</label>
                      <select 
                        value={domain} onChange={(e) => setDomain(e.target.value)}
                        className="w-full bg-gray-950/50 border border-gray-700/50 rounded-xl p-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none"
                      >
                        <option value="social media marketing">Social Media Marketing</option>
                        <option value="personal brand">Personal Brand</option>
                        <option value="educational">Educational</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2">Tone</label>
                      <select 
                        value={tone} onChange={(e) => setTone(e.target.value)}
                        className="w-full bg-gray-950/50 border border-gray-700/50 rounded-xl p-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none"
                      >
                        <option value="professional">Professional</option>
                        <option value="casual">Casual</option>
                        <option value="engaging">Engaging / Viral</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <button 
                      onClick={() => handleGenerate('post')}
                      disabled={!prompt.trim()}
                      className="w-full py-4 rounded-xl bg-gradient-to-r from-indigo-500 to-pink-500 text-white font-bold flex flex-col items-center justify-center gap-1 hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none shadow-lg shadow-indigo-500/25"
                    >
                      <div className="flex items-center gap-2">
                        <Wand2 size={20} />
                        <span>Generate Post</span>
                      </div>
                    </button>
                    
                    <button 
                      onClick={() => handleGenerate('script')}
                      disabled={!prompt.trim()}
                      className="w-full py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-bold flex flex-col items-center justify-center gap-1 hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none shadow-lg shadow-cyan-500/25"
                    >
                      <div className="flex items-center gap-2">
                        <MessageCircle size={20} />
                        <span>Generate Script</span>
                      </div>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Results Section */}
          <AnimatePresence mode="wait">
            {status === 'generating' && (
              <motion.div 
                key="generating"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 1.2, ease: "easeInOut" }}
                className="bg-gray-900/60 backdrop-blur-xl border border-white/10 rounded-2xl h-[400px] flex flex-col items-center justify-center p-8 text-center"
              >
                <RefreshCw className="animate-spin text-pink-400 w-12 h-12 mb-6" />
                <h3 className="text-xl font-medium text-white mb-2">Crafting your content...</h3>
                <p className="text-gray-400">Please wait while the AI generates your image and copy.</p>
              </motion.div>
            )}

            {status === 'done' && result && (
              <motion.div 
                key="done"
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.2, ease: "easeInOut" }}
                className="w-full flex flex-col gap-6"
              >
                {/* Platform Selector */}
                <div className="flex justify-center gap-2 p-1 bg-gray-900/80 backdrop-blur-md rounded-xl border border-white/10 w-fit mx-auto overflow-x-auto">
                  {(['raw', 'twitter', 'instagram', 'linkedin', 'facebook'] as Platform[]).map(p => (
                    <button
                      key={p}
                      onClick={() => setPlatform(p)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize flex items-center gap-2 ${platform === p ? 'bg-white/10 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`}
                    >
                      {p === 'twitter' && <Twitter size={16} />}
                      {p === 'instagram' && <Instagram size={16} />}
                      {p === 'linkedin' && <Linkedin size={16} />}
                      {p === 'facebook' && <Facebook size={16} />}
                      {p === 'raw' && <Sparkles size={16} />}
                      {p === 'raw' ? 'Original' : p}
                    </button>
                  ))}
                </div>

                {/* Content Render */}
                <div className="w-full transition-all duration-500">
                  {platform === 'raw' && (
                    <div className="bg-gray-900/60 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                      <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/20">
                        <span className="font-medium flex items-center gap-2 text-indigo-300">
                          <CheckCircle2 size={18}/> {contentType === 'script' ? 'Generated Script' : 'Generated Output'}
                        </span>
                        <div className="flex gap-2">
                          {contentType === 'script' ? (
                            <button onClick={handleCopy} className="flex items-center gap-2 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-sm text-gray-200 transition-colors">
                              <Copy size={14}/> Copy Script
                            </button>
                          ) : (
                            <button onClick={handleDownloadZip} className="flex items-center gap-2 px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/30 rounded-lg text-sm text-indigo-300 transition-colors">
                              <Download size={14}/> Download Zip
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="p-6 md:p-8">
                        {contentType === 'post' && (
                          <div className="mb-8 rounded-xl overflow-hidden bg-gray-950 relative min-h-[300px] flex items-center justify-center border border-white/5">
                            {!imageLoaded && (
                              <div className="absolute inset-0 flex flex-col items-center justify-center text-pink-400 z-10 bg-gray-900">
                                <RefreshCw className="animate-spin w-8 h-8 mb-4" />
                                <span className="text-sm font-medium">Rendering Image...</span>
                              </div>
                            )}
                            {result.image_url && (
                              <img 
                                src={result.image_url} 
                                alt="Generated" 
                                className={`w-full h-auto object-cover transition-opacity duration-1000 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
                                onLoad={() => setImageLoaded(true)} 
                              />
                            )}
                          </div>
                        )}
                        
                        {/* Only show text once image has loaded (if post) or immediately (if script) */}
                        <div className={`prose prose-invert prose-indigo max-w-none transition-opacity duration-1000 ${(contentType === 'script' || imageLoaded) ? 'opacity-100' : 'opacity-0'}`}>
                          {(contentType === 'script' || imageLoaded) ? <ReactMarkdown>{result.content}</ReactMarkdown> : null}
                        </div>
                      </div>
                    </div>
                  )}

                  {platform === 'twitter' && (
                     <div className="max-w-xl mx-auto bg-black border border-gray-800 rounded-2xl overflow-hidden shadow-2xl font-sans text-gray-100">
                       <div className="p-4 flex gap-3">
                         <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex-shrink-0"></div>
                         <div className="flex-1">
                           <div className="flex items-center gap-1">
                             <span className="font-bold text-white">BrandOfficial</span>
                             <CheckCircle2 size={16} className="text-blue-400 fill-current" />
                             <span className="text-gray-500 text-sm">@BrandOfficial · 1m</span>
                           </div>
                           <div className="mt-1 text-[15px] whitespace-pre-wrap leading-tight">
                             {imageLoaded ? result.content.substring(0, 280) + (result.content.length > 280 ? '...' : '') : ''}
                           </div>
                           <div className="mt-3 rounded-2xl overflow-hidden border border-gray-800 relative bg-gray-900 min-h-[200px]">
                              {!imageLoaded && <div className="absolute inset-0 flex items-center justify-center"><RefreshCw className="animate-spin text-gray-500 w-6 h-6"/></div>}
                              <img src={result.image_url} className={`w-full object-cover transition-opacity ${imageLoaded ? 'opacity-100' : 'opacity-0'}`} onLoad={() => setImageLoaded(true)} />
                           </div>
                           <div className="flex justify-between items-center mt-3 text-gray-500 max-w-md">
                             <MessageCircle size={18} className="hover:text-blue-400 cursor-pointer transition-colors" />
                             <Repeat size={18} className="hover:text-green-400 cursor-pointer transition-colors" />
                             <Heart size={18} className="hover:text-pink-600 cursor-pointer transition-colors" />
                             <Share size={18} className="hover:text-blue-400 cursor-pointer transition-colors" />
                           </div>
                         </div>
                       </div>
                     </div>
                  )}

                  {platform === 'instagram' && (
                     <div className="max-w-md mx-auto bg-black border border-gray-800 rounded-md overflow-hidden shadow-2xl font-sans text-gray-100 pb-4">
                       <div className="p-3 flex items-center gap-3">
                         <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-500 p-[2px]">
                           <div className="w-full h-full bg-black rounded-full border border-black"></div>
                         </div>
                         <span className="font-semibold text-sm text-white">BrandOfficial</span>
                       </div>
                       <div className="w-full aspect-square bg-gray-900 relative">
                          {!imageLoaded && <div className="absolute inset-0 flex items-center justify-center"><RefreshCw className="animate-spin text-gray-500 w-6 h-6"/></div>}
                          <img src={result.image_url} className={`w-full h-full object-cover transition-opacity ${imageLoaded ? 'opacity-100' : 'opacity-0'}`} onLoad={() => setImageLoaded(true)} />
                       </div>
                       <div className="p-3">
                         <div className="flex justify-between items-center mb-2">
                           <div className="flex gap-4">
                             <Heart size={24} className="hover:text-gray-400 cursor-pointer" />
                             <MessageCircle size={24} className="hover:text-gray-400 cursor-pointer transform -scale-x-100" />
                             <Share size={24} className="hover:text-gray-400 cursor-pointer" />
                           </div>
                           <Bookmark size={24} className="hover:text-gray-400 cursor-pointer" />
                         </div>
                         <div className="font-semibold text-sm mb-1">1,234 likes</div>
                         <div className="text-sm">
                           <span className="font-semibold mr-2">BrandOfficial</span>
                           {imageLoaded ? result.content.split('\n')[0] : ''}
                           {imageLoaded && result.content.length > 100 && <span className="text-gray-500 cursor-pointer"> more</span>}
                         </div>
                       </div>
                     </div>
                  )}

                  {platform === 'linkedin' && (
                     <div className="max-w-xl mx-auto bg-[#1b1f23] border border-gray-700 rounded-xl overflow-hidden shadow-2xl font-sans text-gray-200">
                       <div className="p-4 flex gap-3">
                         <div className="w-12 h-12 rounded-full bg-gray-700 flex-shrink-0"></div>
                         <div className="flex flex-col justify-center">
                           <span className="font-bold text-white text-sm">Brand Official</span>
                           <span className="text-gray-400 text-xs">Innovating the future of skincare</span>
                           <span className="text-gray-500 text-xs flex items-center gap-1">1h • 🌐</span>
                         </div>
                       </div>
                       <div className="px-4 pb-2 text-sm whitespace-pre-wrap">
                         {imageLoaded ? result.content : ''}
                       </div>
                       <div className="w-full bg-gray-900 relative min-h-[300px]">
                          {!imageLoaded && <div className="absolute inset-0 flex items-center justify-center"><RefreshCw className="animate-spin text-gray-500 w-6 h-6"/></div>}
                          <img src={result.image_url} className={`w-full object-cover transition-opacity ${imageLoaded ? 'opacity-100' : 'opacity-0'}`} onLoad={() => setImageLoaded(true)} />
                       </div>
                       <div className="px-4 py-3 flex gap-6 border-t border-gray-700 text-gray-400 font-medium text-sm">
                         <div className="flex items-center gap-2 hover:text-gray-200 cursor-pointer"><Heart size={18}/> Like</div>
                         <div className="flex items-center gap-2 hover:text-gray-200 cursor-pointer"><MessageCircle size={18}/> Comment</div>
                         <div className="flex items-center gap-2 hover:text-gray-200 cursor-pointer"><Repeat size={18}/> Repost</div>
                         <div className="flex items-center gap-2 hover:text-gray-200 cursor-pointer"><Share size={18}/> Send</div>
                       </div>
                     </div>
                  )}

                  {platform === 'facebook' && (
                     <div className="max-w-xl mx-auto bg-[#242526] border border-gray-700 rounded-xl overflow-hidden shadow-2xl font-sans text-[#E4E6EB]">
                       <div className="p-4 flex gap-3">
                         <div className="w-10 h-10 rounded-full bg-blue-600 flex-shrink-0"></div>
                         <div className="flex flex-col justify-center">
                           <span className="font-semibold text-[15px]">Brand Official</span>
                           <span className="text-[#B0B3B8] text-[13px] flex items-center gap-1">1 hr • 🌐</span>
                         </div>
                       </div>
                       <div className="px-4 pb-3 text-[15px] whitespace-pre-wrap">
                         {imageLoaded ? result.content : ''}
                       </div>
                       <div className="w-full bg-black relative min-h-[300px]">
                          {!imageLoaded && <div className="absolute inset-0 flex items-center justify-center"><RefreshCw className="animate-spin text-gray-500 w-6 h-6"/></div>}
                          <img src={result.image_url} className={`w-full object-cover transition-opacity ${imageLoaded ? 'opacity-100' : 'opacity-0'}`} onLoad={() => setImageLoaded(true)} />
                       </div>
                       <div className="px-4 py-1 flex justify-between items-center text-[#B0B3B8] text-[15px] border-b border-[#3E4042]">
                         <span className="py-2 flex items-center gap-1"><div className="bg-blue-500 rounded-full p-1"><Heart size={10} className="text-white fill-current"/></div> 1.2K</span>
                         <span className="py-2 hover:underline cursor-pointer">120 Comments • 45 Shares</span>
                       </div>
                       <div className="px-4 py-1 flex gap-1 text-[#B0B3B8] font-semibold text-[15px]">
                         <div className="flex-1 py-2 flex justify-center items-center gap-2 hover:bg-[#3A3B3C] rounded-md cursor-pointer"><Heart size={20}/> Like</div>
                         <div className="flex-1 py-2 flex justify-center items-center gap-2 hover:bg-[#3A3B3C] rounded-md cursor-pointer"><MessageCircle size={20}/> Comment</div>
                         <div className="flex-1 py-2 flex justify-center items-center gap-2 hover:bg-[#3A3B3C] rounded-md cursor-pointer"><Share size={20}/> Share</div>
                       </div>
                     </div>
                  )}
                </div>
              </motion.div>
            )}

            {status === 'error' && (
              <motion.div 
                key="error"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="bg-red-950/40 border border-red-500/30 rounded-2xl h-[400px] flex flex-col items-center justify-center p-8 text-center max-w-2xl mx-auto w-full"
              >
                <AlertCircle size={48} className="text-red-400 mb-4" />
                <h3 className="text-xl font-medium text-white mb-2">Generation Failed</h3>
                <p className="text-gray-400">
                  Our agents couldn't process your request. Check the backend logs for details.
                </p>
                <button onClick={reset} className="mt-6 px-6 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-lg transition-colors">
                  Try Again
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
