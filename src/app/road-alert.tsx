/**
 * Report a road alert (the Nearby map's "Report alert"): what's happening, where (the pin in the middle of the map;
 * move the map to move it) and an optional note. The Hub checks it before it shows (rules, then an AI check; the
 * team sees anything it isn't sure of) and the four checks are shown as they come back.
 */
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { type Bounds, HARROW, PinMap } from '@/components/pin-map';
import { Scroll } from '@/components/screen';
import { Bar, Btn, EndNote, Field, GroupH, Icon, Loading, Sans, Serif } from '@/components/ui';
import { data } from '@/data';
import { useAlerts } from '@/data/hooks';
import type { AlertSent } from '@/data/source';
import type { AlertType } from '@/data/types';
import { deviceId, useMyLocation } from '@/lib/nearby';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

const NOTE_MAX = 140;

export default function RoadAlert() {
  const t = useTheme();
  const qc = useQueryClient();
  const types = useAlerts().data?.types;
  const { loc, ask, busy: locating } = useMyLocation();
  const [type, setType] = useState('');
  const [where, setWhere] = useState('');
  const [note, setNote] = useState('');
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<AlertSent | null>(null);
  const [userFocus, setFocus] = useState<Bounds | null>(null);
  const lLat = loc?.lat, lLng = loc?.lng;
  const autoFocus = useMemo(() => (lLat != null && lLng != null ? { n: lLat + 0.002, s: lLat - 0.002, e: lLng + 0.003, w: lLng - 0.003 } : null), [lLat, lLng]);
  const chosen = types?.find((x) => x.key === type);

  const send = async () => {
    const at = pin ?? loc ?? HARROW;
    setSending(true);
    setSent({ ok: true, status: 'posted', message: '', errors: {}, checks: [], alert: null });   // the checking screen, while it's checked
    const r = await data.sendAlert({ type, lat: at.lat, lng: at.lng, where: where.trim(), note: note.trim(), device: await deviceId() });
    setSending(false);
    setSent(r);
    if (r.alert) void qc.invalidateQueries({ queryKey: ['alerts'] });
  };

  if (sent && chosen) return <Checking type={chosen} where={where} note={note} sending={sending} sent={sent} onEdit={() => setSent(null)} />;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Bar title="Report a road alert" />
      {!types ? <Loading /> : (
        <Scroll>
          <Sans size={13.5} color={t.muted} style={{ marginHorizontal: GUTTER, marginTop: 14 }}>Seen something on the roads? Tell other Harrow drivers. Reports are anonymous.</Sans>
          <GroupH>What’s happening?</GroupH>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: GUTTER }}>
            {types.map((x) => {
              const on = x.key === type;
              return (
                <Pressable key={x.key} onPress={() => setType(x.key)} accessibilityRole="radio" accessibilityState={{ selected: on }}
                  style={{ width: '48.6%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, borderWidth: 1.5, borderColor: on ? x.color : t.line, backgroundColor: on ? t.soft : t.card }}>
                  <View style={{ width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: x.color }}><Icon name={x.icon} size={17} color="#fff" /></View>
                  <Sans size={13} weight={on ? 'b' : 's'} style={{ flex: 1 }} lines={2}>{x.label}</Sans>
                </Pressable>
              );
            })}
          </View>
          <GroupH>Where?</GroupH>
          <View style={{ height: 230, marginHorizontal: GUTTER, borderRadius: 14, overflow: 'hidden' }}>
            <PinMap markers={[]} center={loc ?? HARROW} zoom={loc ? 'street' : 'area'} me={loc} focus={userFocus ?? autoFocus}
              onBounds={(b) => setPin({ lat: (b.n + b.s) / 2, lng: (b.e + b.w) / 2 })} />
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ marginTop: -34, alignItems: 'center' }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: chosen?.color ?? t.red, borderWidth: 2, borderColor: '#fff' }}>
                  <Icon name={chosen?.icon ?? 'flag'} size={17} color="#fff" />
                </View>
                <View style={{ width: 3, height: 12, backgroundColor: chosen?.color ?? t.red }} />
              </View>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: GUTTER, marginTop: 8, marginBottom: 14 }}>
            <Icon name="pin" size={16} color={t.muted} />
            <Sans size={12.5} color={t.muted} style={{ flex: 1 }}>{loc ? 'From your location. Move the map to put the pin where it’s happening.' : 'Move the map to put the pin where it’s happening.'}</Sans>
            {!loc ? (
              <Pressable onPress={async () => { const p = await ask(); if (p) setFocus({ n: p.lat + 0.002, s: p.lat - 0.002, e: p.lng + 0.003, w: p.lng - 0.003 }); }} disabled={locating} hitSlop={6}>
                <Sans size={12.5} weight="b" color={t.red}>{locating ? 'Finding you…' : 'Use my location'}</Sans>
              </Pressable>
            ) : null}
          </View>
          <Field label="Street or landmark (optional)" value={where} onChangeText={setWhere} maxLength={80} placeholder="e.g. Station Road, by College Road" />
          <Field label="Anything to add? (optional)" value={note} onChangeText={setNote} maxLength={NOTE_MAX} multiline placeholder="e.g. Two cars, left lane blocked" style={{ marginBottom: 4 }} />
          <Sans size={11.5} color={t.faint} style={{ marginHorizontal: GUTTER, textAlign: 'right', marginBottom: 12 }}>{`${note.length}/${NOTE_MAX}`}</Sans>
          <View style={{ paddingHorizontal: GUTTER }}>
            <Btn kind="red" block label={type ? 'Post alert' : 'Choose what’s happening'} disabled={!type} onPress={send} />
            <Sans size={11.5} color={t.muted} style={{ marginTop: 10 }}>An AI check looks for bad language, personal details and number plates, and checks it’s a real road alert, before it goes on the map. Alerts show for 2 hours. Our team can remove any alert.</Sans>
          </View>
          <EndNote />
        </Scroll>
      )}
    </View>
  );
}

