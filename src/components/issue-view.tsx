/**
 * A newsletter issue's web page (from Beehiiv, as it went out by email), on phones: a WebView. Links open in the
 * in-app browser rather than inside the issue. The web build uses issue-view.web.tsx (an iframe).
 */
import React from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';

import { openWeb } from '@/lib/actions';
import { useTheme } from '@/theme/theme';

export function IssueView({ html, url, style }: { html: string; url: string; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <WebView
      style={[{ flex: 1, backgroundColor: t.bg }, style]}
      originWhitelist={['*']}
      source={{ html, baseUrl: url || 'https://harrowonlinenewsletter.beehiiv.com/' }}
      setSupportMultipleWindows={false}
      onShouldStartLoadWithRequest={(req) => {
        if (!req.isTopFrame || req.url.startsWith('about:') || req.url.startsWith('data:') || req.url === url) return true;
        if (/^https?:/i.test(req.url)) void openWeb(req.url);
        return false;
      }}
    />
  );
}
