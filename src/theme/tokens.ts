/**
 * Brand tokens. Same values as the UI prototype (site/app/app.css), which match harrowonline.org and the Hub.
 */
export type Palette = {
  red: string; redDark: string; redTint: string;
  ink: string; text: string; muted: string; faint: string;
  line: string; line2: string;
  bg: string; card: string; soft: string; bar: string;
  ok: string; okTint: string; warn: string; warnTint: string; info: string; infoTint: string;
  gold: string; goldTint: string; goldInk: string;
  dark: boolean;
};

export const light: Palette = {
  red: '#DF2028', redDark: '#B8161D', redTint: '#FDECED',
  ink: '#141414', text: '#2A2A2A', muted: '#6B6B6B', faint: '#9A9A9A',
  line: '#EAEAEA', line2: '#D9D9D9',
  bg: '#F4F4F2', card: '#FFFFFF', soft: '#F5F5F5', bar: 'rgba(255,255,255,0.94)',
  ok: '#1E7B3C', okTint: '#E7F4EC', warn: '#8A5A00', warnTint: '#FFF4DB', info: '#1F4E8C', infoTint: '#E8F0FA',
  gold: '#B8860B', goldTint: '#FFF1CC', goldInk: '#7A5600',
  dark: false,
};

export const dark: Palette = {
  red: '#FF3B42', redDark: '#E0262D', redTint: '#3A1517',
  ink: '#F4F4F4', text: '#E4E4E4', muted: '#A3A3A3', faint: '#7A7A7A',
  line: '#2A2A2A', line2: '#3A3A3A',
  bg: '#0E0E0E', card: '#1A1A1A', soft: '#232323', bar: 'rgba(20,20,20,0.94)',
  ok: '#5BD08A', okTint: '#12301E', warn: '#F2C063', warnTint: '#33280F', info: '#8DB6F0', infoTint: '#142338',
  gold: '#E8B84A', goldTint: '#3A2F10', goldInk: '#E8B84A',
  dark: true,
};

/** The article reader's sepia page. */
export const sepia: Palette = {
  ...light,
  card: '#F7F0E3', bg: '#F7F0E3', bar: 'rgba(247,240,227,0.94)', ink: '#2B2217', text: '#3B3023', muted: '#7A6B57',
  line: '#E3D8C4', line2: '#D6C9B0', soft: '#EDE3D1',
};

/** Placeholder artwork tones (gradient top-left -> bottom-right), for items without a photo. */
export const TONES: Record<string, [string, string]> = {
  red: ['#E8474D', '#9E1218'], blue: ['#3D72B8', '#183A68'], green: ['#3E9C62', '#155230'],
  amber: ['#E0A53A', '#9A5D0C'], plum: ['#8E5CAF', '#482763'], teal: ['#2F9EA0', '#145758'],
  ink: ['#4A4A4A', '#161616'], rose: ['#E07A8F', '#8E2E46'],
};
export type Tone = keyof typeof TONES;

export const FONTS = {
  serif: 'Merriweather_700Bold',
  serifX: 'Merriweather_800ExtraBold',
  serifBlack: 'Merriweather_900Black',
  serifRegular: 'Merriweather_400Regular',
  serifItalic: 'Merriweather_700Bold_Italic',
  sans: 'OpenSans_400Regular',
  sansMedium: 'OpenSans_500Medium',
  sansSemi: 'OpenSans_600SemiBold',
  sansBold: 'OpenSans_700Bold',
  sansXBold: 'OpenSans_800ExtraBold',
};

export const R = { sm: 8, md: 12, lg: 16, xl: 22 };
export const GUTTER = 16;

export const shadow = {
  shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2,
};
