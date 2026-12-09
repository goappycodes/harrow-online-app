/** Send us a story: email the newsroom (with photos from the mail app) or use the website's contact form. */
import React from 'react';
import { View } from 'react-native';

import { Lead, Scroll } from '@/components/screen';
import { Bar, Cell, Cells, EndNote } from '@/components/ui';
import { useConfig } from '@/data/hooks';
import { email, openWeb } from '@/lib/actions';
import { useTheme } from '@/theme/theme';

export default function Tip() {
  const t = useTheme();
  const { data: config } = useConfig();
  const newsroom = config?.contact?.newsroom ?? 'news@harrowonline.org';
  return (
    <View style={{ flex: 1 }}>
      <Bar title="Send us a story" />
      <Scroll>
        <Lead title="Seen something in Harrow?" text="Tell the newsroom. Send photos, video or information to the same address the website uses. We read everything." />
        <View style={{ height: 12 }} />
        <Cells>
          <Cell icon="mail" color={t.red} title="Email the newsroom" sub={newsroom} onPress={() => email(newsroom, 'Story tip from the Harrow Online app')} external />
          {config?.contact?.form ? <Cell icon="info" color="#6B6B6B" title="Contact us" sub="The form on harrowonline.org" onPress={() => openWeb(config.contact.form)} external /> : null}
        </Cells>
        <EndNote>Tell us if you’d like your name kept out of the story.</EndNote>
      </Scroll>
    </View>
  );
}
