import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G, Rect } from 'react-native-svg';
import { CHALK_THEME } from '../theme/botanicalChalkboard';

export const BotanicalCornerOrnament: React.FC<{
  isRTL: boolean;
  size?: number;
  opacity?: number;
}> = ({ isRTL, size = 84, opacity = 0.35 }) => {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.cornerContainer,
        isRTL ? { left: 0, transform: [{ scaleX: -1 }] } : { right: 0 },
        { width: size, height: size, opacity },
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 90 90">
        <G>
          <Path d="M90 0 C90 49.7 49.7 90 0 90" fill="none" stroke={CHALK_THEME.colors.border} strokeWidth={0.9} strokeDasharray="3, 3" opacity={0.5} />
          <Path d="M74 0 C74 40.8 40.8 74 0 74" fill="none" stroke={CHALK_THEME.colors.border} strokeWidth={0.75} opacity={0.35} />
          <Circle cx="68" cy="18" r="4" fill="none" stroke={CHALK_THEME.colors.border} strokeWidth={0.8} opacity={0.4} />
          <Circle cx="58" cy="36" r="4" fill="none" stroke={CHALK_THEME.colors.border} strokeWidth={0.8} opacity={0.4} />
          <Circle cx="42" cy="52" r="4" fill="none" stroke={CHALK_THEME.colors.border} strokeWidth={0.8} opacity={0.4} />
          <Circle cx="22" cy="64" r="4" fill="none" stroke={CHALK_THEME.colors.border} strokeWidth={0.8} opacity={0.4} />
          <Path d="M78 8 Q48 28 24 62" fill="none" stroke={CHALK_THEME.colors.sage} strokeWidth={1.3} strokeLinecap="round" />
          <Path d="M56 24 C46 18 42 26 50 31" fill="none" stroke={CHALK_THEME.colors.sage} strokeWidth={1.1} strokeLinecap="round" />
          <Path d="M40 40 C30 35 27 43 35 48" fill="none" stroke={CHALK_THEME.colors.sage} strokeWidth={1.1} strokeLinecap="round" />
          <Path d="M62 32 C68 40 60 45 53 37" fill="none" stroke={CHALK_THEME.colors.sage} strokeWidth={1.1} strokeLinecap="round" />
          <Circle cx="48" cy="22" r="3.2" fill="none" stroke={CHALK_THEME.colors.coral} strokeWidth={1.2} />
          <Path d="M48 15 C51 15 51 19 48 19 C45 19 45 15 48 15 Z" fill="none" stroke={CHALK_THEME.colors.coral} strokeWidth={1} />
          <Path d="M55 22 C55 25 51 25 51 22 C51 19 55 19 55 22 Z" fill="none" stroke={CHALK_THEME.colors.coral} strokeWidth={1} />
          <Path d="M48 29 C45 29 45 25 48 25 C51 25 51 29 48 29 Z" fill="none" stroke={CHALK_THEME.colors.coral} strokeWidth={1} />
          <Path d="M41 22 C41 19 45 19 45 22 C45 25 41 25 41 22 Z" fill="none" stroke={CHALK_THEME.colors.coral} strokeWidth={1} />
          <Circle cx="28" cy="54" r="2.8" fill="none" stroke={CHALK_THEME.colors.rose} strokeWidth={1.2} />
          <Path d="M24 50 Q28 45 32 50" fill="none" stroke={CHALK_THEME.colors.rose} strokeWidth={1.1} />
        </G>
      </Svg>
    </View>
  );
};

