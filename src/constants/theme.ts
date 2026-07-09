/**
 * ConversaAI Mobile Design System
 * 
 * Derived directly from the existing Web Frontend CSS variables,
 * optimized for React Native UI constants.
 */

export const SPACING = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
  xxl: 40,
};

export const BORDER_RADIUS = {
  s: 4,
  m: 8,
  l: 12, // Web frontend primary border-radius
  xl: 16,
  round: 9999,
};

export const TYPOGRAPHY = {
  sizes: {
    xs: 12,
    s: 14,
    m: 16, // Body default
    l: 18,
    xl: 24,
    xxl: 32,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};

export const ICON_SIZES = {
  s: 16,
  m: 24, // Standard touch target
  l: 32,
  xl: 48,
};

export const ANIMATION = {
  duration: {
    fast: 150,
    normal: 300, // Web uses 0.3s cubic-bezier
    slow: 500,
  },
};

export const SHADOWS = {
  light: {
    shadowColor: 'rgba(15, 23, 42, 0.08)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2, // Android parity
  },
  medium: {
    shadowColor: 'rgba(15, 23, 42, 0.12)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 4,
  },
  dark: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 2,
  }
};

export const COLORS = {
  light: {
    background: '#f6f9fe',
    card: '#ffffff',
    cardHover: '#f1f5f9',
    
    primary: '#2563eb',
    primaryHover: '#1d4ed8',
    secondary: '#0ea5e9',
    
    textPrimary: '#0f172a',
    textSecondary: '#475569',
    textMuted: '#64748b',
    
    border: 'rgba(15, 23, 42, 0.08)',
    borderSubtle: 'rgba(15, 23, 42, 0.04)',
    
    // Semantics
    success: '#059669',
    warning: '#d97706',
    error: '#dc2626',
    info: '#2563eb',
    
    overlay: 'rgba(255, 255, 255, 0.85)',
  },
  dark: {
    background: '#0f172a',
    card: '#1e293b',
    cardHover: '#24354a',
    
    primary: '#3b82f6',
    primaryHover: '#2563eb',
    secondary: '#38bdf8',
    
    textPrimary: '#f8fafc',
    textSecondary: '#94a3b8',
    textMuted: '#64748b',
    
    border: 'rgba(255, 255, 255, 0.1)',
    borderSubtle: 'rgba(255, 255, 255, 0.06)',
    
    // Semantics
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
    info: '#3b82f6',
    
    overlay: 'rgba(15, 23, 42, 0.85)',
  }
};
