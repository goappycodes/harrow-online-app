/** Advertise: what's on offer, and a link to harrowonline.org/advertise/. */
import React from 'react';
import { View } from 'react-native';

import { Lead, Scroll } from '@/components/screen';
import type { IconName } from '@/components/icons';
import { Bar, Btn, Cell, Cells, EndNote, GroupH } from '@/components/ui';
import { openWeb } from '@/lib/actions';
import { GUTTER } from '@/theme/tokens';

const SLOTS: [string, string, IconName][] = [
  ['Website and app display', 'Banners and MPUs across harrowonline.org and the app', 'grid'],
  ['Sponsored stories', 'Styled like a story, labelled Sponsored', 'list'],
  ['“Presented by”', 'The Daily News newsletter sponsor', 'megaphone'],
  ['Business of the Week', 'Front page and newsletter', 'star'],
];

export default function Advertise() {
  return (
    <View style={{ flex: 1 }}>
      <Bar title="Advertise" />
      <Scroll>
        <Lead title="Reach Harrow where it reads" text="Website, newsletter and app, booked together." />
        <GroupH>Ways to advertise</GroupH>
        <Cells>{SLOTS.map(([title, sub, icon]) => <Cell key={title} icon={icon} color="#141414" title={title} sub={sub} />)}</Cells>
        <View style={{ paddingHorizontal: GUTTER, paddingTop: 20 }}>
          <Btn kind="red" block label="Get in touch" onPress={() => openWeb('https://harrowonline.org/advertise/')} />
        </View>
        <EndNote />
      </Scroll>
    </View>
  );
}
