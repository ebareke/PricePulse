import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { colors, radii, spacing, type } from '../theme';

/* ------------------------------------------------------------------ *
 * Layout primitives
 * ------------------------------------------------------------------ */

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function EmptyState({ message }: { message: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}

/* ------------------------------------------------------------------ *
 * Button
 *
 * One component for every tappable action in the app, so that intent
 * (primary / secondary / danger / ghost) is expressed by a prop rather
 * than by re-styling a bare Pressable at each call site.
 *
 * Deliberate behaviours:
 *  - `loading` keeps the button mounted and its width stable, so the
 *    layout does not jump while an async action runs, and blocks repeat
 *    presses (double-submit) without the caller having to manage it.
 *  - disabled and pressed look *different*. Previously both were
 *    opacity 0.6, so an unavailable button was indistinguishable from
 *    one being tapped.
 *  - every size clears the 44pt/48dp minimum touch target.
 * ------------------------------------------------------------------ */

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  /** Shows a spinner, blocks presses and announces `busy` to screen readers. */
  loading?: boolean;
  /** Rendered before the label — see components/icons.tsx. */
  icon?: React.ReactNode;
  /** Block-level by default; false makes the button hug its content. */
  fullWidth?: boolean;
  /** Extra context for screen readers, e.g. "Replaces all current data". */
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const SIZES: Record<ButtonSize, { minHeight: number; paddingH: number; font: number }> = {
  sm: { minHeight: 44, paddingH: spacing.m, font: 14 },
  md: { minHeight: 48, paddingH: spacing.l, font: 16 },
  lg: { minHeight: 56, paddingH: spacing.l, font: 17 },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  fullWidth = true,
  accessibilityHint,
  style,
  testID,
}: ButtonProps) {
  const dims = SIZES[size];
  // A loading button must not fire again, so it is inert as well as disabled.
  const inert = disabled || loading;
  const tone = toneFor(variant, inert);

  return (
    <Pressable
      onPress={onPress}
      disabled={inert}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inert, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: dims.minHeight,
          paddingHorizontal: fullWidth ? dims.paddingH : spacing.s,
          backgroundColor: tone.background,
          borderColor: tone.border,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        pressed && !inert && styles.buttonPressed,
        style,
      ]}
    >
      {/* The spinner takes the icon's slot and the label always renders, so a
          button keeps its width and its meaning while an action is in flight.
          Swapping the whole content for a spinner collapsed hug-content
          buttons and left the user without a label mid-action. */}
      {loading ? (
        <ActivityIndicator size="small" color={tone.label} />
      ) : icon ? (
        <View style={styles.buttonIcon}>
          {/* Button owns the glyph colour so it tracks the variant AND the
              inert tone. Left to the caller, a default-white icon sits at
              ~1.3:1 on the disabled grey and simply disappears, while the
              greyed label stays readable. */}
          {React.isValidElement(icon)
            ? React.cloneElement(icon as React.ReactElement<{ color?: string }>, {
                color: tone.label,
              })
            : icon}
        </View>
      ) : null}
      <Text
        // Block buttons may wrap: German/French/Dutch labels overflow one line
        // at phone width, and the old PrimaryButton wrapped rather than
        // clipping. Compact buttons in a row still clamp.
        numberOfLines={fullWidth ? 2 : 1}
        style={[styles.buttonLabel, { color: tone.label, fontSize: dims.font }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ *
 * IconButton — compact, icon-only actions (delete a row, toggle input).
 * accessibilityLabel is required: an icon alone tells a screen reader
 * nothing.
 * ------------------------------------------------------------------ */

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'ghost',
  disabled = false,
  style,
  testID,
}: {
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'ghost' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      // The visual box is 40pt; hitSlop takes the tappable area past 48pt.
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconButton,
        variant === 'danger'
          ? { backgroundColor: colors.dangerSoft }
          : { backgroundColor: colors.accentSoft },
        disabled && { opacity: 0.4 },
        pressed && !disabled && styles.buttonPressed,
        style,
      ]}
    >
      {/* Same contract as Button: the component owns the glyph colour, so a
          call site can never leave a white icon on a pale background. */}
      {React.isValidElement(icon)
        ? React.cloneElement(icon as React.ReactElement<{ color?: string }>, {
            color: variant === 'danger' ? colors.danger : colors.accent,
          })
        : icon}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ *
 * Chip — single-choice selectors (language, currency, a known store).
 * Reports `selected` to assistive tech rather than relying on colour.
 * ------------------------------------------------------------------ */

export function Chip({
  label,
  onPress,
  selected = false,
  accessibilityLabel,
  style,
  textStyle,
  testID,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  /** Overrides the announced name — pass text without decorative emoji. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && styles.buttonPressed,
        style,
      ]}
    >
      <Text style={[styles.chipLabel, selected && styles.chipLabelSelected, textStyle]}>
        {label}
      </Text>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ *
 * Variant colour resolution
 * ------------------------------------------------------------------ */

function toneFor(variant: ButtonVariant, inert: boolean) {
  if (inert) {
    // One unmistakable "unavailable" look, whatever the variant.
    return { background: colors.border, border: colors.border, label: colors.textMuted };
  }
  switch (variant) {
    case 'primary':
      return { background: colors.accent, border: colors.accent, label: '#FFFFFF' };
    case 'secondary':
      return { background: colors.accentSoft, border: colors.accentSoft, label: colors.accent };
    case 'danger':
      return { background: colors.danger, border: colors.danger, label: '#FFFFFF' };
    case 'ghost':
      return { background: 'transparent', border: colors.accent, label: colors.accent };
  }
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.m,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.m,
    marginBottom: spacing.m,
  },
  sectionTitle: { ...type.h2, marginBottom: spacing.s, marginTop: spacing.s },


  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.s,
    borderRadius: radii.m,
    borderWidth: 1,
    marginVertical: spacing.s,
  },
  buttonPressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  buttonLabel: { fontWeight: '600', textAlign: 'center', flexShrink: 1 },
  buttonIcon: { alignItems: 'center', justifyContent: 'center' },

  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radii.s,
    alignItems: 'center',
    justifyContent: 'center',
  },

  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderRadius: radii.l,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  chipLabel: { ...type.body, fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  chipLabelSelected: { color: colors.accent, fontWeight: '700' },

  empty: { padding: spacing.xl, alignItems: 'center' },
  emptyText: { ...type.caption, fontSize: 15, textAlign: 'center', lineHeight: 22 },
});
