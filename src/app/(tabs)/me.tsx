import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { LookBoard } from '../../components/LookBoard';
import { font, row, sheet, soft, white } from '../../components/theme';
import { Button, NoticeSheet, Pill, TextButton, Title, Txt, type Notice } from '../../components/ui';
import { openBackup, saveBackup, sendBackup, whyItFailed } from '../../data/backup';
import { cmToFeet, type Item } from '../../data/model';
import { deleteEverything, useStore } from '../../data/store';
import { planById } from '../../outfits/occasions';

export default function Me() {
  const { top } = useSafeAreaInsets();
  const p = useStore((s) => s.profile);
  const items = useStore((s) => s.items);
  const looks = useStore((s) => s.looks);
  const count = items.length;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const details = [
    p.heightCm && (p.metric ? `${Math.round(p.heightCm)} cm` : cmToFeet(p.heightCm)),
    p.weightKg && (p.metric ? `${Math.round(p.weightKg)} kg` : `${Math.round(p.weightKg / 0.45359237)} lb`),
  ].filter(Boolean).join(', ');

  const run = async (job: () => Promise<void>, failed: string) => {
    setBusy(true);
    try {
      await job();
    } catch (e) {
      setNotice({ title: failed, text: whyItFailed(e) });
    } finally {
      setBusy(false);
    }
  };
  const save = () => run(async () => {
    const name = await saveBackup();
    if (name) setNotice({ title: 'Saved on this phone', text: `"${name}" is in your Downloads folder. Send a copy to Drive or email too, in case you lose the phone.` });
  }, 'The backup did not save');
  const restore = () => run(async () => {
    const n = await openBackup();
    if (n !== null) setNotice({ title: 'Your backup is back', text: `${n} ${n === 1 ? 'item is' : 'items are'} in your wardrobe again.` });
  }, 'That file did not open');

  return (
    <View style={{ flex: 1, backgroundColor: '#cbbdf7', paddingTop: top }}>
      <View style={[row, { gap: 16, padding: 22, paddingTop: 26 }]}>
        <Avatar size={84} photo={p.photo} tone={p.tone} />
        <View style={{ flex: 1 }}>
          <Title size={36} numberOfLines={1} adjustsFontSizeToFit>{p.name || 'Hello'}</Title>
          {!!details && <Txt style={{ fontSize: 15 }}>{details}</Txt>}
        </View>
        <Pill title="Edit" onPress={() => router.push('/profile?edit=1')} style={{ backgroundColor: white }} />
      </View>
      <ScrollView style={[sheet, { flex: 1 }]} contentContainerStyle={{ padding: 24, gap: 8 }}>
        {!!looks.length && (
          <View style={{ marginBottom: 14, gap: 12 }}>
            <Title size={26}>Saved looks</Title>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -24 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 24 }}>
              {looks.map((l) => (
                <Pressable key={l.id} accessibilityRole="button" accessibilityLabel={`${l.name}, saved look`} onPress={() => router.push({ pathname: '/look/[id]', params: { id: l.id } })}>
                  <LookBoard width={156} tint={l.plan ? planById(l.plan).tint : '#ffe0e6'} items={l.items.map((id) => items.find((i) => i.id === id)).filter((i): i is Item => !!i)} />
                  <Txt numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 14, textAlign: 'center', width: 156, marginTop: 6 }}>{l.name}</Txt>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}
        <Title size={26}>Back up your wardrobe</Title>
        <Txt style={{ color: soft }}>With no account, a lost phone means a lost wardrobe. Keep one file on this phone and a copy in Drive or email.</Txt>
        <Button title="Save to this phone" busy={busy} disabled={!count} onPress={save} style={{ marginTop: 8 }} />
        {!!count && <TextButton title="Send to Drive or email" onPress={() => run(sendBackup, 'The backup did not save')} style={{ alignSelf: 'center' }} />}
        <TextButton title="Open a backup file" onPress={restore} style={{ alignSelf: 'center' }} />
        <View style={{ height: 1, backgroundColor: '#eee6ec', marginVertical: 12 }} />
        <Title size={26}>Your privacy</Title>
        <Txt style={{ color: soft }}>Your photos and body details are kept on this phone and are never sent to us.</Txt>
        <TextButton title="Delete all my data" color="#b4112f"
          onPress={() => setNotice({ title: 'Delete everything?', text: 'Your profile, all items and all photos are removed from this phone. Only a backup file can bring them back.', action: { title: 'Delete everything', danger: true, run: () => { deleteEverything(); router.replace('/'); } } })} />
      </ScrollView>
      <NoticeSheet notice={notice} onClose={() => setNotice(null)} />
    </View>
  );
}