const LABELS = ['No bad language', 'No personal details or number plates', 'Looks like a real road alert', 'Not already on the map nearby'];

/** The four checks, shown one after another as they come back, then what happened. */
function Checking({ type, where, note, sending, sent, onEdit }: { type: AlertType; where: string; note: string; sending: boolean; sent: AlertSent; onEdit: () => void }) {
  const t = useTheme();
  const [shown, setShown] = useState(0);
  const checks = sent.checks.length ? sent.checks : LABELS.map((label) => ({ label, ok: true as boolean | null }));
  const stopAt = checks.findIndex((c) => c.ok !== true);   // the check that stopped it (or held it), -1 if none
  const last = stopAt >= 0 ? stopAt : checks.length - 1;
  useEffect(() => {
    if (sending || sent.status === 'error') return;
    let i = 0;
    const timer = setInterval(() => { i += 1; setShown(i); if (i > last) clearInterval(timer); }, 450);
    return () => clearInterval(timer);
  }, [sending, sent.status, last]);
  const done = !sending && (sent.status === 'error' || shown > last);
  const goMap = () => router.navigate((sent.alert ? `/nearby?alert=${sent.alert.id}` : '/nearby') as never);   // a tab: typed routes list it once the dev server has run
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Bar title="Checking your alert" back={done} />
      <Scroll>
        <View style={{ alignItems: 'center', paddingTop: 26, paddingHorizontal: GUTTER }}>
          <View style={{ width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: type.color }}><Icon name={type.icon} size={28} color="#fff" /></View>
          <Serif size={21} style={{ marginTop: 14, marginBottom: 4 }}>{type.label}</Serif>
          {where ? <Sans size={13.5} color={t.muted} style={{ textAlign: 'center' }}>{where}</Sans> : null}
          {note ? <Sans size={13.5} color={t.muted} style={{ textAlign: 'center' }}>{`“${note}”`}</Sans> : null}
        </View>
        {sent.status !== 'error' ? (
          <View style={{ marginHorizontal: GUTTER, marginTop: 20, borderRadius: 14, backgroundColor: t.card, paddingVertical: 4 }}>
            {checks.map((c, i) => {
              const state = sending || i >= shown ? 'wait' : c.ok === true ? 'ok' : c.ok === null ? 'warn' : 'no';
              if (i > last && !sending) return null;
              return (
                <View key={c.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: state === 'ok' ? t.ok : state === 'no' ? t.red : state === 'warn' ? '#E0A53A' : t.soft }}>
                    {state === 'wait' ? <ActivityIndicator size="small" color={t.faint} /> : <Icon name={state === 'ok' ? 'check' : state === 'no' ? 'close' : 'info'} size={14} color="#fff" stroke={2.6} />}
                  </View>
                  <Sans size={14} weight="s" color={state === 'wait' ? t.muted : t.ink}>{c.label}</Sans>
                </View>
              );
            })}
          </View>
        ) : null}
        {done ? (
          <View style={{ marginHorizontal: GUTTER, marginTop: 18, padding: 18, borderRadius: 14, backgroundColor: t.card, alignItems: 'center', gap: 8 }}>
            {sent.status === 'posted' || sent.status === 'duplicate' ? (
              <>
                <Icon name="check" size={30} color={t.ok} />
                <Sans size={16} weight="b">{sent.status === 'posted' ? 'Your alert is on the map' : 'Already on the map'}</Sans>
                <Sans size={13.5} color={t.muted} style={{ textAlign: 'center' }}>{sent.status === 'posted' ? 'Thanks for telling Harrow. It shows for 2 hours, longer if other drivers confirm it.' : sent.message}</Sans>
                <Btn kind="red" block label="See it on the map" style={{ marginTop: 6, alignSelf: 'stretch' }} onPress={goMap} />
              </>
            ) : sent.status === 'review' ? (
              <>
                <Icon name="info" size={30} color="#E0A53A" />
                <Sans size={16} weight="b">Sent to our team</Sans>
                <Sans size={13.5} color={t.muted} style={{ textAlign: 'center' }}>{sent.message}</Sans>
                <Btn kind="dark" block label="Back to the map" style={{ marginTop: 6, alignSelf: 'stretch' }} onPress={goMap} />
              </>
            ) : (
              <>
                <Icon name="close" size={30} color={t.red} />
                <Sans size={16} weight="b">{sent.status === 'error' ? 'That didn’t send' : 'We couldn’t post this'}</Sans>
                <Sans size={13.5} color={t.muted} style={{ textAlign: 'center' }}>{sent.status === 'error' && Object.values(sent.errors).length ? Object.values(sent.errors).join(' ') : sent.message}</Sans>
                <Btn kind="red" block label={sent.status === 'error' ? 'Try again' : 'Edit your alert'} style={{ marginTop: 6, alignSelf: 'stretch' }} onPress={onEdit} />
              </>
            )}
          </View>
        ) : null}
        <EndNote />
      </Scroll>
    </View>
  );
}
