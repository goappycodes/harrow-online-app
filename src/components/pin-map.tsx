/**
 * A map with pins (phones): react-native-maps, so Apple Maps on iOS and Google Maps on Android. The web build uses
 * pin-map.web.tsx (OpenStreetMap through Leaflet, as the Hub website's business page does).
 *
 * Android builds need a Google Maps API key: android.config.googleMaps.apiKey in app.json (see README). Expo Go
 * works without one.
 */
import React, { useEffect, useRef } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';

import type { IconName } from '@/components/icons';
import { useTheme } from '@/theme/theme';

/** A pin. color and glyph (an icon name) draw it in that colour with that icon (web); phones show a pin in that colour. */
export type MapMarker = { id: string; lat: number; lng: number; title: string; hot?: boolean; color?: string; glyph?: IconName };
export type Bounds = { n: number; s: number; e: number; w: number };

/** All of Harrow. */
export const HARROW = { lat: 51.594, lng: -0.345 };

const regionOf = (c: { lat: number; lng: number }, d: number): Region => ({ latitude: c.lat, longitude: c.lng, latitudeDelta: d, longitudeDelta: d });
const boundsOf = (r: Region): Bounds => ({ n: r.latitude + r.latitudeDelta / 2, s: r.latitude - r.latitudeDelta / 2, e: r.longitude + r.longitudeDelta / 2, w: r.longitude - r.longitudeDelta / 2 });

export function PinMap({ markers, selected, onSelect, onBounds, center, still, focus, me, zoom, style }: {
  markers: MapMarker[];
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  /** The visible area, after every move (and once at the start). */
  onBounds?: (b: Bounds) => void;
  /** Start here, close in (one business); otherwise all of Harrow. */
  center?: { lat: number; lng: number } | null;
  /** A small map that can't be moved (the business page). */
  still?: boolean;
  /** Move to show this area (a new object each time it should move). */
  focus?: Bounds | null;
  /** Show "you are here" (the reader allowed their location). */
  me?: { lat: number; lng: number } | null;
  /** How close in to start at `center`: 'street' (default) or 'area' (a mile or so around). */
  zoom?: 'street' | 'area';
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const ref = useRef<MapView>(null);
  const start = center ? regionOf(center, zoom === 'area' ? 0.03 : 0.008) : regionOf(HARROW, 0.12);
  useEffect(() => {
    if (focus) ref.current?.fitToCoordinates([{ latitude: focus.n, longitude: focus.e }, { latitude: focus.s, longitude: focus.w }], { edgePadding: { top: 60, right: 40, bottom: 60, left: 40 }, animated: true });
  }, [focus]);
  return (
    <MapView
      ref={ref}
      style={[{ flex: 1 }, style]}
      initialRegion={start}
      onMapReady={() => onBounds?.(boundsOf(start))}
      onRegionChangeComplete={(r) => onBounds?.(boundsOf(r))}
      onPress={(e) => { if (e.nativeEvent.action !== 'marker-press') onSelect?.(null); }}
      scrollEnabled={!still}
      zoomEnabled={!still}
      rotateEnabled={false}
      pitchEnabled={false}
      liteMode={still}
      toolbarEnabled={false}
      showsPointsOfInterests={false}
      showsUserLocation={!!me}
    >
      {markers.map((m) => {
        const on = m.id === selected;
        return (
          <Marker key={m.id + (on ? ':on' : '')} identifier={m.id} coordinate={{ latitude: m.lat, longitude: m.lng }} title={still ? m.title : undefined}
            pinColor={m.color ?? (on || m.hot ? t.red : '#1F4E8C')} opacity={selected && !on ? 0.75 : 1} tracksViewChanges={false} onPress={() => onSelect?.(m.id)} />
        );
      })}
    </MapView>
  );
}
