import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { row, sheet, soft, white } from '../../components/theme';
import { Button, NoticeSheet, Pill, TextButton, Title, Txt, type Notice } from '../../components/ui';
import { openBackup, saveBackup } from '../../data/backup';
import { cmToFeet } from '../../data/model';
import { deleteEverything, useStore } from '../../data/store';

export default function Me() {
  const { top } = useSafeAreaInsets();
  const p = useStore((s) => s.profile);
  const count = useStore((s) => s.items.length);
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
      setNotice({ title: failed, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };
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
        <Title size={26}>Back up your wardrobe</Title>
        <Txt style={{ color: soft }}>With no account, a lost phone means a lost wardrobe. Save one file to Drive, email or anywhere you like.</Txt>
        <Button title="Save a backup file" busy={busy} disabled={!count} onPress={() => run(saveBackup, 'The backup did not save')} style={{ marginTop: 8 }} />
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
