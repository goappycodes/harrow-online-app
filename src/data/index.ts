/**
 * The data source screens use: the live WordPress APIs (src/api/live.ts), or the prototype's sample content when
 * EXPO_PUBLIC_DATA=sample (for working on screens offline).
 */
import { live } from '@/api/live';
import { sample } from './sample';
import type { DataSource } from './source';

export const data: DataSource = process.env.EXPO_PUBLIC_DATA === 'sample' ? sample : live;
export * from './source';
export * from './types';
