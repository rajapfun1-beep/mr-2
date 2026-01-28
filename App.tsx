
import React, { useState, useEffect, useMemo } from 'react';
import { Search, ChevronLeft, ArrowRight, Menu, Plus, Globe, ShieldCheck, Clock, X as CloseIcon, Smartphone, Box, Cpu, Hash, LayoutGrid, Lock, LogOut, AlertTriangle, ChevronDown, ChevronUp, BookOpen, Maximize2, Settings, Zap, Loader2, CheckCircle2, Info, Link2, Cloud, CloudOff } from 'lucide-react';
import { CATEGORIES, TRANSLATIONS, BRANDS as INITIAL_BRANDS, INITIAL_MODELS, INITIAL_PARTS } from './constants.tsx';
import { Category, HardwarePart, Language, Brand, PhoneModel, CommonFault } from './types.ts';
import DetailModal from './components/DetailModal.tsx';
import AdminPanel from './components/AdminPanel.tsx';
import { supabase } from './services/supabase.ts';

/**
 * SQL SCHEMA FOR SUPABASE (Run this in Supabase SQL Editor):
 * 
 * create table brands (id text primary key, name text not null, logo_url text);
 * create table models (id text primary key, brand_id text references brands(id), name text not null, model_code text, common_faults jsonb default '[]'::jsonb, compatible_models text[] default '{}'::text[]);
 * create table parts (id text primary key, model_id text references models(id), category_id text not null, name text not null, model_code text, description text, compatible_models text[] default '{}'::text[], image_url text);
 * create table settings (key text primary key, value text);
 */

const ADMIN_PASSWORD = '171020@#';

type ViewMode = 'explorer' | 'faults_library';