export const BotanicalEmblemSvg: React.FC<{ size?: number }> = ({ size = 72 }) => (
  <Svg width={size} height={size} viewBox="0 0 96 96">
    <G>
      <Circle cx="48" cy="48" r="40" fill="none" stroke={CHALK_THEME.colors.border} strokeWidth={0.9} strokeDasharray="2.5, 2.5" opacity={0.45} />
      <Circle cx="48" cy="48" r="34" fill="none" stroke={CHALK_THEME.colors.border} strokeWidth={0.7} opacity={0.3} />
      <Path d="M48 76 C48 56 48 38 48 22" fill="none" stroke={CHALK_THEME.colors.sage} strokeWidth={1.4} strokeLinecap="round" />
      <Path d="M48 60 C36 54 32 44 38 38" fill="none" stroke={CHALK_THEME.colors.sage} strokeWidth={1.2} strokeLinecap="round" />
      <Path d="M48 54 C60 48 64 38 58 32" fill="none" stroke={CHALK_THEME.colors.sage} strokeWidth={1.2} strokeLinecap="round" />
      <Circle cx="48" cy="22" r="4" fill="none" stroke={CHALK_THEME.colors.coral} strokeWidth={1.3} />
      <Circle cx="48" cy="14" r="3.2" fill="none" stroke={CHALK_THEME.colors.coral} strokeWidth={1.1} />
      <Circle cx="56" cy="22" r="3.2" fill="none" stroke={CHALK_THEME.colors.coral} strokeWidth={1.1} />
      <Circle cx="40" cy="22" r="3.2" fill="none" stroke={CHALK_THEME.colors.coral} strokeWidth={1.1} />
      <Circle cx="37" cy="36" r="3" fill="none" stroke={CHALK_THEME.colors.rose} strokeWidth={1.2} />
      <Circle cx="59" cy="30" r="3" fill="none" stroke={CHALK_THEME.colors.coral} strokeWidth={1.2} />
    </G>
  </Svg>
);

export const CategoryLineIcon: React.FC<{
  category: 'eye_drops' | 'oral_pill' | 'topical_ointment';
  size?: number;
}> = ({ category, size = 20 }) => {
  if (category === 'eye_drops') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z" fill="none" stroke={CHALK_THEME.colors.coral} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx="12" cy="14" r="2" fill="none" stroke={CHALK_THEME.colors.coral} strokeWidth={1.6} />
      </Svg>
    );
  }
  if (category === 'oral_pill') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Rect x="4" y="8" width="16" height="8" rx="4" fill="none" stroke={CHALK_THEME.colors.sage} strokeWidth={1.6} />
        <Path d="M12 8v8" fill="none" stroke={CHALK_THEME.colors.sage} strokeWidth={1.6} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 7h10v12a2 2 0 01-2 2H9a2 2 0 01-2-2V7zM9 3h6v4H9V3z" fill="none" stroke={CHALK_THEME.colors.sand} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
};

export const NavTabLineIcon: React.FC<{
  tab: 'dashboard' | 'add' | 'schedule' | 'history' | 'settings';
  color: string;
  size?: number;
}> = ({ tab, color, size = 20 }) => {
  if (tab === 'dashboard') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  if (tab === 'add') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx="12" cy="12" r="9" fill="none" stroke={color} strokeWidth={1.6} />
        <Path d="M12 8v8M8 12h8" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      </Svg>
    );
  }
  if (tab === 'schedule') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Rect x="3" y="4" width="18" height="17" rx="2" fill="none" stroke={color} strokeWidth={1.6} />
        <Path d="M16 2v4M8 2v4M3 10h18" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      </Svg>
    );
  }
  if (tab === 'history') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx="12" cy="12" r="9" fill="none" stroke={color} strokeWidth={1.6} />
        <Path d="M12 8v4l3 3" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
};

export const DirectionalChevronIcon: React.FC<{
  isRTL: boolean;
  color?: string;
  size?: number;
}> = ({ isRTL, color = CHALK_THEME.colors.coral, size = 16 }) => (
  <View style={isRTL ? { transform: [{ scaleX: -1 }] } : undefined}>
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M9 6l6 6-6 6" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  </View>
);

const styles = StyleSheet.create({
  cornerContainer: {
    position: 'absolute',
    top: 0,
    zIndex: 0,
  },
});
