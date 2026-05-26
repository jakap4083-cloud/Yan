import React, { useState, useEffect, useRef } from 'react';
import { Send, Upload, X, MessageSquare, AlertCircle, FileText, CheckCheck } from 'lucide-react';
import { ChatMessage } from '../types';

interface LiveChatProps {
  onBack: () => void;
}

export default function LiveChat({ onBack }: LiveChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [attachedFile, setAttachedFile] = useState<{ name: string; url: string; type: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load chat messages from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('noxara_chat_msgs');
    if (saved) {
      setMessages(JSON.parse(saved));
    } else {
      const defaultMsgs: ChatMessage[] = [
        {
          id: '1',
          sender: 'admin',
          message: 'Halo! Selamat datang di Layanan Dukungan Pelanggan NOXARA. Ada yang bisa kami bantu mengenai deposit, penarikan, atau mining kamu?',
          created_at: new Date(Date.now() - 3600000).toISOString()
        }
      ];
      setMessages(defaultMsgs);
      localStorage.setItem('noxara_chat_msgs', JSON.stringify(defaultMsgs));
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle fake file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setErrorMsg('Tipe file tidak valid. Hanya JPG, PNG, WEBP, dan PDF diperbolehkan.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('file melebihi batas 2MB.');
      return;
    }

    setIsUploading(true);
    // Simulate uploading delay
    setTimeout(() => {
      const isPdf = file.type === 'application/pdf';
      const fakeUrl = isPdf 
        ? 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' 
        : URL.createObjectURL(file);
        
      setAttachedFile({
        name: file.name,
        url: fakeUrl,
        type: file.type
      });
      setIsUploading(false);
    }, 1000);
  };

  const clearAttachment = () => {
    setAttachedFile(null);
  };

  // Send message
  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !attachedFile) return;

    const newMsg: ChatMessage = {
      id: 'usr_' + Date.now(),
      sender: 'user',
      message: input.trim(),
      created_at: new Date().toISOString(),
      ...(attachedFile && { file_url: attachedFile.url, file_type: attachedFile.type })
    };

    const updated = [...messages, newMsg];
    setMessages(updated);
    localStorage.setItem('noxara_chat_msgs', JSON.stringify(updated));
    setInput('');
    clearAttachment();

    // Trigger fake automated admin reply
    setTimeout(() => {
      const replies = [
        "Terima kasih atas pesan Anda. Pengajuan sedang dievaluasi oleh Tim Keuangan kami. Mohon ditunggu max 1-2 jam kerja.",
        "Halo, kendala penambangan cloud kamu sedang dicek oleh tim IT NOXARA. Mohon pastikan kamu sudah menyalakan miner dalam menu Mining.",
        "Untuk deposit QRIS Cashify akan masuk secara instan setelah pembayaran terdeteksi sukses. Klik tombol Cek Status jika saldo belum terupdate.",
        "Siap, kami akan bantu koordinasikan dengan CS Penilai VIP. Silakan kirimkan screenshot mutasi pembayaran jika diperlukan.",
        "Layanan kami online 24 jam. Pesan kamu sudah dicatat dan admin CS akan merespon detail dalam beberapa saat."
      ];
      
      const randomReply = replies[Math.floor(Math.random() * replies.length)];
      
      const adminMsg: ChatMessage = {
        id: 'adm_' + Date.now(),
        sender: 'admin',
        message: randomReply,
        created_at: new Date().toISOString()
      };
      
      setMessages(prev => {
        const next = [...prev, adminMsg];
        localStorage.setItem('noxara_chat_msgs', JSON.stringify(next));
        return next;
      });
    }, 2000);
  };

  return (
    <div className="flex flex-col h-full bg-teal-bg">
      {/* Header */}
      <div className="flex items-center justify-between bg-teal-primary text-white px-4 py-3.5 shadow-md">
        <button 
          onClick={onBack}
          className="p-1 hover:bg-teal-primary/80 rounded"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="text-center flex-1 pr-6">
          <h1 className="font-display font-semibold tracking-tight text-white text-base">CS Live Chat NOXARA</h1>
          <div className="flex items-center justify-center space-x-1.5 mt-0.5">
            <span className="w-1.5 h-1.5 bg-teal-accent rounded-full animate-pulse"></span>
            <span className="text-[10px] text-teal-accent tracking-wider uppercase font-medium">Tim Online</span>
          </div>
        </div>
      </div>

      {/* Messages list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 space-y-reverse flex flex-col-reverse">
        <div ref={messagesEndRef} />
        
        {/* Render reverse for scroll bottom design pattern */}
        {[...messages].reverse().map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div 
              key={msg.id}
              className={`flex ${isUser ? 'justify-end' : 'justify-start'} max-w-full`}
            >
              <div 
                className={`rounded-2xl px-3.5 py-2.5 max-w-[85%] shadow-sm ${
                  isUser 
                    ? 'bg-teal-primary text-white rounded-br-none border border-teal-primary/20' 
                    : 'bg-teal-surface text-teal-text rounded-bl-none border border-teal-border/40'
                }`}
              >
                {/* File Attachment view if exists */}
                {msg.file_url && (
                  <div className="mb-2.5 rounded-lg overflow-hidden border border-teal-border/30 bg-black/5 p-1">
                    {msg.file_type?.startsWith('image/') ? (
                      <img 
                        src={msg.file_url} 
                        alt="attachment" 
                        className="max-h-[160px] object-contain rounded"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="flex items-center space-x-2 py-2 px-1 text-xs">
                        <FileText className={`w-6 h-6 ${isUser ? 'text-teal-accent' : 'text-teal-primary'}`} />
                        <span className={`font-medium ${isUser ? 'text-white' : 'text-teal-text'} truncate max-w-[120px]`}>
                          Terkirim.pdf
                        </span>
                      </div>
                    )}
                  </div>
                )}
                
                {msg.message && <p className="text-sm font-sans break-words">{msg.message}</p>}
                
                <div className="flex items-center justify-end space-x-1 mt-1">
                  <span className={`text-[9px] ${isUser ? 'text-teal-accent' : 'text-teal-text-muted'}`}>
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {isUser && <CheckCheck className="w-3.5 h-3.5 text-teal-accent" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Upload constraint errors */}
      {errorMsg && (
        <div className="mx-4 my-1.5 p-2 bg-red-100 text-red-700 rounded-lg text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* File Attachment preview */}
      {attachedFile && (
        <div className="mx-4 my-1.5 bg-teal-surface-soft border border-teal-border rounded-xl p-2.5 flex items-center justify-between">
          <div className="flex items-center space-x-2.5 text-xs truncate">
            {attachedFile.type.startsWith('image/') ? (
              <img 
                src={attachedFile.url} 
                className="w-10 h-10 object-cover rounded-lg border border-teal-border" 
                alt="preview" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <FileText className="w-10 h-10 text-teal-primary" />
            )}
            <div className="truncate text-left max-w-[150px]">
              <p className="font-semibold text-teal-text truncate">{attachedFile.name}</p>
              <span className="text-[10px] text-teal-text-muted">Siap kirim (Max 2MB)</span>
            </div>
          </div>
          <button 
            type="button"
            onClick={clearAttachment}
            className="p-1 text-teal-text/70 hover:text-red-600 hover:bg-teal-bg rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Footer input form */}
      <form 
        onSubmit={handleSend}
        className="bg-teal-surface border-t border-teal-border/60 p-3 flex items-center space-x-2"
      >
        <label className="cursor-pointer p-2.5 bg-teal-bg hover:bg-teal-surface-soft text-teal-primary rounded-xl transition-all border border-teal-border/30">
          <Upload className={`w-5 h-5 ${isUploading ? 'animate-bounce' : ''}`} />
          <input 
            type="file" 
            className="hidden" 
            accept="image/*,application/pdf"
            onChange={handleFileUpload} 
            disabled={isUploading}
          />
        </label>
        
        <input 
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isUploading ? 'Mengunggah berkas...' : 'Ketik pesan bantuan...'}
          className="flex-1 bg-teal-bg border border-teal-border focus:border-teal-primary rounded-xl px-3.5 py-2.5 text-sm font-sans focus:outline-none placeholder:text-teal-text-muted/60 text-teal-text"
          disabled={isUploading}
        />
        
        <button 
          type="submit"
          disabled={(!input.trim() && !attachedFile) || isUploading}
          className="p-2.5 bg-teal-primary hover:bg-teal-primary/95 text-white disabled:bg-teal-border/60 disabled:cursor-not-allowed rounded-xl shadow-md transition-all shrink-0"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
