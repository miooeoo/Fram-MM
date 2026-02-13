// Theme colors - 야외 가시성 및 접근성 최적화
// 참고: WCAG 2.1 AA 기준 (4.5:1 대비율)
export const colors = {
    primary: "#3B82F6",      // Bright Blue - 야외 가시성 향상
    accent: "#22C55E",       // Green - 색맹 친화적
    warning: "#FBBF24",      // Amber - 높은 대비
    danger: "#EF4444",       // Red - 유지
    background: "#0F172A",   // Main Background
    surface: {
        dark: "#0F172A",     // Slate 900 - 더 깊은 다크
        card: "#1E293B",     // Slate 800
        lighter: "#334155"   // Slate 700
    },
    text: {
        main: "#F8FAFC",     // Slate 50 - 더 밝은 흰색
        muted: "#CBD5E1",    // Slate 300 - 가독성 향상
    },
    gray: {
        400: "#9ca3af",
        500: "#6b7280",
        600: "#4b5563",
        700: "#374151",
        800: "#1f2937"
    },
    status: {
        normal: "#22C55E",   // Green - 색맹 친화적
        warning: "#FBBF24",  // Amber
        critical: "#EF4444"  // Red
    }
};

export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
};

export const borderRadius = {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    full: 9999,
};

export const fontSize = {
    xs: 10,
    sm: 12,
    base: 14,
    md: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
};
