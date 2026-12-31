/**
 * FoodHealth Scanner — Color Design Tokens
 * Premium, high-fidelity color palette for light and dark themes
 */

export const Colors = {
  // Rating colors (Vibrant, accessible HSL-tailored tones)
  green: '#10B981',       // Emerald
  lightGreen: '#34D399',  // Mint/Light Emerald
  yellow: '#F59E0B',      // Amber
  orange: '#F97316',      // Alert Orange
  red: '#F43F5E',         // Rose/Coral Red

  // Brand Accents
  accent: '#147661',      // Pine
  accentDark: '#0B5246',  // Indigo Dark
  grokAccent: '#147661',  // AI Violet
  grokAccentLight: '#76D7AC',

  // Light Mode (Slate/Zinc modern colors)
  light: {
    background: '#F6FAF7',
    surface: '#FFFFFF',
    surfaceSecondary: '#E7F1EB',
    textPrimary: '#132E27',
    textSecondary: '#476058',
    textTertiary: '#597169',
    border: '#D8E6DE',
    borderLight: '#E7F1EB',
    divider: '#D8E6DE',
    shadowColor: '#000000',
    overlay: 'rgba(0, 0, 0, 0.4)',
    cardShadow: {
      shadowColor: '#132E27',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 16,
      elevation: 2,
    } as any,
  },

  // Dark Mode (Premium pure Zinc interface)
  dark: {
    background: '#091C18',
    surface: '#122C25',
    surfaceSecondary: '#213E34',
    textPrimary: '#F4F4F5',
    textSecondary: '#BCD2C8',
    textTertiary: '#98B8AB',
    border: '#213E34',
    borderLight: '#333333',
    divider: '#213E34',
    shadowColor: '#000000',
    overlay: 'rgba(0, 0, 0, 0.7)',
    cardShadow: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 16,
      elevation: 4,
    } as any,
  },
} as const;

/**
 * Get the color for a rating value
 */
export function getRatingColor(rating: number): string {
  if (rating >= 3.5) return Colors.green;
  if (rating >= 2) return Colors.yellow;
  return Colors.red;
}

/**
 * Get the color for a concern level
 */
export function getConcernColor(concern: 'good' | 'moderate' | 'high'): string {
  switch (concern) {
    case 'good': return Colors.green;
    case 'moderate': return Colors.yellow;
    case 'high': return Colors.red;
    default: return Colors.yellow;
  }
}

/**
 * Get the rating label for a rating value
 */
export function getRatingLabel(rating: number): { label: string; color: string } {
  if (rating >= 4.5) return { label: 'Excellent', color: Colors.green };
  if (rating >= 3.5) return { label: 'Good', color: Colors.green };
  if (rating >= 2) return { label: 'Fair', color: Colors.yellow };
  return { label: 'Poor', color: Colors.red };
}

/**
 * Get NutriScore badge color
 */
export function getNutriScoreColor(score: string): string {
  switch (score) {
    case 'A': return Colors.green;
    case 'B': return Colors.lightGreen;
    case 'C': return Colors.yellow;
    case 'D': return Colors.orange;
    case 'E': return Colors.red;
    default: return Colors.yellow;
  }
}

/**
 * Get NOVA level color
 */
export function getNovaColor(level: number): string {
  switch (level) {
    case 1: return Colors.green;
    case 2: return Colors.lightGreen;
    case 3: return Colors.yellow;
    case 4: return Colors.red;
    default: return Colors.yellow;
  }
}

/**
 * Get NOVA level label
 */
export function getNovaLabel(level: number): string {
  switch (level) {
    case 1: return 'Unprocessed';
    case 2: return 'Processed ingredients';
    case 3: return 'Processed';
    case 4: return 'Ultra-processed';
    default: return 'Unknown';
  }
}
