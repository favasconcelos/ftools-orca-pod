import { atom } from 'orca';

import type { Snapshot } from '@/shared/protocol';

import type { Filter } from './filters';

export const snapshotAtom = atom<Snapshot | null>(null);

export const failureAtom = atom<string | null>(null);

/** Persisted so the panel reopens on the tab the person left it on. */
export const filterAtom = atom<Filter>('filter', 'all', { persist: 'plugin' });
