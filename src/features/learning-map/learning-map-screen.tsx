/**
 * Shared map screen for letters (04, Figma `6:128`) and numbers (same layout; Figma has
 * no dedicated numbers map). Header + not-locked grid + status caption + "Học …" button
 * that opens the current (next unlearned) item.
 */
import { router, type Href } from 'expo-router';
import { useMemo } from 'react';

import { AppButton } from '@/design-system/components/app-button';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { ScreenHeader } from '@/design-system/components/screen-header';
import { colors } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { useActiveProfile } from '@/features/progress/progress-store';

import { LearningMap } from './learning-map';
import { buildMapNodes, findCurrentNode } from './map-node-layout';

export interface LearningMapScreenProps {
  title: string;
  items: readonly { id: string; label: string }[];
  /** e.g. (learned, currentLabel) => "12 chữ đã có sao · đang học chữ k" */
  caption: (learned: number, currentLabel: string | undefined) => string;
  buttonLabel: (currentLabel: string) => string;
  hrefFor: (id: string) => Href;
}

export function LearningMapScreen({ title, items, caption, buttonLabel, hrefFor }: LearningMapScreenProps) {
  const profile = useActiveProfile();
  const lessons = profile?.lessons;
  const nodes = useMemo(() => buildMapNodes(items, new Set(Object.keys(lessons ?? {}))), [items, lessons]);
  const current = findCurrentNode(nodes);
  const learned = nodes.filter((n) => n.status === 'learned').length;
  const open = (id: string) => router.push(hrefFor(id));

  return (
    <ScreenContainer
      footer={current ? <AppButton label={buttonLabel(current.label)} icon="play" onPress={() => open(current.id)} /> : undefined}
    >
      <ScreenHeader title={title} />
      <LearningMap nodes={nodes} starsOf={(id) => lessons?.[id]?.bestStars} onOpen={open} />
      <AppText variant="parentBody" color={colors.textMuted} align="center">
        {caption(learned, current?.label)}
      </AppText>
    </ScreenContainer>
  );
}
