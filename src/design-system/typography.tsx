/**
 * App text with a token variant (Baloo 2 for display, Nunito for body).
 * Children text is never selectable (kids tap, not select).
 */
import { StyleSheet, Text, type TextProps } from 'react-native';

import { colors, typeScale, type TypeVariant } from './tokens';

export interface AppTextProps extends TextProps {
  variant?: TypeVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

export function AppText({ variant = 'body', color = colors.textPrimary, align, style, ...rest }: AppTextProps) {
  return <Text selectable={false} {...rest} style={[typeScale[variant], styles.base, { color, textAlign: align }, style]} />;
}

const styles = StyleSheet.create({ base: { includeFontPadding: false } });
