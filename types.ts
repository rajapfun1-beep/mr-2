
import React from 'react';

export type Language = 'ar' | 'en';

export interface CommonFault {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
}

export interface Brand {
  id: string;
  name: string;
  logoUrl?: string;
}

export interface PhoneModel {
  id: string;
  brandId: string;
  name: string;
  modelCode?: string; // Technical identifier like SM-A125F
  commonFaults?: CommonFault[];
  compatibleModels?: string[]; // Added: General hardware compatibility for the model
}

export interface HardwarePart {
  id: string;
  modelId: string; // Linked to PhoneModel
  categoryId: string; // Linked to CATEGORIES (icons)
  name: string;
  modelCode: string;
  description: string;
  compatibleModels: string[];
  imageUrl?: string; // Added image for the hardware part
}

export interface Category {
  id: string;
  label: { ar: string; en: string };
  icon: React.ReactNode;
  color: string;
}

// Added SearchResult interface to handle Gemini AI response structure
export interface SearchResult {
  partName: string;
  modelCode: string;
  description: string;
  compatibility: string[];
  advice?: string; // Added field for AI-driven suggestions/alternative solutions
}

export interface Translations {
  header: string;
  searchPlaceholder: string;
  adminMode: string;
  addPart: string;
  save: string;
  cancel: string;
  brandLabel: string;
  modelLabel: string;
  categoryLabel: string;
  nameLabel: string;
  modelCodeLabel: string;
  descriptionLabel: string;
  compatibilityLabel: string;
  compatibilityHint: string;
  noParts: string;
  noModels: string;
  aiHint: string;
  deviceInfo: string;
  compatibleDevices: string;
  searching: string;
  recentSearches: string;
  clear: string;
  brands: string;
  models: string;
  parts: string;
  aiAssistant: string;
  deepScan: string;
  checkCompatibility: string;
  foundExtra: string;
  commonFaults: string;
  addFault: string;
  faultTitle: string;
  faultDesc: string;
}
