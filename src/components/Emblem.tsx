import React from 'react';
import { Image } from 'expo-image';

const SRC = require('../../assets/brand/emblem.png');
/** Emblème Ciné Saga (triangle CS + pellicule) utilisé devant le nom de marque */
export function Emblem({ size = 30 }: { size?: number }) {
  return <Image source={SRC} style={{ width: size * 1.3, height: size }} contentFit="contain" />;
}
