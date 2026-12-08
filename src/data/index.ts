/**
 * The data source screens use. Sample content for now (the static UI build); the live WordPress APIs are wired in
 * src/api/live.ts.
 */
import { sample } from './sample';
import type { DataSource } from './source';

export const data: DataSource = sample;
export * from './source';
export * from './types';
