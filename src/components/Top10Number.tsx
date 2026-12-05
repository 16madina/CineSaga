import React from 'react';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { fonts } from '../theme';

/** Grand chiffre en « verre champagne » : remplissage translucide + contour doré lumineux + ombre de profondeur */
export function Top10Number({ n, height }: { n: number; height: number }) {
  const label = String(n);
  const width = height * (label.length > 1 ? 0.95 : 0.6);
  const fs = height * 1.02;
  const id = `g${n}`;
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={`${id}f`} x1="0" y1="0" x2="0.4" y2="1">
          <Stop offset="0" stopColor="#F5E2BC" stopOpacity="0.8" />
          <Stop offset="0.5" stopColor="#D9B77C" stopOpacity="0.45" />
          <Stop offset="1" stopColor="#8E6A33" stopOpacity="0.15" />
        </LinearGradient>
        <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0" stopColor="#FFF1D2" stopOpacity="0.95" />
          <Stop offset="0.6" stopColor="#D9B77C" stopOpacity="0.55" />
          <Stop offset="1" stopColor="#D9B77C" stopOpacity="0.1" />
        </LinearGradient>
      </Defs>
      {/* ombre portée (profondeur) */}
      <SvgText x={width / 2 + 4} y={height * 0.9 + 5} fontSize={fs} fontFamily={fonts.display} textAnchor="middle" fill="#000" fillOpacity={0.45}>{label}</SvgText>
      {/* corps en verre + contour */}
      <SvgText x={width / 2} y={height * 0.9} fontSize={fs} fontFamily={fonts.display} textAnchor="middle" fill={`url(#${id}f)`} stroke={`url(#${id}s)`} strokeWidth={1.4}>{label}</SvgText>
    </Svg>
  );
}
