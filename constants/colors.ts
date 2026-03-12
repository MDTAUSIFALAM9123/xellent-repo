const primary = "#4F46E5";
const primaryDark = "#3730A3";
const primaryLight = "#6366F1";
const accent = "#06B6D4";

export const Colors = {
  primary,
  primaryDark,
  primaryLight,
  accent,
  success: "#10B981",
  warning: "#F59E0B",
  danger: "#EF4444",
  info: "#3B82F6",

  background: "#F5F7FA",
  surface: "#FFFFFF",
  surfaceAlt: "#F0F1FF",
  border: "#E5E7EB",
  borderLight: "#F3F4F6",

  text: "#111827",
  textSecondary: "#6B7280",
  textMuted: "#9CA3AF",
  textInverse: "#FFFFFF",

  tabBar: "#FFFFFF",
  tabBarBorder: "#E5E7EB",

  card: "#FFFFFF",
  cardShadow: "rgba(0,0,0,0.06)",

  gradientStart: "#4F46E5",
  gradientEnd: "#6366F1",
};

export default {
  light: {
    text: Colors.text,
    background: Colors.background,
    tint: Colors.primary,
    tabIconDefault: Colors.textMuted,
    tabIconSelected: Colors.primary,
  },
};
