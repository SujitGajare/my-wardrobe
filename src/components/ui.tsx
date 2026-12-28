import type { ReactNode } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { chip, font, ink, row, soft, white } from './theme';

export const Txt = ({ style, ...p }: TextProps) => <Text maxFontSizeMultiplier={1.3} {...p} style={[s.text, style]} />;
export const Title = ({ size = 32, style, ...p }: TextProps & { size?: number }) => (
  <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} {...p} style={[s.title, { fontSize: size, lineHeight: size * 1.12 }, style]} />
);
export const Label = ({ children }: { children: ReactNode }) => <Txt accessibilityRole="header" style={s.label}>{children}</Txt>;

const icons = {
  back: <Path d="M15 5l-7 7 7 7" />,
  close: <Path d="M6 6l12 12M18 6L6 18" />,
  wardrobe: <Path d="M12 8c0-1.6 2-1.6 2-3.2A2 2 0 0 0 10 4.6M12 8L3 15.5c-1 .9-.5 2.5 1 2.5h16c1.5 0 2-1.6 1-2.5z" />,
  outfits: <><Rect x={7} y={4} width={10} height={16} rx={2.5} /><Path d="M3 7v10M21 7v10" /></>,
  me: <><Circle cx={12} cy={8} r={4} /><Path d="M4 20c1-4.5 4-6 8-6s7 1.5 8 6" /></>,
};
export const Icon = ({ name, color = ink, size = 22 }: { name: keyof typeof icons; color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">{icons[name]}</Svg>
);

const press = ({ pressed }: { pressed: boolean }) => (pressed ? { opacity: 0.7 } : null);

type Tap = { onPress: () => void; style?: StyleProp<ViewStyle>; disabled?: boolean };
export const Button = ({ title, onPress, style, disabled, busy, color = ink }: Tap & { title: string; busy?: boolean; color?: string }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ disabled, busy }} disabled={disabled || busy} onPress={onPress} style={(p) => [s.button, { backgroundColor: color }, disabled && { opacity: 0.4 }, press(p), style]}>
    {busy ? <ActivityIndicator color={white} /> : <Txt style={s.buttonText}>{title}</Txt>}
  </Pressable>
);
export const Pill = ({ title, onPress, style, disabled, textStyle }: Tap & { title: string; textStyle?: StyleProp<TextStyle> }) => (
  <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={(p) => [s.pill, disabled && { opacity: 0.4 }, press(p), style]}>
    <Txt style={[s.pillText, textStyle]}>{title}</Txt>
  </Pressable>
);
export const TextButton = ({ title, onPress, style, color = ink }: Tap & { title: string; color?: string }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={(p) => [s.textButton, press(p), style]}>
    <Txt style={{ fontFamily: font.bold, color, textDecorationLine: 'underline' }}>{title}</Txt>
  </Pressable>
);
export const RoundButton = ({ icon, label, onPress, style }: Tap & { icon: keyof typeof icons; label: string }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={onPress} style={(p) => [s.round, press(p), style]}>
    <Icon name={icon} />
  </Pressable>
);

export const Chip = ({ title, on, onPress }: { title: string; on: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={[s.pill, on && { backgroundColor: ink }]}>
    <Txt style={[s.pillText, on && { color: white }]}>{title}</Txt>
  </Pressable>
);

/** A sideways list of chips that runs to the edges of the screen. */
export const ChipRow = ({ children, inset = 24 }: { children: ReactNode; inset?: number }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -inset, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: inset }}>{children}</ScrollView>
);

/** A filled circle in one colour, or in four quarters for "Many colours", which would otherwise look white. */
export const ColorDot = ({ color, many, style }: { color: string; many?: boolean; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ borderRadius: 50, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap', backgroundColor: color }, style]}>
    {many && ['#e0457b', '#f2b632', '#2f9e8f', '#3f6fd1'].map((c) => <View key={c} style={{ width: '50%', height: '50%', backgroundColor: c }} />)}
    <View style={{ position: 'absolute', inset: 0, borderRadius: 50, borderWidth: 1, borderColor: 'rgba(31,18,32,0.12)' }} />
  </View>
);

export const Swatch = ({ color, many, label, on, onPress, size = 44 }: { color: string; many?: boolean; label: string; on: boolean; onPress: () => void; size?: number }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress}
    style={{ width: size, height: size, borderRadius: size / 2, borderWidth: on ? 3 : 0, borderColor: ink, padding: on ? 3 : 4 }}>
    <ColorDot color={color} many={many} style={{ flex: 1 }} />
  </Pressable>
);

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={s.backdrop}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1 }} />
        <View style={[s.sheet, { paddingBottom: bottom + 20 }]}>{children}</View>
      </View>
    </Modal>
  );
}

export type Notice = { title: string; text: string; action?: { title: string; run: () => void; danger?: boolean } } | null;
/** Asks before anything that cannot be undone, and says plainly when something went wrong. */
export const NoticeSheet = ({ notice, onClose }: { notice: Notice; onClose: () => void }) => (
  <Sheet open={!!notice} onClose={onClose}>
    {notice && (
      <>
        <Title size={28}>{notice.title}</Title>
        <Txt style={{ marginTop: 8, marginBottom: 20 }}>{notice.text}</Txt>
        {notice.action && <Button title={notice.action.title} color={notice.action.danger ? '#b4112f' : ink} onPress={() => { onClose(); notice.action!.run(); }} />}
        <TextButton title={notice.action ? 'Cancel' : 'OK'} onPress={onClose} style={{ alignSelf: 'center', marginTop: 4 }} />
      </>
    )}
  </Sheet>
);

const s = StyleSheet.create({
  text: { fontFamily: font.regular, fontSize: 16, lineHeight: 22, color: ink },
  title: { fontFamily: font.title, color: ink },
  label: { fontFamily: font.bold, fontSize: 15, color: soft },
  button: { minHeight: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  buttonText: { color: white, fontFamily: font.bold, fontSize: 17 },
  pill: { minHeight: 44, borderRadius: 22, paddingHorizontal: 17, backgroundColor: chip, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontFamily: font.bold, fontSize: 15 },
  textButton: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  round: { ...row, width: 44, height: 44, borderRadius: 22, backgroundColor: white, justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(31,18,32,0.45)' },
  sheet: { backgroundColor: white, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingHorizontal: 24, paddingTop: 26, maxHeight: '85%' },
});
