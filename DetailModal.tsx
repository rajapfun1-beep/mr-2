
import React, { useState } from 'react';
import { X, CheckCircle2, Info, Maximize2, Image as ImageIcon, Smartphone, FileText, ChevronLeft, Link2, Share2, AlertCircle } from 'lucide-react';
import { HardwarePart, Translations, Language, PhoneModel } from '../types.ts';

interface DetailModalProps {
  part: HardwarePart | null;
  onClose: () => void;
  t: Translations;
  lang: Language;
  // أضفنا الموديل لعرض توافقاته العامة
  parentModel?: PhoneModel | null;
}

const DetailModal: React.FC<DetailModalProps> = ({ part, onClose, t, lang, parentModel }) => {
  const [isFullscreenImage, setIsFullscreenImage] = useState(false);

  if (!part) return null;

  const isRtl = lang === 'ar';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-md p-0 sm:p-4 animate-in fade-in duration-300">
      <div className="w-full max-w-lg bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-2xl animate-in slide-in-from-bottom-20 duration-500 flex flex-col max-h-[95vh]">
        
        {/* Header */}
        <div className="bg-white px-6 py-6 flex items-center justify-between border-b border-slate-50 shrink-0">
          <button onClick={onClose} className="text-slate-400 hover:text-slate-900 p-2 transition-all">
            <X size={24} />
          </button>
          <div className="text-center flex-1">
            <h2 className="text-xl font-bold text-slate-800 uppercase tracking-tight truncate px-2">
              {part.name}
            </h2>
          </div>
          <div className="w-10 flex justify-end">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-full">
               <Info size={18} />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6 bg-[#f8fafc]/50">
          
          {/* Main Info Card */}
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
            <div className="p-5 flex items-center justify-between">
               <div className="flex-1 text-right">
                  <p className="text-[10px] font-bold text-slate-300 uppercase mb-1">{isRtl ? 'الموديل التقني' : 'Technical Model'}</p>
                  <p className="text-lg font-bold text-slate-800 font-mono tracking-wider">{part.modelCode}</p>
               </div>
               <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/20">
                  <Smartphone size={24} />
               </div>
            </div>
            
            <div className="p-5">
               <p className="text-[10px] font-bold text-slate-300 uppercase mb-2">{isRtl ? 'الوصف الفني' : 'Technical Description'}</p>
               <p className="text-sm font-bold text-slate-600 leading-relaxed bg-slate-50/50 p-4 rounded-2xl border border-slate-100/50">
                 {part.description || (isRtl ? 'لا يوجد وصف متاح حالياً لهذه القطعة.' : 'No description available for this part.')}
               </p>
            </div>
          </div>

          {/* Visual Reference Section */}
          {part.imageUrl && (
            <div className="space-y-3">
               <div className="flex items-center gap-2 px-2">
                 <ImageIcon size={14} className="text-slate-400" />
                 <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">{isRtl ? 'صورة توضيحية' : 'Visual Reference'}</h3>
               </div>
               <div 
                 onClick={() => setIsFullscreenImage(true)}
                 className="relative aspect-video rounded-[2rem] overflow-hidden border border-slate-200 bg-white shadow-md flex items-center justify-center group cursor-pointer"
               >
                 <img src={part.imageUrl} className="w-full h-full object-contain p-4 transition-transform group-hover:scale-105" alt={part.name} />
                 <div className="absolute inset-0 bg-blue-600/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                   <div className="p-4 bg-white/90 backdrop-blur rounded-full shadow-2xl scale-75 group-hover:scale-100 transition-transform">
                     <Maximize2 size={24} className="text-blue-600" />
                   </div>
                 </div>
               </div>
            </div>
          )}

          {/* Part Specific Compatibility */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <Link2 size={14} className="text-blue-500" />
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">{isRtl ? 'توافقات هذه القطعة' : 'Part Compatibility'}</h3>
              </div>
              <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">{part.compatibleModels.length}</span>
            </div>
            
            <div className="flex flex-wrap gap-2">
               {part.compatibleModels.length > 0 ? (
                 part.compatibleModels.map((model, idx) => (
                   <div key={idx} className="bg-white border border-blue-100 pl-4 pr-1 py-1 rounded-full flex items-center gap-2 shadow-sm animate-in zoom-in-95 duration-300" style={{ animationDelay: `${idx * 50}ms` }}>
                      <span className="text-xs font-bold text-slate-700 uppercase">{model}</span>
                      <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white">
                         <CheckCircle2 size={12} />
                      </div>
                   </div>
                 ))
               ) : (
                 <div className="w-full bg-slate-100/50 p-6 rounded-3xl border border-dashed border-slate-200 text-center">
                    <p className="text-xs font-bold text-slate-400 italic">{isRtl ? 'هذه القطعة حصرية لهذا الموديل فقط' : 'This part is exclusive to this model'}</p>
                 </div>
               )}
            </div>
          </div>

          {/* Device General Compatibility - Hardware Sharing */}
          {parentModel?.compatibleModels && parentModel.compatibleModels.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-slate-200/50">
              <div className="flex items-center gap-2 px-2">
                <Share2 size={14} className="text-emerald-500" />
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">{isRtl ? 'توافقات الجهاز العامة' : 'Device Compatibility'}</h3>
              </div>
              <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-3xl space-y-3">
                 <p className="text-[10px] font-bold text-emerald-700 leading-tight">
                   {isRtl ? 'تنبيه: هذا الهاتف يشارك قطعاً (مثل الشاشة أو البطارية) مع الأجهزة التالية:' : 'Note: This device shares hardware with:'}
                 </p>
                 <div className="flex flex-wrap gap-2">
                   {parentModel.compatibleModels.map((m, i) => (
                     <span key={i} className="bg-white text-emerald-600 px-3 py-1.5 rounded-xl text-[11px] font-bold border border-emerald-100 shadow-sm flex items-center gap-1.5">
                       <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                       {m}
                     </span>
                   ))}
                 </div>
              </div>
            </div>
          )}
          
          <div className="h-4"></div>
        </div>
      </div>

      {/* Fullscreen Overlay */}
      {isFullscreenImage && part.imageUrl && (
        <div className="fixed inset-0 z-[100] bg-slate-950/98 flex items-center justify-center p-4 animate-in fade-in duration-300" onClick={() => setIsFullscreenImage(false)}>
          <button className="absolute top-8 right-8 text-white/50 hover:text-white transition-colors p-2 bg-white/10 rounded-full"><X size={32} /></button>
          <img src={part.imageUrl} className="max-w-full max-h-full object-contain animate-in zoom-in duration-300" alt={part.name} />
        </div>
      )}
    </div>
  );
};

export default DetailModal;
