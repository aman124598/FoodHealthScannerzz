/**
 * FoodHealth Scanner — Type Definitions
 */

export interface GrokAnalysisResult {
  product_name: string;
  rating: number;
  rating_label: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  summary: string;
  nutri_score: 'A' | 'B' | 'C' | 'D' | 'E' | null;
  nova_level: 1 | 2 | 3 | 4 | null;
  key_positives: string[];
  key_concerns: string[];
  ingredients: IngredientAnalysis[];
  nutrition_estimate?: NutritionEstimate; // Before label transcription was introduced
  panels?: NutritionPanel[];
  label_details?: LabelEntry[];
  allergens?: string;
  traces?: string;
}

export interface IngredientAnalysis {
  name: string;
  concern: 'good' | 'moderate' | 'high';
  explanation: string;
}

export interface NutritionEstimate {
  energy_kj: number;
  protein_g: number;
  carbs_g: number;
  sugars_g: number;
  fat_g: number;
  saturated_fat_g: number;
  fiber_g: number;
  sodium_g: number;
}

export interface ScanRecord {
  id: string;
  product_name: string;
  rating: number;
  rating_label: string;
  summary: string;
  response_json: string; // Full GrokAnalysisResult as JSON string
  image_uri: string | null;
  timestamp: number; // Unix timestamp in ms
  scan_count: number;
}

export interface MostScannedProduct {
  product_name: string;
  rating: number;
  scan_count: number;
  image_uri: string | null;
  latest_scan_id: string;
  latest_timestamp: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface AppSettings {
  themeMode: ThemeMode;
  apiKey: string | null;
}

export interface LabelEntry {
  name: string;
  value: string;
}

export interface NutritionPanel {
  basis: string;
  kcal: number | null;
  kj: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  nutrients: LabelEntry[];
}