const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('ar');
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [dbStatus, setDbStatus] = useState<'connected' | 'offline' | 'error'>('offline');
  
  const [appLogo, setAppLogo] = useState<string | null>(null);
  const [appLogoSize, setAppLogoSize] = useState<number>(32);

  const [viewMode, setViewMode] = useState<ViewMode>('explorer');
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [selectedModel, setSelectedModel] = useState<PhoneModel | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [isFaultsCategorySelected, setIsFaultsCategorySelected] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPart, setSelectedPart] = useState<HardwarePart | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [expandedFaultId, setExpandedFaultId] = useState<string | null>(null);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);

  const [brands, setBrands] = useState<Brand[]>(INITIAL_BRANDS);
  const [models, setModels] = useState<PhoneModel[]>(INITIAL_MODELS);
  const [parts, setParts] = useState<HardwarePart[]>(INITIAL_PARTS);

  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';

  useEffect(() => {
    const loader = document.getElementById('initial-loader');
    if (loader) {
      loader.style.opacity = '0';
      setTimeout(() => loader.remove(), 500);
    }
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [brandsRes, modelsRes, partsRes, settingsRes] = await Promise.allSettled([
          supabase.from('brands').select('*'),
          supabase.from('models').select('*'),
          supabase.from('parts').select('*'),
          supabase.from('settings').select('*')
        ]);

        let cloudDataFound = false;

        // معالجة الشركات - دمج بدلاً من استبدال
        if (brandsRes.status === 'fulfilled' && !brandsRes.value.error && brandsRes.value.data?.length) {
          setBrands(prev => {
            const cloudIds = new Set(brandsRes.value.data!.map(b => b.id));
            const filteredLocal = prev.filter(b => !cloudIds.has(b.id));
            return [...filteredLocal, ...brandsRes.value.data!];
          });
          cloudDataFound = true;
        }

        // معالجة الموديلات
        if (modelsRes.status === 'fulfilled' && !modelsRes.value.error && modelsRes.value.data?.length) {
          const mappedModels = modelsRes.value.data.map((m: any) => ({
            ...m,
            brandId: m.brand_id,
            modelCode: m.model_code,
            commonFaults: m.common_faults || [],
            compatibleModels: m.compatible_models || []
          }));
          setModels(prev => {
            const cloudIds = new Set(mappedModels.map(m => m.id));
            const filteredLocal = prev.filter(m => !cloudIds.has(m.id));
            return [...filteredLocal, ...mappedModels];
          });
          cloudDataFound = true;
        }

        // معالجة القطع
        if (partsRes.status === 'fulfilled' && !partsRes.value.error && partsRes.value.data?.length) {
          const mappedParts = partsRes.value.data.map((p: any) => ({
            ...p,
            modelId: p.model_id,
            categoryId: p.category_id,
            modelCode: p.model_code,
            compatibleModels: p.compatible_models || [],
            imageUrl: p.image_url
          }));
          setParts(prev => {
            const cloudIds = new Set(mappedParts.map(p => p.id));
            const filteredLocal = prev.filter(p => !cloudIds.has(p.id));
            return [...filteredLocal, ...mappedParts];
          });
          cloudDataFound = true;
        }

        // معالجة الإعدادات
        if (settingsRes.status === 'fulfilled' && !settingsRes.value.error && settingsRes.value.data) {
          const settingsData = settingsRes.value.data;
          const logoSetting = settingsData.find(s => s.key === 'app_logo');
          const sizeSetting = settingsData.find(s => s.key === 'app_logo_size');
          if (logoSetting) setAppLogo(logoSetting.value);
          if (sizeSetting) setAppLogoSize(parseInt(sizeSetting.value));
        }

        setDbStatus(cloudDataFound ? 'connected' : 'offline');

      } catch (err) {
        console.warn("Supabase connection issue. Working in Local Mode.");
        setDbStatus('error');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang, isRtl]);

  const globalFilteredParts = useMemo(() => {
    if (!searchQuery || searchQuery.length < 2) return [];
    const q = searchQuery.toLowerCase();
    return parts.filter(p => {
      const partMatch = p.modelCode.toLowerCase().includes(q) || 
                       p.name.toLowerCase().includes(q) ||
                       (p.description && p.description.toLowerCase().includes(q)) ||
                       (p.compatibleModels && p.compatibleModels.some(m => m.toLowerCase().includes(q)));
      
      const model = models.find(m => m.id === p.modelId);
      const modelMatch = model ? (
        model.name.toLowerCase().includes(q) || 
        (model.modelCode && model.modelCode.toLowerCase().includes(q))
      ) : false;
      
      return partMatch || modelMatch;
    });
  }, [searchQuery, parts, models]);

  const brandModels = useMemo(() => 
    selectedBrand ? models.filter(m => m.brandId === selectedBrand.id) : [], [selectedBrand, models]);

  const modelParts = useMemo(() => 
    selectedModel ? parts.filter(p => p.modelId === selectedModel.id) : [], [selectedModel, parts]);

  const modelsWithFaults = useMemo(() => 
    models.filter(m => m.commonFaults && m.commonFaults.length > 0), [models]);

  // Fix: Added missing availableCategories memo to filter categories that have parts for the selected model
  const availableCategories = useMemo(() => {
    if (!selectedModel) return [];
    const usedCategoryIds = new Set(modelParts.map(p => p.categoryId));
    return CATEGORIES.filter(cat => usedCategoryIds.has(cat.id));
  }, [selectedModel, modelParts]);

  // Fix: Added missing categorySpecificParts memo to filter parts by the selected category
  const categorySpecificParts = useMemo(() => 
    selectedModel && selectedCategory 
      ? modelParts.filter(p => p.categoryId === selectedCategory.id) 
      : [], 
    [selectedModel, selectedCategory, modelParts]);

  const navigateBack = () => {
    if (isFaultsCategorySelected) {
      setIsFaultsCategorySelected(false);
      setExpandedFaultId(null);
    } else if (selectedCategory) {
      setSelectedCategory(null);
    } else if (selectedModel) {
      setSelectedModel(null);
      setExpandedFaultId(null);
    } else if (selectedBrand) {
      setSelectedBrand(null);
    } else if (viewMode !== 'explorer') {
      setViewMode('explorer');
    }
  };

  const handleAdminToggle = () => {
    if (isAdmin) {
      setIsAdmin(false);
      setIsMenuOpen(false);
    } else {
      setShowLoginModal(true);
      setIsMenuOpen(false);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      setIsAdmin(true);
      setShowLoginModal(false);
      setPasswordInput('');
      setLoginError(false);
    } else {
      setLoginError(true);
      setTimeout(() => setLoginError(false), 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-blue-600" size={48} />
        <p className="font-bold text-slate-400">{isRtl ? 'جاري تحضير البيانات...' : 'Preparing data...'}</p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-900 flex flex-col max-w-lg mx-auto border-x border-slate-200 shadow-2xl shadow-blue-900/10 overflow-hidden relative ${isRtl ? 'font-cairo' : ''}`}>
      
      {/* Sidebar */}
      <div className={`fixed inset-y-0 ${isRtl ? 'right-0' : 'left-0'} w-72 bg-white z-50 transform transition-transform duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${isMenuOpen ? 'translate-x-0' : (isRtl ? 'translate-x-full' : '-translate-x-full')} border-x border-slate-200 shadow-2xl`}>
        <div className="p-8 space-y-8">
          <div className="flex justify-between items-center mb-10">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-600/20 flex items-center justify-center overflow-hidden" style={{ width: appLogoSize + 16, height: appLogoSize + 16 }}>
                {appLogo ? <img src={appLogo} alt="Logo" style={{ width: appLogoSize, height: appLogoSize }} className="object-contain" /> : <Zap size={appLogoSize} className="text-white" />}
              </div>
              <h2 className="text-2xl font-bold text-slate-900 uppercase tracking-tighter">MR Pro</h2>
            </div>
            <button onClick={() => setIsMenuOpen(false)} className="text-slate-400 hover:text-slate-900 transition-colors"><CloseIcon size={24} /></button>
          </div>
          
          <nav className="space-y-3">
            <button 
              onClick={() => { setViewMode('explorer'); setIsMenuOpen(false); setSelectedBrand(null); setSelectedModel(null); setIsFaultsCategorySelected(false); }}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all ${viewMode === 'explorer' ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <Box size={22} /> <span className="font-bold text-lg">{isRtl ? 'مستكشف القطع' : 'Parts Explorer'}</span>
            </button>
            <button 
              onClick={() => { setViewMode('faults_library'); setIsMenuOpen(false); setSelectedModel(null); setIsFaultsCategorySelected(false); }}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all ${viewMode === 'faults_library' ? 'bg-amber-50 text-amber-600 border border-amber-100' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <AlertTriangle size={22} /> <span className="font-bold text-lg">{t.commonFaults}</span>
            </button>
          </nav>

          <div className="h-px bg-slate-100 my-6" />

          {/* Connection Status Indicator */}
          <div className="px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{isRtl ? 'حالة السحابة' : 'Cloud Status'}</span>
            <div className={`flex items-center gap-2 px-2 py-1 rounded-full ${dbStatus === 'connected' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
               {dbStatus === 'connected' ? <Cloud size={12} /> : <CloudOff size={12} />}
               <span className="text-[10px] font-bold">{dbStatus === 'connected' ? (isRtl ? 'متصل' : 'Connected') : (isRtl ? 'وضع محلي' : 'Local Mode')}</span>
            </div>
          </div>

          <button 
            onClick={handleAdminToggle} 
            className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all ${isAdmin ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-blue-600 text-white shadow-xl shadow-blue-600/20 active:scale-95 transition-all'}`}
          >
            <div className="flex items-center gap-4">
              {isAdmin ? <LogOut size={22} /> : <ShieldCheck size={22} />}
              <span className="font-bold">{isAdmin ? (isRtl ? 'خروج المسؤول' : 'Exit Admin') : t.adminMode}</span>
            </div>
          </button>
          
          <button onClick={() => { setLang(lang === 'ar' ? 'en' : 'ar'); setIsMenuOpen(false); }} className="w-full flex items-center gap-4 p-4 rounded-2xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all">
            <Globe size={22} /> <span className="font-bold">{lang === 'ar' ? 'English' : 'العربية'}</span>
          </button>
        </div>
      </div>
      {isMenuOpen && <div className="fixed inset-0 bg-slate-900/40 z-40 backdrop-blur-sm" onClick={() => setIsMenuOpen(false)} />}

      {/* Header */}
      <header className="p-5 flex items-center justify-between border-b border-slate-200 sticky top-0 bg-white/80 backdrop-blur-xl z-40">
        <div className="flex items-center gap-4">
          <button onClick={() => setIsMenuOpen(true)} className="text-slate-600 p-2 hover:bg-slate-100 rounded-xl transition-all"><Menu size={26} /></button>
          {(selectedBrand || selectedModel || searchQuery || viewMode !== 'explorer' || isFaultsCategorySelected || selectedCategory) && (
            <button onClick={() => { if(searchQuery) setSearchQuery(''); else navigateBack(); }} className="text-blue-600 p-2 bg-blue-50 hover:bg-blue-100 rounded-xl transition-all">
              {isRtl ? <ChevronLeft className="rotate-180" size={22} /> : <ChevronLeft size={22} />}
            </button>
          )}
        </div>
        
        <div className="flex items-center gap-3 truncate px-2 text-center flex-1">
          <h1 className="text-xl font-bold text-slate-900 truncate">
            {searchQuery ? (isRtl ? 'نتائج البحث' : 'Search Results') : 
             (isFaultsCategorySelected ? t.commonFaults : 
             (selectedCategory ? selectedCategory.label[lang] : 
             (selectedModel ? selectedModel.name : (viewMode === 'faults_library' ? t.commonFaults : t.header))))}
          </h1>
        </div>
        
        <div className="w-10 flex justify-end">
          {isAdmin && <div className="p-2 bg-blue-50 rounded-full animate-pulse"><ShieldCheck size={20} className="text-blue-600" /></div>}
        </div>
      </header>

      {/* Search Section */}
      <div className="p-5 space-y-4 shrink-0">
        <form onSubmit={(e) => { e.preventDefault(); }} className="relative group">
          <input 
            type="text" 
            placeholder={t.searchPlaceholder} 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white text-slate-900 rounded-2xl py-5 px-14 focus:ring-4 focus:ring-blue-600/10 outline-none transition-all placeholder:text-slate-400 border border-slate-200 focus:border-blue-600 shadow-sm" 
          />
          <Search className={`absolute inset-y-0 ${isRtl ? 'right-0 pr-4' : 'left-0 pl-4'} flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors`} size={22} />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} className={`absolute inset-y-0 ${isRtl ? 'left-4' : 'right-4'} flex items-center text-slate-400 hover:text-slate-600 transition-all`}><CloseIcon size={22} /></button>
          )}
        </form>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-5 pb-28 custom-scrollbar">
        {searchQuery ? (
           <div className="space-y-4">
             {globalFilteredParts.map(part => {
                const model = models.find(m => m.id === part.modelId);
                const isMatchByCompatibility = searchQuery && part.compatibleModels?.some(m => m.toLowerCase().includes(searchQuery.toLowerCase()));
                
                return (
                  <button key={part.id} onClick={() => setSelectedPart(part)} className="w-full bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between group hover:border-blue-600/30 transition-all shadow-sm glow-card overflow-hidden">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-slate-100 rounded-xl text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all"><Cpu size={22} /></div>
                      <div className={isRtl ? 'text-right' : 'text-left'}>
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter leading-none">{model?.name}</span>
                          {isMatchByCompatibility && (
                            <span className="bg-emerald-50 text-emerald-600 text-[8px] px-1.5 py-0.5 rounded-full font-bold uppercase flex items-center gap-1">
                              <Link2 size={8} /> {isRtl ? 'متوافق' : 'Match'}
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-lg text-slate-900 leading-tight">{part.name}</div>
                        <div className="text-xs text-blue-600 font-mono mt-1 font-bold uppercase tracking-widest">{part.modelCode}</div>
                      </div>
                    </div>
                    <ChevronLeft size={20} className={`${isRtl ? '' : 'rotate-180'} text-slate-400 group-hover:text-blue-600 transition-all`} />
                  </button>
                );
             })}
             {globalFilteredParts.length === 0 && (
               <div className="text-center py-10 text-slate-400">
                 <Box className="mx-auto mb-4 opacity-10" size={60} />
                 <p>{isRtl ? 'لا توجد نتائج في قاعدة البيانات' : 'No results found in database'}</p>
               </div>
             )}
           </div>
        ) : viewMode === 'faults_library' && !selectedModel ? (
          <div className="space-y-4">
            {modelsWithFaults.map(model => (
              <button key={model.id} onClick={() => { setSelectedModel(model); setIsFaultsCategorySelected(true); }} className="w-full bg-white border border-slate-200 p-6 rounded-2xl flex items-center justify-between group hover:border-amber-500/30 transition-all shadow-sm">
                <div className="flex items-center gap-5">
                  <div className="p-3.5 bg-amber-50 rounded-2xl text-amber-600"><Smartphone size={24} /></div>
                  <div className={isRtl ? 'text-right' : 'text-left'}>
                    <div className="font-bold text-xl text-slate-900">{model.name}</div>
                    <div className="text-xs text-slate-500 mt-1 uppercase font-bold">{model.commonFaults?.length} {isRtl ? 'أعطال مسجلة' : 'Recorded Faults'}</div>
                  </div>
                </div>
                <ChevronLeft size={20} className={`${isRtl ? '' : 'rotate-180'} text-slate-300`} />
              </button>
            ))}
            {modelsWithFaults.length === 0 && (
              <div className="text-center py-20 text-slate-400">
                <AlertTriangle className="mx-auto mb-4 opacity-10" size={60} />
                <p>{isRtl ? 'لا توجد أعطال مسجلة حالياً' : 'No faults recorded yet'}</p>
              </div>
            )}
          </div>
        ) : !selectedBrand && viewMode === 'explorer' ? (
          <div className="grid grid-cols-2 gap-4">
            {brands.map(brand => (
              <button key={brand.id} onClick={() => setSelectedBrand(brand)} className="bg-white border border-slate-200 p-8 rounded-[2rem] flex flex-col items-center justify-center hover:bg-blue-50 active:scale-95 transition-all group relative overflow-hidden shadow-sm">
                <div className="absolute top-0 right-0 w-16 h-16 bg-blue-600/5 rounded-full -mr-8 -mt-8 group-hover:scale-150 transition-transform duration-500" />
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-5 overflow-hidden shadow-inner border border-slate-100">
                  {brand.logoUrl ? <img src={brand.logoUrl} className="w-full h-full object-contain p-2" alt={brand.name} /> : <Box className="text-blue-600" size={32} />}
                </div>
                <span className="font-bold tracking-widest text-sm text-slate-900 uppercase">{brand.name}</span>
              </button>
            ))}
          </div>
        ) : !selectedModel ? (
          <div className="grid grid-cols-1 gap-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-3 px-2 tracking-widest">{t.models} - {selectedBrand?.name}</h3>
            {brandModels.map(model => (
              <button key={model.id} onClick={() => setSelectedModel(model)} className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between group hover:bg-blue-50 transition-all border-l-4 border-l-transparent hover:border-l-blue-600 shadow-sm">
                <div className="flex items-center gap-4">
                  <Smartphone className="text-slate-400 group-hover:text-blue-600 transition-colors" size={24} />
                  <span className="font-bold text-lg text-slate-900">{model.name}</span>
                </div>
                <ChevronLeft size={20} className={`${isRtl ? '' : 'rotate-180'} text-slate-200`} />
              </button>
            ))}
          </div>
        ) : !selectedCategory && !isFaultsCategorySelected ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <button onClick={() => setIsFaultsCategorySelected(true)} className="bg-amber-50 border border-amber-200 p-6 rounded-3xl flex flex-col items-center justify-center hover:bg-amber-100 active:scale-95 transition-all group shadow-sm">
                <div className="p-4 rounded-2xl bg-white mb-4 text-amber-600 group-hover:scale-110 transition-transform shadow-sm">
                  <AlertTriangle size={30} />
                </div>
                <span className="font-bold text-sm text-center text-amber-700">{t.commonFaults}</span>
              </button>

              {availableCategories.map(cat => (
                <button key={cat.id} onClick={() => setSelectedCategory(cat)} className="bg-white border border-slate-200 p-6 rounded-3xl flex flex-col items-center justify-center hover:bg-blue-50 active:scale-95 transition-all group shadow-sm">
                  <div className={`p-4 rounded-2xl bg-slate-50 mb-4 group-hover:scale-110 transition-transform shadow-inner ${cat.color}`}>{cat.icon}</div>
                  <span className="font-bold text-sm text-center text-slate-700">{cat.label[lang]}</span>
                </button>
              ))}
            </div>
          </div>
        ) : isFaultsCategorySelected ? (
          <div className="space-y-4">
             {selectedModel.commonFaults?.map(fault => (
                <div key={fault.id} className={`bg-white border rounded-[2rem] overflow-hidden transition-all duration-500 ${expandedFaultId === fault.id ? 'border-amber-300 ring-4 ring-amber-50 shadow-xl' : 'border-slate-200 hover:border-amber-200 shadow-sm'}`}>
                  <button onClick={() => setExpandedFaultId(expandedFaultId === fault.id ? null : fault.id)} className={`w-full flex items-center justify-between p-6 ${isRtl ? 'text-right' : 'text-left'}`}>
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${expandedFaultId === fault.id ? 'bg-amber-600 text-white' : 'bg-slate-100 text-amber-600'}`}><AlertTriangle size={20} /></div>
                      <span className={`font-bold text-lg ${expandedFaultId === fault.id ? 'text-amber-700' : 'text-slate-900'}`}>{fault.title}</span>
                    </div>
                    {expandedFaultId === fault.id ? <ChevronUp size={20} className="text-amber-600" /> : <ChevronDown size={20} className="text-slate-300" />}
                  </button>
                  {expandedFaultId === fault.id && (
                    <div className="px-6 pb-8 animate-in slide-in-from-top-4 duration-500 space-y-6 border-t border-slate-50 pt-6">
                      <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 leading-relaxed text-slate-700 font-medium text-lg">
                        {fault.description}
                      </div>
                      {fault.imageUrl && (
                        <div onClick={() => setFullscreenImage(fault.imageUrl || null)} className="relative rounded-3xl overflow-hidden border border-slate-200 group cursor-pointer shadow-lg bg-white">
                          <img src={fault.imageUrl} className="w-full h-auto object-cover max-h-[500px]" alt={fault.title} />
                          <div className="absolute inset-0 bg-blue-600/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="p-5 bg-blue-600 rounded-full text-white shadow-2xl scale-75 group-hover:scale-100 transition-transform"><Maximize2 size={30} /></div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
             ))}
             {(!selectedModel.commonFaults || selectedModel.commonFaults.length === 0) && (
               <div className="text-center py-20 text-slate-400">
                 <p>{t.noParts}</p>
               </div>
             )}
          </div>
        ) : (
          <div className="space-y-4">
             {categorySpecificParts.map(part => (
                <button key={part.id} onClick={() => setSelectedPart(part)} className="w-full bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between group hover:border-blue-600 transition-all shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl bg-slate-50 ${selectedCategory?.color}`}>{selectedCategory?.icon}</div>
                    <div className={isRtl ? 'text-right' : 'text-left'}>
                      <div className="font-bold text-lg text-slate-900">{part.name}</div>
                      <div className="text-xs text-blue-600 font-mono mt-1 font-bold tracking-widest">{t.modelCodeLabel}: {part.modelCode}</div>
                    </div>
                  </div>
                  <ChevronLeft size={20} className={`${isRtl ? '' : 'rotate-180'} text-slate-200 group-hover:text-blue-600 transition-all`} />
                </button>
             ))}
             {categorySpecificParts.length === 0 && (
               <div className="text-center py-20 text-slate-400">
                 <p>{t.noParts}</p>
               </div>
             )}
          </div>
        )}
      </main>

      {/* Admin Panel FAB */}
      {isAdmin && (
        <button onClick={() => setShowAdminPanel(true)} className={`fixed bottom-10 ${isRtl ? 'left-8' : 'right-8'} w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-blue-600/40 z-40 active:scale-90 transition-all hover:scale-105 group overflow-hidden`}>
          <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
          <Plus size={40} className="text-white relative z-10" />
        </button>
      )}

      {/* Detail Modal */}
      <DetailModal 
        part={selectedPart} 
        onClose={() => setSelectedPart(null)} 
        t={t} 
        lang={lang} 
        parentModel={selectedPart ? models.find(m => m.id === selectedPart.modelId) : null}
      />
      
      {showAdminPanel && (
        <AdminPanel 
          brands={brands} setBrands={setBrands} 
          models={models} setModels={setModels} 
          parts={parts} setParts={setParts} 
          appLogo={appLogo} setAppLogo={setAppLogo} 
          appLogoSize={appLogoSize} setAppLogoSize={setAppLogoSize} 
          onClose={() => setShowAdminPanel(false)} 
          lang={lang} t={t} 
        />
      )}

      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-6 animate-in fade-in duration-300">
          <div className="w-full max-sm bg-white rounded-[2rem] border border-slate-100 p-8 shadow-2xl animate-in zoom-in duration-300">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900">{isRtl ? 'تسجيل دخول المسؤول' : 'Admin Login'}</h3>
              <button onClick={() => setShowLoginModal(false)} className="text-slate-400 hover:text-slate-900 transition-colors"><CloseIcon size={24} /></button>
            </div>
            <form onSubmit={handleLoginSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">{isRtl ? 'كلمة المرور' : 'Password'}</label>
                <div className="relative">
                  <input 
                    autoFocus
                    type="password" 
                    value={passwordInput} 
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className={`w-full bg-slate-50 border ${loginError ? 'border-rose-500 animate-shake' : 'border-slate-200'} rounded-2xl py-4 px-5 text-slate-900 outline-none focus:border-blue-600 transition-all`}
                    placeholder="••••••••"
                  />
                  <Lock size={18} className={`absolute ${isRtl ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 text-slate-300`} />
                </div>
                {loginError && <p className="text-rose-600 text-[10px] font-bold px-1">{isRtl ? 'كلمة المرور غير صحيحة' : 'Incorrect password'}</p>}
              </div>
              <button type="submit" className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl shadow-xl shadow-blue-600/20 active:scale-95 transition-all">
                {isRtl ? 'دخول' : 'Login'}
              </button>
            </form>
          </div>
        </div>
      )}
      
      {fullscreenImage && (
        <div className="fixed inset-0 z-[110] bg-slate-950/95 flex items-center justify-center p-4" onClick={() => setFullscreenImage(null)}>
          <button className="absolute top-8 right-8 text-white/50 hover:text-white"><CloseIcon size={32} /></button>
          <img src={fullscreenImage} className="max-w-full max-h-full object-contain shadow-2xl rounded-xl" alt="Full View" />
        </div>
      )}
    </div>
  );
};

export default App;
