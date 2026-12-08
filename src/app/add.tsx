/**
 * Add an event, offer or class. Listings go through the Hub account (signed in) so they can be checked and paid for;
 * this page sends people to the right Hub form. (In-app forms over POST hub/v1/submissions/{kind} are a next step.)
 */
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { go, Lead, Scroll } from '@/components/screen';
import { Bar, Btn, Cell, Cells, EndNote, GroupH } from '@/components/ui';
import { openWeb } from '@/lib/actions';
import { useStore } from '@/state/store';
import { GUTTER } from '@/theme/tokens';

const HUB = 'https://harrowonline.org/hub/';

export default function Add() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const { token } = useStore();
  const items = [
    { k: 'event', icon: 'calendar' as const, c: '#1F4E8C', title: 'Add an event', sub: '£15 per event, or included with Featured and Local Partner plans', url: HUB + 'account/events/' },
    { k: 'offer', icon: 'tag' as const, c: '#1E7B3C', title: 'Add an offer', sub: 'Local Offers come with a Featured plan', url: HUB + 'account/offers/' },
    { k: 'class', icon: 'clock' as const, c: '#8E5CAF', title: 'Add a class', sub: 'Weekly classes, on the Classes page', url: HUB + 'account/classes/' },
  ].sort((a, b) => (a.k === kind ? -1 : b.k === kind ? 1 : 0));
  return (
    <View style={{ flex: 1 }}>
      <Bar title="Add to the Hub" />
      <Scroll>
        <Lead title="Get it in front of Harrow" text="We check every event, offer and class before it goes live, usually within 2 working days. You’ll need a free Hub account." />
        {!token ? (
          <View style={{ paddingHorizontal: GUTTER, paddingTop: 10 }}>
            <Btn kind="dark" block icon="user" label="Sign in to your Hub account" onPress={() => go('/sign-in')} />
          </View>
        ) : null}
        <GroupH>What would you like to add?</GroupH>
        <Cells>{items.map((i) => <Cell key={i.k} icon={i.icon} color={i.c} title={i.title} sub={i.sub} onPress={() => openWeb(i.url)} external />)}</Cells>
        <EndNote>The forms open on harrowonline.org/hub</EndNote>
      </Scroll>
    </View>
  );
}
