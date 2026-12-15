/**
 * The children on this device: trace difficulty per child, add (up to 3, colour chosen by
 * the app) and delete with one confirmation.
 */
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { ProfileAvatar } from '@/design-system/components/profile-avatar';
import { colors, radius, sizes, spacing, typeScale } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { deleteProfile, setTraceDifficulty } from '@/features/progress/progress-actions';
import { MAX_PROFILES } from '@/features/progress/progress-defaults';
import { useProgressStore } from '@/features/progress/progress-store';
import type { ProfileProgress } from '@/features/progress/progress-types';

import { CompactButton } from './compact-button';
import { OptionChips } from './option-chips';
import { ReportCard } from './report-card';

const DIFFICULTIES = [
  { value: 'normal', label: 'Thường' },
  { value: 'easy', label: 'Dễ' },
] as const;
const MAX_NAME_LENGTH = 16;

export function ProfileManager() {
  const profiles = useProgressStore((s) => s.profiles);
  const addProfile = useProgressStore((s) => s.addProfile);
  const [name, setName] = useState('');
  const add = () => {
    addProfile(name);
    setName('');
  };
  return (
    <ReportCard title="Các bé">
      {profiles.map((profile) => (
        <ProfileRow key={profile.profileId} profile={profile} />
      ))}
      {profiles.length < MAX_PROFILES ? (
        <View style={styles.row}>
          <TextInput
            value={name}
            onChangeText={setName}
            onSubmitEditing={() => name.trim() && add()}
            maxLength={MAX_NAME_LENGTH}
            placeholder="Tên bé"
            placeholderTextColor={colors.textMuted}
            autoCorrect={false}
            style={styles.input}
            accessibilityLabel="Tên bé mới"
          />
          <CompactButton label="Thêm bé" swatch="green" onPress={() => name.trim() && add()} />
        </View>
      ) : (
        <AppText variant="caption" color={colors.textMuted}>{`Tối đa ${MAX_PROFILES} bé.`}</AppText>
      )}
    </ReportCard>
  );
}

function ProfileRow({ profile }: { profile: ProfileProgress }) {
  const [confirming, setConfirming] = useState(false);
  const update = useProgressStore((s) => s.update);
  const { profileId, name, avatarColor, totalStars, stickers, lessons, traceDifficulty } = profile;
  return (
    <View style={styles.profile}>
      <View style={styles.row}>
        <ProfileAvatar name={name} color={avatarColor} size={48} />
        <AppText variant="counter" style={styles.name} numberOfLines={1}>
          {name}
        </AppText>
        {confirming ? null : <CompactButton label="Xóa" accessibilityLabel={`Xóa bé ${name}`} onPress={() => setConfirming(true)} />}
      </View>
      {confirming ? (
        <>
          <AppText variant="parentBody">
            {`Xóa bé ${name}? ${Object.keys(lessons).length} bài, ${totalStars} sao và ${stickers.length} sticker sẽ mất hẳn.`}
          </AppText>
          <View style={styles.row}>
            <CompactButton label="Thôi" onPress={() => setConfirming(false)} />
            <CompactButton label="Xóa hẳn" swatch="pink" onPress={() => update((root) => deleteProfile(root, profileId))} />
          </View>
        </>
      ) : (
        <View style={styles.row}>
          <AppText variant="parentBody">Tô chữ</AppText>
          <View style={styles.name}>
            <OptionChips
              name={`Tô chữ của ${name}`}
              options={DIFFICULTIES}
              selected={traceDifficulty}
              onSelect={(value) => update((root) => setTraceDifficulty(root, profileId, value))}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  profile: { gap: spacing.sm, paddingBottom: spacing.sm, borderBottomWidth: 2, borderColor: colors.lineSoft },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { flex: 1 },
  input: {
    ...typeScale.parentBody, // 16 px: below that Safari zooms into the field
    flex: 1,
    minWidth: 0,
    height: sizes.iconButtonSmall,
    paddingHorizontal: spacing.md,
    borderRadius: radius.badge,
    borderWidth: 2,
    borderColor: colors.lineSoft,
    color: colors.textPrimary,
  },
});
