import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme, scoreTone } from '../theme/theme';
import { Icon } from './Icon';

export function Card({
  children,
  style,
  onPress,
}: {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const baseStyle = [
    styles.card,
    {
      backgroundColor: colors.card,
      borderColor: colors.line,
      shadowColor: colors.dark ? '#000' : '#0f172a',
    },
    style,
  ];
  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.78} onPress={onPress} style={baseStyle}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={baseStyle}>{children}</View>;
}

export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  icon,
  tone = 'accent',
  style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
  tone?: 'accent' | 'ok' | 'danger' | 'ghost';
  style?: ViewStyle;
}) {
  const { colors } = useTheme();
  const bg =
    tone === 'ok'
      ? colors.ok
      : tone === 'danger'
        ? colors.danger
        : tone === 'ghost'
          ? colors.card2
          : colors.accent;
  const ink = tone === 'ghost' ? colors.text : '#ffffff';

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.btn,
        {
          backgroundColor: bg,
          opacity: disabled ? 0.5 : 1,
          borderWidth: tone === 'ghost' ? 1 : 0,
          borderColor: colors.line,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={ink} size="small" />
      ) : (
        <>
          {icon ? <Icon name={icon} size={18} color={ink} /> : null}
          <Text style={[styles.btnText, { color: ink }]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

export function SectionLabel({ title }: { title: string }) {
  const { colors } = useTheme();
  return <Text style={[styles.sectionLabel, { color: colors.muted }]}>{title.toUpperCase()}</Text>;
}

export function Badge({
  text,
  tone = 'accent',
}: {
  text: string;
  tone?: 'accent' | 'ok' | 'warn' | 'danger' | 'neutral';
}) {
  const { colors } = useTheme();
  const map = {
    accent: { bg: colors.accentDim, fg: colors.accentDeep },
    ok: { bg: colors.okDim, fg: colors.ok },
    warn: { bg: colors.warnDim, fg: colors.warn },
    danger: { bg: colors.dangerDim, fg: colors.danger },
    neutral: { bg: colors.card2, fg: colors.muted },
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: map.bg }]}>
      <Text style={[styles.badgeText, { color: map.fg }]}>{text}</Text>
    </View>
  );
}

export function ScoreRing({
  score,
  size = 86,
  strokeWidth = 7,
}: {
  score: number | null;
  size?: number;
  strokeWidth?: number;
}) {
  const { colors } = useTheme();
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const pct = score == null ? 0 : Math.max(0, Math.min(100, score));
  const offset = c * (1 - pct / 100);
  const stroke = scoreTone(score, colors);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.ringTrack}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {score != null ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={offset}
            strokeLinecap="round"
            fill="none"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        ) : null}
      </Svg>
      <Text style={[styles.ringVal, { color: stroke }]}>
        {score == null ? '—' : score.toFixed(1)}
      </Text>
    </View>
  );
}

export function ProgressBar({
  value,
  color,
  height = 6,
}: {
  value: number;
  color?: string;
  height?: number;
}) {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <View style={[styles.barTrack, { height, backgroundColor: colors.ringTrack }]}>
      <View
        style={[
          styles.barFill,
          { width: `${clamped}%`, height, backgroundColor: color || colors.accent },
        ]}
      />
    </View>
  );
}

export function EmptyState({
  icon = 'info',
  title,
  subtitle,
}: {
  icon?: string;
  title: string;
  subtitle?: string;
}) {
  const { colors } = useTheme();
  return (
    <Card style={styles.emptyCard}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.accentDim }]}>
        <Icon name={icon} size={26} color={colors.accent} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
      {subtitle ? <Text style={[styles.emptySub, { color: colors.muted }]}>{subtitle}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 14,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginTop: 18,
    marginBottom: 8,
    marginLeft: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  ringVal: {
    position: 'absolute',
    fontSize: 20,
    fontWeight: '800',
  },
  barTrack: {
    borderRadius: 999,
    overflow: 'hidden',
    width: '100%',
  },
  barFill: {
    borderRadius: 999,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 8,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
});
