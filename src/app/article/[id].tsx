/** Article reader: the story as native text blocks, with text size / font / page settings, alerts, share and Next. */
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HouseAd, NewsletterCard, StoryRow, SupportBox } from '@/components/cards';
import { go } from '@/components/screen';
import { Avatar, Bar, Chip, ErrorBox, Icon, IconBtn, initialsOf, Kicker, List, Loading, Media, Sans, Sec, SecH, Serif } from '@/components/ui';
import { useArticle } from '@/data/hooks';
import type { Block, Run } from '@/data/types';
import { openOutside, openWeb, share } from '@/lib/actions';
import { ago } from '@/lib/format';
import { useSubscribe } from '@/lib/subscribe';
import { useStore } from '@/state/store';
import { PaletteOverride, useTheme } from '@/theme/theme';
import { FONTS, GUTTER } from '@/theme/tokens';

export default function ArticleScreen() {
  const { reader } = useStore();
  return (
    <PaletteOverride page={reader.page}>
      <Article />
    </PaletteOverride>
  );
}

function Article() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { reader, email } = useStore();
  const q = useArticle(String(id));
  const nl = useSubscribe('app-article');
  const [progress, setProgress] = useState(0);
  const a = q.data;
  const doShare = () => a && share(a.title, a.url);
  return (
    <View style={{ flex: 1, backgroundColor: t.card }}>
      <Bar clean right={
        <View style={{ flexDirection: 'row' }}>
          <IconBtn name="type" label="Text settings" onPress={() => go('/reader')} />
          <IconBtn name="share" label="Share" onPress={doShare} />
        </View>
      }><View style={{ flex: 1 }} /></Bar>
      <View style={{ height: 2, backgroundColor: t.line }}><View style={{ height: 2, width: `${progress * 100}%`, backgroundColor: t.red }} /></View>
      {q.isLoading ? <Loading /> : !a ? <ErrorBox onRetry={() => q.refetch()} /> : (
        <ScrollView
          style={{ flex: 1 }}
          scrollEventThrottle={32}
          onScroll={(e) => {
            const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
            const max = contentSize.height - layoutMeasurement.height;
            setProgress(max > 0 ? Math.min(1, Math.max(0, contentOffset.y / max)) : 0);
          }}>
          <View style={{ paddingHorizontal: GUTTER, paddingTop: 16 }}>
            <Kicker live={a.breaking}>{[a.breaking ? 'Breaking' : null, a.section, a.area].filter(Boolean).join(' · ')}</Kicker>
            <Serif size={reader.size + 9} style={{ marginTop: 10, lineHeight: (reader.size + 9) * 1.25 }}>{a.title}</Serif>
            {a.dek ? <Sans size={reader.size - 1} color={t.muted} style={{ marginTop: 10, lineHeight: (reader.size - 1) * 1.45 }}>{a.dek}</Sans> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 }}>
              <Avatar initials={initialsOf(a.author || 'Harrow Online')} uri={a.authorAvatar} color={t.red} />
              <View style={{ flex: 1 }}>
                <Sans size={14} weight="b" color={t.ink}>{a.author}</Sans>
                <Sans size={12} color={t.muted}>{[a.authorRole, ago(a.date), `${a.mins} min read`].filter(Boolean).join(' · ')}</Sans>
              </View>
            </View>
          </View>
          {a.imageLarge || a.image ? (
            <View style={{ marginTop: 18 }}>
              <Media img={a.imageLarge || a.image} style={{ width: '100%', aspectRatio: (a.imageLarge?.w && a.imageLarge?.h) ? Math.max(1.2, a.imageLarge.w / a.imageLarge.h) : 16 / 10 }} />
              {a.caption ? <Sans size={12} color={t.muted} style={{ paddingHorizontal: GUTTER, paddingTop: 8 }}>{a.caption}</Sans> : null}
            </View>
          ) : null}
          <View style={{ paddingHorizontal: GUTTER, paddingTop: 18 }}>
            {a.blocks.map((b, i) => (
              <React.Fragment key={i}>
                <BlockView b={b} />
                {i === 3 && a.blocks.length > 6 ? <View style={{ marginHorizontal: -GUTTER }}><HouseAd v={1} /></View> : null}
              </React.Fragment>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: GUTTER, paddingTop: 8 }}>
            <Chip small label={a.section} onPress={() => go(`/section/${a.sectionSlug}`)} />
            {a.area ? <Chip small icon="pin" label={a.area} /> : null}
            <Chip small icon="bell" label={`Get ${a.section} alerts`} onPress={() => go('/alerts')} />
          </View>
          <View style={{ backgroundColor: t.bg, marginTop: 24, paddingTop: 12 }}>
            <SupportBox />
            {a.related.length ? (
              <Sec style={{ paddingTop: 0 }}>
                <SecH title="Related stories" />
                <List>{a.related.map((s, i, arr) => <StoryRow key={s.id} s={s} last={i === arr.length - 1} />)}</List>
              </Sec>
            ) : null}
            {a.more.length ? (
              <Sec>
                <SecH title={`More ${a.section}`} />
                <List>{a.more.map((s, i, arr) => <StoryRow key={s.id} s={s} last={i === arr.length - 1} />)}</List>
              </Sec>
            ) : null}
            <Sec><NewsletterCard editions={nl.editions} onToggle={nl.toggle} onSubmit={nl.submit} busy={nl.busy} initialEmail={email} /></Sec>
            <View style={{ height: 30 }} />
          </View>
        </ScrollView>
      )}
      {a ? (
        <View style={{ flexDirection: 'row', paddingBottom: Math.max(insets.bottom, 8), paddingTop: 6, backgroundColor: t.card, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line }}>
          <BarBtn icon="type" label="Text" onPress={() => go('/reader')} />
          <BarBtn icon="bell" label="Alerts" onPress={() => go('/alerts')} />
          <BarBtn icon="share" label="Share" onPress={doShare} />
          <BarBtn icon="chev" label="Next story" onPress={() => a.next && router.replace(`/article/${a.next}` as never)} disabled={!a.next} />
        </View>
      ) : null}
    </View>
  );
}

