
import React from 'react';
import { 
  Cpu, Battery, Smartphone, Wifi, Zap, Volume2, Monitor, Power, Usb, Camera, 
  Speaker, Phone
} from 'lucide-react';
// إضافة امتداد .ts لضمان تعرف المتصفح على الملف في بيئة ESM
import { Category, Translations, Language, Brand, PhoneModel, HardwarePart } from './types.ts';

export const BRANDS: Brand[] = [
  { id: 'samsung', name: 'SAMSUNG' },
  { id: 'apple', name: 'APPLE' },
  { id: 'oppo', name: 'OPPO' },
  { id: 'xiaomi', name: 'XIAOMI' },
  { id: 'huawei', name: 'HUAWEI' },
  { id: 'realme', name: 'REALME' },
  { id: 'infinix', name: 'INFINIX' },
  { id: 'vivo', name: 'VIVO' },
];

export const CATEGORIES: Category[] = [
  { id: 'ic_power', label: { ar: 'آي سي باور', en: 'IC POWER' }, icon: <Cpu />, color: 'text-cyan-400' },
  { id: 'battery', label: { ar: 'بطاريات', en: 'BATTERY' }, icon: <Battery />, color: 'text-emerald-400' },
  { id: 'screen', label: { ar: 'شاشات', en: 'SCREEN' }, icon: <Smartphone />, color: 'text-sky-400' },
  { id: 'ic_wifi', label: { ar: 'آي سي واي فاي', en: 'IC WIFI' }, icon: <Wifi />, color: 'text-indigo-400' },
  { id: 'ic_charging', label: { ar: 'آي سي شحن', en: 'IC CHARGING' }, icon: <Zap />, color: 'text-amber-400' },
  { id: 'ic_audio', label: { ar: 'آي سي صوت', en: 'IC AUDIO' }, icon: <Volume2 />, color: 'text-rose-400' },
  { id: 'flat_screen', label: { ar: 'فلاتة شاشة', en: 'FLAT SCREEN' }, icon: <Monitor />, color: 'text-cyan-500' },
  { id: 'flat_power', label: { ar: 'فلاتة باور', en: 'FLAT POWER' }, icon: <Power />, color: 'text-slate-300' },
  { id: 'charge_port', label: { ar: 'سوكت شحن', en: 'CHARGE PORT' }, icon: <Usb />, color: 'text-blue-400' },
  { id: 'camera', label: { ar: 'كاميرا', en: 'CAMERA' }, icon: <Camera />, color: 'text-purple-400' },
  { id: 'buzzer', label: { ar: 'جرس', en: 'BUZZER' }, icon: <Speaker />, color: 'text-violet-400' },
  { id: 'chassis', label: { ar: 'شاسيه', en: 'CHASSIS' }, icon: <Phone />, color: 'text-slate-400' },
];

export const TRANSLATIONS: Record<Language, Translations & { logoSizeLabel: string }> = {
  ar: {
    header: 'رجوبي للصيانة',
    searchPlaceholder: 'ابحث عن هاتف أو قطعة...',
    adminMode: 'وضع المسؤول',
    addPart: 'إضافة قطعة',
    save: 'حفظ',
    cancel: 'إلغاء',
    brandLabel: 'الشركة',
    modelLabel: 'الموديل',
    categoryLabel: 'القسم',
    nameLabel: 'اسم القطعة',
    modelCodeLabel: 'كود الموديل',
    descriptionLabel: 'الوصف',
    compatibilityLabel: 'الموديلات المتوافقة',
    compatibilityHint: 'افصل بفاصلة (,)',
    noParts: 'لا يوجد قطع لهذا الهاتف حالياً',
    noModels: 'لا يوجد موديلات مضافة لهذه الشركة',
    aiHint: 'ابحث في قاعدة البيانات',
    deviceInfo: 'معلومات الجهاز',
    compatibleDevices: 'الموديلات المتوافقة',
    searching: 'جاري البحث...',
    recentSearches: 'عمليات البحث الأخيرة',
    clear: 'مسح',
    brands: 'الشركات',
    models: 'الهواتف',
    parts: 'القطع',
    aiAssistant: 'مستكشف التوافق',
    deepScan: 'فحص الموديلات',
    checkCompatibility: 'تحقق من موديل معين...',
    foundExtra: 'موديلات إضافية تم العثور عليها',
    commonFaults: 'الأعطال الشائعة',
    addFault: 'إضافة عطل جديد',
    faultTitle: 'عنوان العطل',
    faultDesc: 'وصف العطل وطريقة الإصلاح',
    logoSizeLabel: 'حجم اللوجو',
  },
  en: {
    header: 'Rajoubi Maintenance',
    searchPlaceholder: 'Search phone or part...',
    adminMode: 'Admin Mode',
    addPart: 'Add Part',
    save: 'Save',
    cancel: 'Cancel',
    brandLabel: 'Brand',
    modelLabel: 'Model',
    categoryLabel: 'Category',
    nameLabel: 'Part Name',
    modelCodeLabel: 'Model Code',
    descriptionLabel: 'Description',
    compatibilityLabel: 'Compatible Models',
    compatibilityHint: 'Separate with comma (,)',
    noParts: 'No parts for this phone yet',
    noModels: 'No models for this brand yet',
    aiHint: 'Search database',
    deviceInfo: 'Device Info',
    compatibleDevices: 'Compatible Models',
    searching: 'Searching...',
    recentSearches: 'Recent Searches',
    clear: 'Clear',
    brands: 'Brands',
    models: 'Models',
    parts: 'Parts',
    aiAssistant: 'Compatibility Explorer',
    deepScan: 'Model Scan',
    checkCompatibility: 'Check specific model...',
    foundExtra: 'Extra Models Found',
    commonFaults: 'Common Faults',
    addFault: 'Add New Fault',
    faultTitle: 'Fault Title',
    faultDesc: 'Fault Description & Repair',
    logoSizeLabel: 'Logo Size',
  }
};

export const INITIAL_MODELS: PhoneModel[] = [
  { 
    id: 'samsung-a12', 
    brandId: 'samsung', 
    name: 'Samsung Galaxy A12', 
    modelCode: 'SM-A125F', 
    commonFaults: [
      { id: 'f1', title: 'No Charging', description: 'Check charging port and S2MU005X03 IC.' }
    ],
    compatibleModels: ['Samsung A02s', 'Samsung M12']
  },
  { 
    id: 'iphone-13', 
    brandId: 'apple', 
    name: 'iPhone 13', 
    modelCode: 'A2633', 
    commonFaults: [],
    compatibleModels: ['iPhone 13 Pro', 'iPhone 13 Pro Max']
  },
  { id: 'oppo-reno-6', brandId: 'oppo', name: 'Oppo Reno 6', modelCode: 'CPH2235', commonFaults: [] },
];

export const INITIAL_PARTS: HardwarePart[] = [
  {
    id: 'p1',
    modelId: 'samsung-a12',
    categoryId: 'ic_charging',
    name: 'Charging IC',
    modelCode: 'S2MU005X03',
    description: 'Main charging controller for Galaxy A12 series.',
    compatibleModels: ['Samsung A02s', 'Samsung M12']
  }
];
