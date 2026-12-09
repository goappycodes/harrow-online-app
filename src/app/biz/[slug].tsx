/** Business page (= Hub /businesses/{slug}/): photos, open now, call / directions / website, offers, events, hours. */
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { EventRows, HouseAd, offerPath, OpenLine } from '@/components/cards';
import { PinMap } from '@/components/pin-map';
import { Actions, CtaBar, DetailCard, DetailHero, DSec, go } from '@/components/screen';
import { Badge, Btn, EndNote, ErrorBox, Icon, IconBtn, LinkText, Loading, Media, Meta, Sans, Serif } from '@/components/ui';
import { useBiz } from '@/data/hooks';
import { call, directions, openWeb, share } from '@/lib/actions';
import { useTheme } from '@/theme/theme';
import { FONTS } from '@/theme/tokens';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function BizScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const t = useTheme();
  const q = useBiz(String(slug));
  if (q.isLoading) return <Loading style={{ flex: 1, backgroundColor: t.bg }} />;
  if (!q.data) return <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: 80 }}><ErrorBox onRetry={() => q.refetch()} /></View>;
  const b = q.data;
  const place = () => directions({ lat: b.lat, lng: b.lng, address: b.address, name: b.name });
  const happenings = [...b.events, ...b.classes];
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView style={{ flex: 1 }}>
        <DetailHero onShare={() => share(b.name, b.url)}>
          <Media img={b.images[0] ?? b.logo} contain={!b.images[0] && !!b.logo} tone={b.tone} icon={b.icon} style={{ flex: 1 }} iconSize={64} />
        </DetailHero>
        <DetailCard>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {b.botw ? <Badge kind="gold" icon="star">Business of the Week</Badge> : null}
            {b.verified ? <Badge kind="info" icon="verified">Verified by the business</Badge> : null}
            {b.tier === 'partner' ? <Badge kind="info">Local Partner</Badge> : b.tier === 'featured' ? <Badge kind="gold">Featured</Badge> : null}
          </View>
          <Serif size={25} style={{ marginTop: 10 }}>{b.name}</Serif>
          <Meta parts={[b.sub, b.area]} style={{ marginTop: 6 }} />
          {b.openLabel ? <View style={{ marginTop: 8 }}><OpenLine b={b} /></View> : null}
          {b.tagline ? <Sans size={14} color={t.text} style={{ marginTop: 10 }}>{b.tagline}</Sans> : null}
          <Actions items={[
            ...(b.tel ? [{ icon: 'phone' as const, label: 'Call', onPress: () => call(b.tel) }] : []),
            { icon: 'nav', label: 'Directions', onPress: place },
            ...(b.website ? [{ icon: 'globe' as const, label: 'Website', onPress: () => openWeb(b.website) }] : []),
            { icon: 'share', label: 'Share', onPress: () => share(b.name, b.url) },
          ]} />
          {b.offers.length ? (
            <DSec title="Local Offers">
              <View style={{ gap: 8 }}>
                {b.offers.map((o) => (
                  <Pressable key={o.id} onPress={() => go(offerPath(o))} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, backgroundColor: t.okTint }}>
                    <Icon name={o.subs ? 'lock' : 'tag'} size={20} color={t.ok} />
                    <View style={{ flex: 1 }}>
                      <Sans size={14.5} weight="b" color={t.ink}>{o.title}</Sans>
                      <Sans size={12} color={t.muted}>{[o.subs ? 'Subscribers' : null, o.ends].filter(Boolean).join(' · ')}</Sans>
                    </View>
                    <Sans size={12.5} weight="b" color={t.ok}>View offer</Sans>
                  </Pressable>
                ))}
              </View>
            </DSec>
          ) : null}
          {happenings.length ? <DSec title="Events and classes" /> : null}
        </DetailCard>
        {happenings.length ? <View style={{ backgroundColor: t.card }}><EventRows items={happenings} /></View> : null}
        <DetailCard flat>
          {b.about.length ? (
            <DSec title="About">
              {b.about.map((p, i) => <Sans key={i} size={15} color={t.text} style={{ lineHeight: 23, marginBottom: 10 }}>{p}</Sans>)}
            </DSec>
          ) : null}
          {b.images.length > 1 ? (
            <DSec title="Photos">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {b.images.map((u) => <Image key={u} source={{ uri: u }} style={{ width: 220, height: 150, borderRadius: 12, backgroundColor: t.soft }} contentFit="cover" />)}
              </ScrollView>
            </DSec>
          ) : null}
          {b.hours.length ? (
            <DSec title="Opening hours">
              {b.hours.map(([d, h], i) => {
                const today = i === b.todayIndex;
                return (
                  <View key={d + i} style={{ flexDirection: 'row', paddingVertical: 5 }}>
                    <Sans size={14} style={{ width: 70, fontFamily: today ? FONTS.sansBold : FONTS.sans }} color={today ? t.ink : t.muted}>{DAYS[i] ?? d}</Sans>
                    <Sans size={14} style={{ flex: 1, fontFamily: today ? FONTS.sansBold : FONTS.sans }} color={today ? t.ink : t.text}>{h}</Sans>
                  </View>
                );
              })}
              {b.hoursNote ? <Sans size={12.5} color={t.muted} style={{ marginTop: 6 }}>{b.hoursNote}</Sans> : null}
            </DSec>
          ) : null}
          <DSec title="Find us">
            {b.lat && b.lng ? (
              <Pressable onPress={place} accessibilityRole="button" accessibilityLabel={`Directions to ${b.name}`} style={{ height: 170, borderRadius: 12, overflow: 'hidden', marginBottom: 12 }}>
                <PinMap still center={{ lat: b.lat, lng: b.lng }} markers={[{ id: b.slug, lat: b.lat, lng: b.lng, title: b.name, hot: true }]} />
              </Pressable>
            ) : null}
            {b.address ? <Sans size={14} color={t.text} style={{ marginBottom: 10 }}>{b.address}</Sans> : null}
            <Btn kind="line" icon="nav" label="Directions in Maps" block onPress={place} />
            {b.phone ? <Sans size={13} color={t.muted} style={{ marginTop: 10 }}>{b.phone}</Sans> : null}
          </DSec>
          {b.social.length ? (
            <DSec title="Follow">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {b.social.map((s) => <IconBtn key={s.url} name="globe" label={s.label} onPress={() => openWeb(s.url)} />)}
              </View>
            </DSec>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 18, paddingTop: 16 }}>
            <LinkText small label="Is this your business? Claim it free" onPress={() => go(`/claim?biz=${b.slug}`)} />
            <LinkText small label="Report a problem" onPress={() => go(`/report?listing=${encodeURIComponent(b.slug)}&name=${encodeURIComponent(b.name)}`)} />
          </View>
        </DetailCard>
        <HouseAd v={1} />
        <EndNote />
      </ScrollView>
      <CtaBar>
        {b.tel ? <Btn kind="line" icon="phone" label="Call" onPress={() => call(b.tel)} /> : null}
        <Btn kind="red" icon={b.website ? 'globe' : 'nav'} label={b.website ? 'Visit website' : 'Directions'} style={{ flex: 1 }} onPress={() => (b.website ? openWeb(b.website) : place())} />
      </CtaBar>
    </View>
  );
}
