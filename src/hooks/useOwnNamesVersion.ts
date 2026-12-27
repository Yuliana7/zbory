import { useSyncExternalStore } from 'react';
import { onOwnNamesChange, ownNamesVersion } from '../utils/ownName';

/** Changes whenever the user's own names change: a dependency for anything worked out from donor names. */
export const useOwnNamesVersion = () => useSyncExternalStore(onOwnNamesChange, ownNamesVersion, ownNamesVersion);
