
import React, { useState, useMemo, useRef } from 'react';
import { X, Save, PlusCircle, ArrowLeft, Smartphone, Box, Tag, Info, Trash2, Edit2, Check, Database, Hash, Plus, Image as ImageIcon, Upload, Eraser, RotateCcw, AlertTriangle, Settings, Search, SlidersHorizontal, Zap, Loader2, CheckCircle2, Link2, FileText } from 'lucide-react';
import { Category, HardwarePart, Language, Translations, Brand, PhoneModel, CommonFault } from '../types.ts';
import { CATEGORIES } from '../constants.tsx';
import { supabase } from '../services/supabase.ts';

interface AdminPanelProps {
  brands: Brand[];
  setBrands: React.Dispatch<React.SetStateAction<Brand[]>>;
  models: PhoneModel[];
  setModels: React.Dispatch<React.SetStateAction<PhoneModel[]>>;
  parts: HardwarePart[];
  setParts: React.Dispatch<React.SetStateAction<HardwarePart[]>>;
  appLogo: string | null;
  setAppLogo: (logo: string | null) => void;
  appLogoSize: number;
  setAppLogoSize: (size: number) => void;
  onClose: () => void;
  lang: Language;
  t: Translations & { logoSizeLabel: string };
}

type PanelTab = 'add_part' | 'manage_faults' | 'manage_db' | 'settings';

