import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { font, chip, ink, row } from '../components/theme';
import { Button, Chip, Label, NoticeSheet, Pill, RoundButton, Swatch, TextButton, Title, Txt, type Notice } from '../components/ui';
import { skinTones, styles } from '../data/catalog';
import { cmToFeet, parseHeight, parseWeight } from '../data/model';
import { saveProfile, setProfilePhoto, start, useStore } from '../data/store';

const Field = ({ label, value, onChange, numeric, hint }: { label: string; value: string; onChange: (v: string) => void; numeric?: boolean; hint?: string }) => (
  <View style={{ flex: 1, gap: 6 }}>
    <Label>{label}</Label>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={hint} placeholderTextColor="#8d7d8a" inputMode={numeric ? 'decimal' : 'text'} maxLength={40} maxFontSizeMultiplier={1.3}
      style={{ height: 52, borderRadius: 16, paddingHorizontal: 16, backgroundColor: chip, color: ink, fontFamily: font.bold, fontSize: 17 }} />
  </View>
);

const show = (n: number | null, f: (n: number) => string) => (n === null ? '' : f(n));

export default function ProfileScreen() {
  const editing = useLocalSearchParams<{ edit?: string }>().edit === '1';
  const { top, bottom } = useSafeAreaInsets();
  const saved = useStore((s) => s.profile);
  const [name, setName] = useState(saved.name);
  const [metric, setMetric] = useState(saved.metric);
  const asHeight = (cm: number | null, m: boolean) => show(cm, (n) => (m ? String(Math.round(n)) : cmToFeet(n)));
  const asWeight = (kg: number | null, m: boolean) => show(kg, (n) => String(Math.round(m ? n : n / 0.45359237)));
  const [height, setHeight] = useState(asHeight(saved.heightCm, saved.metric));
  const [weight, setWeight] = useState(asWeight(saved.weightKg, saved.metric));
  const [tone, setTone] = useState(saved.tone);
  const [picked, setPicked] = useState(saved.styles);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const flip = () => {
    setHeight(asHeight(parseHeight(height, metric), !metric));
    setWeight(asWeight(parseWeight(weight, metric), !metric));
    setMetric(!metric);
  };
  const choosePhoto = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (r.canceled) return;
    setBusy(true);
    try {
      await setProfilePhoto(r.assets[0].uri);
    } catch {
      setNotice({ title: 'That photo did not open', text: 'Please try another one.' });
    } finally {
      setBusy(false);
    }
  };
  const leave = () => {
    if (editing) return router.back();
    start();
    router.dismissAll();
    router.replace('/wardrobe');
    router.push('/add');
  };
  const save = () => {
    const heightCm = parseHeight(height, metric);
    const weightKg = parseWeight(weight, metric);
    if ((height.trim() && heightCm === null) || (weight.trim() && weightKg === null)) {
      const wrong = height.trim() && heightCm === null ? 'height' : 'weight';
      return setNotice({ title: `Check your ${wrong}`, text: `That ${wrong} does not look right. Fix it, or leave it empty.` });
    }
    saveProfile({ name: name.trim(), heightCm, weightKg, metric, tone, styles: picked });
    leave();
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ backgroundColor: '#ffd97a', paddingTop: top + 12, paddingHorizontal: 20, paddingBottom: 22, borderBottomLeftRadius: 34, borderBottomRightRadius: 34 }}>
          <View style={[row, { justifyContent: 'space-between' }]}>
            <RoundButton icon="back" label="Back" onPress={() => router.back()} />
            {!editing && <Pill title="Skip" onPress={leave} style={{ backgroundColor: 'transparent' }} />}
          </View>
          <View style={[row, { gap: 18, marginTop: 8 }]}>
            <Avatar size={132} photo={saved.photo} tone={tone} />
            <View style={{ flex: 1, alignItems: 'flex-start' }}>
              <Title size={34}>Let's get your fit right</Title>
              <Pill title={busy ? 'One moment' : saved.photo ? 'Change photo' : 'Use my photo'} disabled={busy} onPress={choosePhoto} style={{ backgroundColor: ink, marginTop: 12 }} textStyle={{ color: '#ffffff' }} />
            </View>
          </View>
        </View>
        <View style={{ flex: 1, gap: 18, paddingHorizontal: 24, paddingTop: 22, paddingBottom: bottom + 20 }}>
          <View style={{ flexDirection: 'row' }}><Field label="Name" value={name} onChange={setName} /></View>
          <View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Field label={metric ? 'Height, cm' : 'Height, ft and in'} value={height} onChange={setHeight} numeric={metric} hint={metric ? '162' : '5 ft 4 in'} />
              <Field label={metric ? 'Weight, kg' : 'Weight, lb'} value={weight} onChange={setWeight} numeric hint={metric ? '58' : '128'} />
            </View>
            <TextButton title={metric ? 'Use feet and pounds' : 'Use centimetres and kilos'} onPress={flip} />
          </View>
          <View style={{ gap: 10 }}>
            <Label>Skin tone, for colours that suit you</Label>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {skinTones.map((c, i) => <Swatch key={c} color={c} size={48} label={`Skin tone ${i + 1} of 6`} on={tone === i} onPress={() => setTone(tone === i ? null : i)} />)}
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <Label>Your style</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {styles.map((t) => <Chip key={t} title={t} on={picked.includes(t)} onPress={() => setPicked(picked.includes(t) ? picked.filter((x) => x !== t) : [...picked, t])} />)}
            </View>
          </View>
          {!editing && <Txt style={{ fontSize: 14, color: '#6a5a68' }}>You can skip anything here and change it later.</Txt>}
          <Button title={editing ? 'Save' : 'Add my clothes'} onPress={save} disabled={busy} style={{ marginTop: 'auto' }} />
        </View>
      </ScrollView>
      <NoticeSheet notice={notice} onClose={() => setNotice(null)} />
    </KeyboardAvoidingView>
  );
}
