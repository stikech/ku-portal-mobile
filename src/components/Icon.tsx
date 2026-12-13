import React from 'react';
import { SvgXml } from 'react-native-svg';
import { ICON_PATHS } from './iconPaths';

export function Icon({
  name,
  size = 22,
  color = '#17202b',
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  const inner = ICON_PATHS[name] || ICON_PATHS.star;
  // Replace currentColor with explicit color for reliable rendering across Android/iOS react-native-svg
  const safeColor = color || '#17202b';
  const coloredInner = inner.replace(/currentColor/g, safeColor);
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${safeColor}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${coloredInner}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}