const AdminPanel: React.FC<AdminPanelProps> = ({ brands, setBrands, models, setModels, parts, setParts, appLogo, setAppLogo, appLogoSize, setAppLogoSize, onClose, lang, t }) => {
  const [activeTab, setActiveTab] = useState<PanelTab>('add_part');
  const [isSyncing, setIsSyncing] = useState(false);
  
  const appLogoInputRef = useRef<HTMLInputElement>(null);
  const faultFileInputRef = useRef<HTMLInputElement>(null);
  const partImageInputRef = useRef<HTMLInputElement>(null);
  
  const [selectedBrandId, setSelectedBrandId] = useState(brands[0]?.id || '');
  const [selectedModelId, setSelectedModelId] = useState('');
  const [modelSearchQuery, setModelSearchQuery] = useState('');
  const [newModelName, setNewModelName] = useState('');
  const [isAddingNewModel, setIsAddingNewModel] = useState(false);
  const [partImage, setPartImage] = useState<string | undefined>(undefined);
  const [formData, setFormData] = useState({
    name: '',
    categoryId: CATEGORIES[0].id,
    modelCode: '',
    description: '',
    compatibility: ''
  });

  const [selectedFaultModelId, setSelectedFaultModelId] = useState('');
  const [newBrandInput, setNewBrandInput] = useState('');
  const [newBrandLogo, setNewBrandLogo] = useState<string | undefined>(undefined);
  
  const [selectedManageBrandId, setSelectedManageBrandId] = useState(brands[0]?.id || '');
  const [selectedManageModelId, setSelectedManageModelId] = useState('');
  const [newModelInput, setNewModelInput] = useState('');
  
  // State for general model compatibility management
  const [newCompInput, setNewCompInput] = useState('');

  const [newFaultTitle, setNewFaultTitle] = useState('');
  const [newFaultDesc, setNewFaultDesc] = useState('');
  const [newFaultImage, setNewFaultImage] = useState<string | undefined>(undefined);

  const isRtl = lang === 'ar';

  const explorerModels = useMemo(() => {
    if (modelSearchQuery.trim()) {
      const q = modelSearchQuery.toLowerCase();
      return models.filter(m => 
        m.name.toLowerCase().includes(q) || 
        (m.modelCode && m.modelCode.toLowerCase().includes(q))
      );
    }
    return models.filter(m => m.brandId === selectedBrandId);
  }, [models, selectedBrandId, modelSearchQuery]);

  const dbModels = useMemo(() => 
    models.filter(m => m.brandId === selectedManageBrandId), 
    [models, selectedManageBrandId]
  );

  const currentManageModel = useMemo(() => 
    models.find(m => m.id === selectedManageModelId),
    [models, selectedManageModelId]
  );

  const currentFaultModel = useMemo(() => 
    models.find(m => m.id === selectedFaultModelId),
    [models, selectedFaultModelId]
  );

  const currentModelFaults = useMemo(() => 
    currentFaultModel?.commonFaults || [],
    [currentFaultModel]
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, callback: (base64: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        callback(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const updateSettingInDb = async (key: string, value: any) => {
    await supabase.from('settings').upsert({ key, value });
  };

  const handlePartSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModelId) {
      alert(isRtl ? 'يرجى اختيار الموديل أولاً' : 'Please select a model first');
      return;
    }

    setIsSyncing(true);
    const newPartId = `p-${Date.now()}`;

    const newPart = {
      id: newPartId,
      model_id: selectedModelId,
      category_id: formData.categoryId,
      name: formData.name.trim(),
      model_code: formData.modelCode.trim().toUpperCase(),
      description: formData.description.trim(),
      compatible_models: formData.compatibility.split(',').map(s => s.trim()).filter(Boolean),
      image_url: partImage
    };

    try {
      await supabase.from('parts').insert(newPart);
      setParts(prev => [...prev, {
        id: newPart.id,
        modelId: newPart.model_id,
        categoryId: newPart.category_id,
        name: newPart.name,
        modelCode: newPart.model_code,
        description: newPart.description,
        compatibleModels: newPart.compatible_models,
        imageUrl: newPart.image_url
      }]);
      
      // Reset Form
      setFormData({
        name: '',
        categoryId: CATEGORIES[0].id,
        modelCode: '',
        description: '',
        compatibility: ''
      });
      setPartImage(undefined);
      
      alert(isRtl ? 'تمت الإضافة بنجاح' : 'Part added successfully');
    } catch (error) {
      console.error("Save error:", error);
      alert(isRtl ? 'فشل في الحفظ' : 'Failed to save');
    } finally {
      setIsSyncing(false);
    }
  };

  const addBrand = async () => {
    if (!newBrandInput.trim()) return;
    setIsSyncing(true);
    const newId = newBrandInput.toLowerCase().replace(/\s+/g, '_') + '-' + Date.now();
    const newBrand = { id: newId, name: newBrandInput.trim().toUpperCase(), logoUrl: newBrandLogo };
    await supabase.from('brands').insert(newBrand);
    setBrands(prev => [...prev, newBrand]);
    setNewBrandInput('');
    setNewBrandLogo(undefined);
    setIsSyncing(false);
  };

  const deleteBrand = async (id: string) => {
    if (!confirm(isRtl ? 'حذف هذه الشركة؟' : 'Delete this brand?')) return;
    setIsSyncing(true);
    await supabase.from('brands').delete().eq('id', id);
    setBrands(prev => prev.filter(b => b.id !== id));
    setIsSyncing(false);
  };

  const deleteModel = async (id: string) => {
    if (!confirm(isRtl ? 'حذف هذا الموديل وكل بياناته؟' : 'Delete this model and all its data?')) return;
    setIsSyncing(true);
    try {
      await supabase.from('models').delete().eq('id', id);
      setModels(prev => prev.filter(m => m.id !== id));
      if (selectedManageModelId === id) setSelectedManageModelId('');
    } catch (error) {
      console.error("Failed to delete model:", error);
    } finally {
      setIsSyncing(false);
    }
  };

  const addModel = async () => {
    if (!newModelInput.trim() || !selectedManageBrandId) return;
    setIsSyncing(true);
    const newModel = { 
      id: `m-${Date.now()}`, 
      brand_id: selectedManageBrandId, 
      name: newModelInput.trim(), 
      common_faults: [],
      compatible_models: []
    };
    await supabase.from('models').insert(newModel);
    setModels(prev => [...prev, {
      id: newModel.id,
      brandId: newModel.brand_id,
      name: newModel.name,
      commonFaults: [],
      compatibleModels: []
    }]);
    setNewModelInput('');
    setIsSyncing(false);
  };

  const handleAddFault = async () => {
    const activeModelId = selectedFaultModelId;
    if (!activeModelId) return;
    setIsSyncing(true);
    
    const newFault: CommonFault = {
      id: `f-${Date.now()}`,
      title: newFaultTitle.trim(),
      description: newFaultDesc.trim(),
      imageUrl: newFaultImage
    };

    const updatedFaults = [...(currentModelFaults), newFault];
    await supabase.from('models').update({ common_faults: updatedFaults }).eq('id', activeModelId);
    
    setModels(prev => prev.map(m => m.id === activeModelId ? { ...m, commonFaults: updatedFaults } : m));
    setNewFaultTitle('');
    setNewFaultDesc('');
    setNewFaultImage(undefined);
    setIsSyncing(false);
  };

  const deleteFault = async (faultId: string) => {
    const activeModelId = selectedFaultModelId;
    if (!activeModelId || !confirm(isRtl ? 'حذف هذا العطل؟' : 'Delete this fault?')) return;
    
    setIsSyncing(true);
    const updatedFaults = currentModelFaults.filter(f => f.id !== faultId);
    await supabase.from('models').update({ common_faults: updatedFaults }).eq('id', activeModelId);
    
    setModels(prev => prev.map(m => m.id === activeModelId ? { ...m, commonFaults: updatedFaults } : m));
    setIsSyncing(false);
  };

  const addCompatibility = async () => {
    if (!newCompInput.trim() || !selectedManageModelId) return;
    setIsSyncing(true);
    
    // Split by comma, trim spaces, and filter out empty strings
    const newItems = newCompInput.split(',').map(s => s.trim()).filter(Boolean);
    const existingItems = currentManageModel?.compatibleModels || [];
    
    // Merge existing with new unique items only
    const updatedComp = Array.from(new Set([...existingItems, ...newItems]));
    
    try {
      await supabase.from('models').update({ compatible_models: updatedComp }).eq('id', selectedManageModelId);
      setModels(prev => prev.map(m => m.id === selectedManageModelId ? { ...m, compatibleModels: updatedComp } : m));
      setNewCompInput('');
    } catch (error) {
      console.error("Failed to update compatibility:", error);
    } finally {
      setIsSyncing(false);
    }
  };

  const removeCompatibility = async (compName: string) => {
    if (!selectedManageModelId) return;
    setIsSyncing(true);
    const updatedComp = (currentManageModel?.compatibleModels || []).filter(c => c !== compName);
    await supabase.from('models').update({ compatible_models: updatedComp }).eq('id', selectedManageModelId);
    setModels(prev => prev.map(m => m.id === selectedManageModelId ? { ...m, compatibleModels: updatedComp } : m));
    setIsSyncing(false);
  };

  const handleLogoChange = async (logo: string | null) => {
    setAppLogo(logo);
    await updateSettingInDb('app_logo', logo);
  };

  const handleSizeChange = async (size: number) => {
    setAppLogoSize(size);
    await updateSettingInDb('app_logo_size', size.toString());
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-300">
        
        {isSyncing && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[70] bg-blue-600 text-white px-4 py-1.5 rounded-full text-[10px] font-bold shadow-lg flex items-center gap-2 animate-bounce">
            <Loader2 size={12} className="animate-spin" />
            {isRtl ? 'جاري المزامنة...' : 'Syncing...'}
          </div>
        )}

        {/* Tab Selection */}
        <div className="bg-slate-50/80 backdrop-blur-md shrink-0">
          <div className="p-6 flex items-center justify-between border-b border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">{isRtl ? 'لوحة التحكم السحابية' : 'Cloud Control Panel'}</h2>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-900 p-2 rounded-full hover:bg-white transition-all shadow-sm border border-slate-100">
              <X size={24} />
            </button>
          </div>
          <div className="flex border-b border-slate-100 overflow-x-auto scrollbar-hide bg-white">
            <button onClick={() => setActiveTab('add_part')} className={`flex-1 min-w-[80px] py-4 text-[10px] font-bold uppercase tracking-widest flex flex-col items-center justify-center gap-1 transition-all ${activeTab === 'add_part' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-slate-400'}`}><PlusCircle size={16} /> {t.addPart}</button>
            <button onClick={() => setActiveTab('manage_faults')} className={`flex-1 min-w-[80px] py-4 text-[10px] font-bold uppercase tracking-widest flex flex-col items-center justify-center gap-1 transition-all ${activeTab === 'manage_faults' ? 'text-amber-600 border-b-2 border-amber-600 bg-amber-50/50' : 'text-slate-400'}`}><AlertTriangle size={16} /> {isRtl ? 'الأعطال' : 'Faults'}</button>
            <button onClick={() => setActiveTab('manage_db')} className={`flex-1 min-w-[80px] py-4 text-[10px] font-bold uppercase tracking-widest flex flex-col items-center justify-center gap-1 transition-all ${activeTab === 'manage_db' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50' : 'text-slate-400'}`}><Database size={16} /> {isRtl ? 'البيانات' : 'DB'}</button>
            <button onClick={() => setActiveTab('settings')} className={`flex-1 min-w-[80px] py-4 text-[10px] font-bold uppercase tracking-widest flex flex-col items-center justify-center gap-1 transition-all ${activeTab === 'settings' ? 'text-emerald-600 border-b-2 border-emerald-600 bg-emerald-50/50' : 'text-slate-400'}`}><Settings size={16} /> {isRtl ? 'الإعدادات' : 'Settings'}</button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-white">
          {activeTab === 'manage_db' ? (
            <div className="space-y-10 animate-in fade-in">
              {/* Brands Section */}
              <section className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">{t.brands}</h3>
                <div className="flex gap-2">
                  <input type="text" placeholder={isRtl ? "اسم الشركة..." : "Brand Name..."} value={newBrandInput} onChange={(e) => setNewBrandInput(e.target.value)} className="flex-1 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-sm outline-none focus:border-blue-600 transition-colors" />
                  <button onClick={addBrand} disabled={isSyncing} className="bg-blue-600 text-white px-5 rounded-2xl shadow-lg active:scale-95 transition-all disabled:opacity-50"><Plus size={20} /></button>
                </div>
                <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto custom-scrollbar p-1">
                  {brands.map(brand => (
                    <div key={brand.id} className={`w-full border p-4 rounded-2xl flex items-center justify-between group cursor-pointer transition-all shadow-sm ${selectedManageBrandId === brand.id ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-100 hover:border-blue-100'}`} onClick={() => { setSelectedManageBrandId(brand.id); setSelectedManageModelId(''); }}>
                      <div className="flex items-center gap-3">
                         <div className={`w-2 h-2 rounded-full ${selectedManageBrandId === brand.id ? 'bg-blue-600' : 'bg-slate-200'}`} />
                         <span className="font-bold text-sm text-slate-900">{brand.name}</span>
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); deleteBrand(brand.id); }} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={16} /></button>
                    </div>
                  ))}
                </div>
              </section>

              {/* Models Section */}
              {selectedManageBrandId && (
                <section className="space-y-4 pt-6 border-t border-slate-100 animate-in slide-in-from-top-2">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">{t.models}</h3>
                  <div className="flex gap-2">
                    <input type="text" placeholder={isRtl ? "موديل جديد..." : "New Model..."} value={newModelInput} onChange={(e) => setNewModelInput(e.target.value)} className="flex-1 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-sm outline-none focus:border-indigo-600 transition-colors" />
                    <button onClick={addModel} disabled={isSyncing} className="bg-indigo-600 text-white px-5 rounded-2xl shadow-lg active:scale-95 transition-all disabled:opacity-50"><Plus size={20} /></button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
                     {dbModels.map(model => (
                       <div key={model.id} className={`p-4 rounded-2xl border flex items-center justify-between group cursor-pointer transition-all shadow-sm ${selectedManageModelId === model.id ? 'bg-indigo-50 border-indigo-200' : 'bg-white border-slate-100 hover:border-indigo-100'}`} onClick={() => setSelectedManageModelId(model.id)}>
                         <span className={`text-xs font-bold truncate ${selectedManageModelId === model.id ? 'text-indigo-700' : 'text-slate-600'}`}>{model.name}</span>
                         <button onClick={(e) => { e.stopPropagation(); deleteModel(model.id); }} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={12} /></button>
                       </div>
                     ))}
                  </div>
                </section>
              )}

              {/* General Compatibility Management Section */}
              {selectedManageModelId && (
                <section className="space-y-6 pt-8 border-t border-slate-100 animate-in slide-in-from-top-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-xl shadow-sm"><Link2 size={18} /></div>
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">{isRtl ? 'إدارة التوافقات العامة (مثال: A14 يتوافق مع A10)' : 'Manage General Compatibility (e.g. A14 matches A10)'}</h3>
                  </div>
                  
                  <div className="bg-blue-50/50 p-6 rounded-[2.5rem] border border-blue-100 space-y-5 shadow-sm">
                    <div className="bg-white/80 p-4 rounded-2xl border border-blue-100/50 mb-2">
                       <p className="text-[10px] text-blue-700 font-bold leading-relaxed px-1">
                        {isRtl ? 'استخدم هذا القسم لتسجيل الهواتف التي تستخدم نفس الشاشة أو البوردة أو البطارية. سيظهر هذا التنبيه للمستخدم عند اختيار الهاتف. افصل بين الموديلات بفاصلة (,)' : 'Use this section to log phones that share hardware. This alert shows when selecting the device. Separate models with comma (,)'}
                      </p>
                    </div>
                    
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder={isRtl ? "مثلاً: A10, A20s, A03..." : "e.g. A10, A20s, A03..."} 
                        value={newCompInput} 
                        onChange={(e) => setNewCompInput(e.target.value)} 
                        className="flex-1 bg-white p-4 rounded-2xl border border-blue-200 text-sm outline-none focus:ring-4 focus:ring-blue-600/5 transition-all shadow-sm" 
                      />
                      <button 
                        onClick={addCompatibility} 
                        disabled={isSyncing || !newCompInput.trim()} 
                        className="bg-blue-600 text-white px-5 rounded-2xl shadow-lg active:scale-95 transition-all disabled:opacity-50"
                      >
                        <Plus size={20} />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                       {currentManageModel?.compatibleModels?.map((comp, idx) => (
                         <div key={idx} className="bg-white border border-blue-100 px-4 py-2 rounded-xl flex items-center gap-3 shadow-sm group hover:border-rose-200 transition-all hover:bg-rose-50/30">
                           <span className="text-xs font-bold text-blue-600">{comp}</span>
                           <button onClick={() => removeCompatibility(comp)} className="text-slate-300 hover:text-rose-600 transition-colors">
                             <Trash2 size={12} />
                           </button>
                         </div>
                       ))}
                       {(!currentManageModel?.compatibleModels || currentManageModel.compatibleModels.length === 0) && (
                         <div className="w-full text-center py-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest opacity-50 bg-white/40 rounded-2xl border border-dashed border-blue-100">
                           {isRtl ? 'لا توجد توافقات مسجلة لهذا الموديل' : 'No general compatibilities for this model'}
                         </div>
                       )}
                    </div>
                  </div>
                </section>
              )}
            </div>
          ) : activeTab === 'add_part' ? (
            <form onSubmit={handlePartSubmit} className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
               <section className="space-y-4">
                 <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-400 flex items-center gap-2 px-1 uppercase tracking-widest"><Box size={14} /> {t.brandLabel}</label>
                   <select value={selectedBrandId} onChange={(e) => { setSelectedBrandId(e.target.value); setSelectedModelId(''); }} className="w-full bg-slate-50 text-slate-900 p-4 rounded-2xl border border-slate-200 outline-none focus:border-blue-600 transition-all shadow-sm">
                     {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                   </select>
                 </div>
                 
                 <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-400 flex items-center gap-2 px-1 uppercase tracking-widest"><Smartphone size={14} /> {t.modelLabel}</label>
                   <select required value={selectedModelId} onChange={(e) => setSelectedModelId(e.target.value)} className="w-full bg-slate-50 text-slate-900 p-4 rounded-2xl border border-slate-200 outline-none text-sm shadow-sm">
                     <option value="">{isRtl ? '-- اختر الموديل --' : '-- Select Model --'}</option>
                     {explorerModels.map(m => (
                       <option key={m.id} value={m.id}>{m.name}</option>
                     ))}
                   </select>
                 </div>

                 <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-400 flex items-center gap-2 px-1 uppercase tracking-widest"><Tag size={14} /> {t.categoryLabel}</label>
                   <select value={formData.categoryId} onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })} className="w-full bg-slate-50 text-slate-900 p-4 rounded-2xl border border-slate-200 outline-none text-sm shadow-sm">
                     {CATEGORIES.map(cat => (
                       <option key={cat.id} value={cat.id}>{cat.label[lang]}</option>
                     ))}
                   </select>
                 </div>

                 <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-500 px-1 uppercase tracking-widest">{t.nameLabel}</label>
                   <input required type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full bg-slate-50 p-4 rounded-2xl border border-slate-200 outline-none focus:border-blue-600 shadow-sm" placeholder="مثال: سوكت شحن" />
                 </div>

                 <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-500 px-1 uppercase tracking-widest">{t.modelCodeLabel}</label>
                   <input required type="text" value={formData.modelCode} onChange={(e) => setFormData({ ...formData, modelCode: e.target.value })} className="w-full bg-slate-50 p-4 rounded-2xl border border-slate-200 font-mono outline-none shadow-sm" placeholder="BLP805" />
                 </div>

                 {/* New Field: Description */}
                 <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-500 px-1 flex items-center gap-2 uppercase tracking-widest"><FileText size={14} /> {t.descriptionLabel}</label>
                   <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full bg-slate-50 p-4 rounded-2xl border border-slate-200 outline-none focus:border-blue-600 shadow-sm min-h-[80px]" placeholder={isRtl ? "وصف القطعة (مثال: شاشة أصلية تدعم البصمة)..." : "Part description (e.g. Original screen with fingerprint support)..."} />
                 </div>

                 {/* New Field: Compatible Models (List) */}
                 <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 px-1 flex items-center gap-2 uppercase tracking-widest"><Link2 size={14} /> {t.compatibilityLabel}</label>
                    <input type="text" value={formData.compatibility} onChange={(e) => setFormData({ ...formData, compatibility: e.target.value })} className="w-full bg-slate-50 p-4 rounded-2xl border border-slate-200 outline-none focus:border-blue-600 shadow-sm" placeholder={isRtl ? "مثلاً: A14, A10, A20s" : "e.g. A14, A10, A20s"} />
                    <p className="text-[9px] font-bold text-slate-400 mt-1 px-1 uppercase">{t.compatibilityHint}</p>
                 </div>
                 
                 <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-400 px-1 flex items-center gap-2 uppercase tracking-widest"><ImageIcon size={14} /> {isRtl ? 'صورة القطعة' : 'Part Image'}</label>
                   <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                     <button type="button" onClick={() => partImageInputRef.current?.click()} className="w-20 h-20 rounded-2xl bg-white flex items-center justify-center text-slate-300 hover:text-blue-600 border border-slate-200 transition-all overflow-hidden shrink-0 group shadow-sm">
                       {partImage ? <img src={partImage} className="w-full h-full object-cover" /> : <ImageIcon size={28} className="group-hover:scale-110 transition-transform" />}
                     </button>
                     <div className="flex-1"><p className="text-[11px] font-bold text-slate-900 uppercase tracking-tight">{isRtl ? 'رفع صورة للقطعة' : 'Upload part image'}</p></div>
                     {partImage && <button type="button" onClick={() => setPartImage(undefined)} className="bg-rose-50 text-rose-600 p-2 rounded-xl border border-rose-100 shadow-sm"><Eraser size={18} /></button>}
                     <input type="file" ref={partImageInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, setPartImage)} />
                   </div>
                 </div>

                 <button type="submit" disabled={isSyncing} className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 active:scale-95 transition-all disabled:opacity-50 mt-4">
                   <Save size={20} /> {t.save}
                 </button>
               </section>
            </form>
          ) : activeTab === 'manage_faults' ? (
            <div className="space-y-6 animate-in slide-in-from-bottom-2">
               <div className="space-y-2"><label className="text-xs font-bold text-slate-400 uppercase px-1 tracking-widest">{isRtl ? 'اختر الجهاز لإضافة عطل' : 'Select Device'}</label><select value={selectedFaultModelId} onChange={(e) => setSelectedFaultModelId(e.target.value)} className="w-full bg-slate-50 text-slate-900 p-4 rounded-2xl border border-slate-200 outline-none focus:border-amber-600 shadow-sm"><option value="">{isRtl ? '-- اختر الجهاز --' : '-- Select Device --'}</option>{models.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
               
               {selectedFaultModelId && (
                 <div className="space-y-6">
                    <div className="bg-amber-50 border border-amber-200 p-5 rounded-[2rem] space-y-4 shadow-sm">
                        <div className="flex items-center gap-2 mb-2"><PlusCircle size={16} className="text-amber-600" /><h3 className="text-sm font-bold text-amber-700">{t.addFault}</h3></div>
                        <input type="text" placeholder={t.faultTitle} value={newFaultTitle} onChange={(e) => setNewFaultTitle(e.target.value)} className="w-full bg-white text-slate-900 p-4 rounded-xl border border-amber-100 outline-none text-sm placeholder:text-slate-300 shadow-sm" />
                        <textarea placeholder={t.faultDesc} value={newFaultDesc} onChange={(e) => setNewFaultDesc(e.target.value)} className="w-full bg-white text-slate-900 p-4 rounded-xl border border-amber-100 outline-none text-sm h-24 placeholder:text-slate-300 shadow-sm" />
                        
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-amber-700 uppercase px-1 flex items-center gap-2 tracking-widest"><ImageIcon size={14} /> {isRtl ? 'صورة توضيحية للعطل' : 'Fault Image'}</label>
                          <div className="flex items-center gap-4 bg-white/70 p-4 rounded-2xl border border-amber-100 shadow-inner">
                            <button type="button" onClick={() => faultFileInputRef.current?.click()} className="w-24 h-24 rounded-2xl bg-white flex items-center justify-center text-slate-300 hover:text-amber-600 border border-slate-200 transition-all overflow-hidden shrink-0 group shadow-sm">
                              {newFaultImage ? <img src={newFaultImage} className="w-full h-full object-cover" /> : <Upload size={30} className="group-hover:scale-110 transition-transform" />}
                            </button>
                            <div className="flex-1"><p className="text-[11px] font-bold text-slate-900 uppercase tracking-tight">{isRtl ? 'رفع صورة المسارات' : 'Upload schematic'}</p></div>
                            {newFaultImage && <button onClick={() => setNewFaultImage(undefined)} className="bg-rose-50 text-rose-600 p-2 rounded-xl border border-rose-100 shadow-sm"><Trash2 size={18} /></button>}
                            <input type="file" ref={faultFileInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, setNewFaultImage)} />
                          </div>
                        </div>

                        <button onClick={handleAddFault} disabled={isSyncing || !newFaultTitle.trim()} className="w-full bg-amber-600 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-amber-600/20 active:scale-95 transition-all disabled:opacity-50">
                          <Save size={20} /> {isRtl ? 'حفظ العطل' : 'Save Fault'}
                        </button>
                    </div>

                    <div className="space-y-3 pt-4">
                      <h3 className="text-xs font-bold text-slate-400 uppercase px-1 tracking-widest">{isRtl ? 'الأعطال المسجلة حالياً' : 'Current Faults'}</h3>
                      {currentModelFaults.map(fault => (
                         <div key={fault.id} className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center justify-between group animate-in fade-in shadow-sm">
                           <div className="flex items-center gap-4 overflow-hidden">
                             <div className="w-14 h-14 bg-slate-50 rounded-xl overflow-hidden border border-slate-100 flex items-center justify-center shrink-0">
                               {fault.imageUrl ? <img src={fault.imageUrl} className="w-full h-full object-cover" /> : <AlertTriangle className="text-slate-300" size={20} />}
                             </div>
                             <div className="overflow-hidden">
                               <p className="font-bold text-sm text-slate-900 truncate">{fault.title}</p>
                             </div>
                           </div>
                           <button onClick={() => deleteFault(fault.id)} className="p-2.5 text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100 border border-slate-50">
                             <Trash2 size={18} />
                           </button>
                         </div>
                      ))}
                    </div>
                 </div>
               )}
            </div>
          ) : activeTab === 'settings' ? (
            <div className="space-y-8 animate-in slide-in-from-bottom-2">
               <section className="bg-slate-50 p-6 rounded-[2.5rem] border border-slate-100 space-y-6">
                 <div className="flex items-center gap-3"><div className="p-2 bg-emerald-100 rounded-xl text-emerald-600"><Settings size={20} /></div><h3 className="font-bold text-slate-900">{isRtl ? 'إعدادات المتجر السحابية' : 'Cloud Shop Settings'}</h3></div>
                 <div className="space-y-6">
                   <div className="flex items-center gap-4 bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                      <button onClick={() => appLogoInputRef.current?.click()} className="w-24 h-24 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 border border-slate-100 overflow-hidden shrink-0 shadow-inner">
                        {appLogo ? <img src={appLogo} className="w-full h-full object-contain p-2" /> : <ImageIcon size={32} />}
                      </button>
                      <div className="flex-1"><p className="text-[11px] font-bold text-slate-900 uppercase tracking-tight">{isRtl ? 'لوجو المتجر' : 'Shop Logo'}</p><div className="flex gap-2 mt-3"><button onClick={() => appLogoInputRef.current?.click()} className="text-[10px] font-bold bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-lg border border-emerald-100">{isRtl ? 'تغيير' : 'Change'}</button></div></div>
                      <input type="file" ref={appLogoInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, handleLogoChange)} />
                   </div>
                   <div className="bg-white p-6 rounded-3xl border border-slate-100 space-y-4 shadow-sm">
                     <div className="flex items-center justify-between"><div className="flex items-center gap-2"><SlidersHorizontal size={14} className="text-emerald-600" /><span className="text-xs font-bold text-slate-900 uppercase tracking-widest">{t.logoSizeLabel}</span></div><span className="text-[10px] font-mono text-emerald-600 font-bold">{appLogoSize}px</span></div>
                     <input type="range" min="20" max="80" step="2" value={appLogoSize} onChange={(e) => handleSizeChange(parseInt(e.target.value))} className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-600" />
                   </div>
                 </div>
               </section>
            </div>
          ) : (
            <div className="text-center py-20 text-slate-300">
              <Loader2 className="animate-spin mx-auto mb-4" />
              <p>{isRtl ? 'جاري التحميل...' : 'Loading...'}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