function BarBtn({ icon, label, onPress, disabled }: { icon: 'type' | 'bell' | 'share' | 'chev'; label: string; onPress: () => void; disabled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 4, opacity: disabled ? 0.4 : 1 }}>
      <Icon name={icon} size={21} color={t.ink} />
      <Text style={{ fontFamily: FONTS.sansSemi, fontSize: 11, color: t.muted }}>{label}</Text>
    </Pressable>
  );
}

/** One block of the article body. Runs keep bold, italic and links. */
function BlockView({ b }: { b: Block }) {
  const t = useTheme();
  const { reader } = useStore();
  const size = reader.size;
  const body = { fontFamily: reader.font === 'serif' ? FONTS.serifRegular : FONTS.sans, fontSize: size, lineHeight: size * 1.62, color: t.text };
  switch (b.t) {
    case 'p':
      return <Text style={[body, { marginBottom: size * 0.95 }]}><Runs runs={b.c} /></Text>;
    case 'h':
      return <Serif size={size + (b.l <= 2 ? 4 : 2)} style={{ marginTop: 8, marginBottom: 10 }}>{b.text}</Serif>;
    case 'quote':
      return (
        <View style={{ borderLeftWidth: 3, borderLeftColor: t.red, paddingLeft: 14, marginVertical: 8, marginBottom: size }}>
          <Text style={[body, { fontFamily: FONTS.serifItalic, color: t.ink }]}><Runs runs={b.c} /></Text>
        </View>
      );
    case 'list':
      return (
        <View style={{ marginBottom: size, gap: 6 }}>
          {b.items.map((it, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
              <Text style={[body, { width: 18 }]}>{b.ordered ? `${i + 1}.` : '•'}</Text>
              <Text style={[body, { flex: 1 }]}><Runs runs={it} /></Text>
            </View>
          ))}
        </View>
      );
    case 'img':
      return (
        <View style={{ marginHorizontal: -GUTTER, marginBottom: size }}>
          <Image source={{ uri: b.url }} style={{ width: '100%', aspectRatio: b.w && b.h ? b.w / b.h : 16 / 10, backgroundColor: t.soft }} contentFit="cover" accessibilityLabel={b.alt} />
          {b.caption ? <Sans size={12} color={t.muted} style={{ paddingHorizontal: GUTTER, paddingTop: 6 }}>{b.caption}</Sans> : null}
        </View>
      );
    case 'embed': {
      const ours = b.provider === 'Harrow Online'; // another story (src/api/live.ts embeds()): opens in the app
      return (
        <Pressable onPress={() => (ours ? openLink(b.url) : openOutside(b.url))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 12, backgroundColor: t.soft, marginBottom: size }}>
          <Icon name={ours ? 'news' : /youtube|vimeo|facebook/i.test(b.provider) ? 'play' : 'external'} size={20} color={t.red} />
          <Sans size={14} weight="s" color={t.ink} style={{ flex: 1 }}>{ours ? 'Read the story' : `Open on ${b.provider || 'the web'}`}</Sans>
          <Icon name="chev" size={16} color={t.faint} />
        </Pressable>
      );
    }
    default:
      return null;
  }
}

function Runs({ runs }: { runs: Run[] }) {
  const t = useTheme();
  return (
    <>
      {runs.map((r, i) => (
        <Text key={i}
          onPress={r.href ? () => openLink(r.href!) : undefined}
          style={[r.b && { fontFamily: FONTS.sansBold }, r.i && { fontStyle: 'italic' }, r.href ? { color: t.red, textDecorationLine: 'underline' } : null]}>
          {r.text}
        </Text>
      ))}
    </>
  );
}

/** Links to other Harrow Online stories open in the app; anything else opens in the in-app browser. */
function openLink(href: string) {
  const m = /harrowonline\.org\/(?!hub\/)(?:[\w-]+\/)*?(\d+)\/?$/.exec(href) || /[?&]p=(\d+)/.exec(href);
  if (m) return go(`/article/${m[1]}`);
  // Story addresses with a date and slug (harrowonline.org/2026/08/18/some-story/): live.ts finds the id from the slug.
  const slug = /harrowonline\.org\/\d{4}\/\d{2}\/\d{2}\/([\w-]+)\/?(?:[?#].*)?$/.exec(href);
  if (slug) return go(`/article/${slug[1]}`);
  const biz = /harrowonline\.org\/hub\/businesses\/(?:[\w-]+\/)*([\w-]+)\/?$/.exec(href);
  if (biz) return go(`/biz/${biz[1]}`);
  openWeb(href);
}
