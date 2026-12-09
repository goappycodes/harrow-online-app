/** A newsletter issue's web page (web build): an iframe; its links open in a new tab. Same props as issue-view.tsx. */
import React, { useMemo } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/theme';

export function IssueView({ html, style }: { html: string; url: string; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const doc = useMemo(() => (/<head[^>]*>/i.test(html) ? html.replace(/<head([^>]*)>/i, '<head$1><base target="_blank">') : `<base target="_blank">${html}`), [html]);
  return (
    <View style={[{ flex: 1, backgroundColor: t.bg }, style]}>
      <iframe srcDoc={doc} title="Newsletter issue" sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin" style={{ border: 0, width: '100%', height: '100%', background: '#fff' }} />
    </View>
  );
}
