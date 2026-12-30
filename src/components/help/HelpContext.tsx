import { createContext, useContext } from 'react';

/** The help that sits around every page: the quick start, the guide and the backup sheet. App owns them. */
export interface Help {
  openQuickStart: () => void;
  /** '' = the list of chapters */
  openGuide: (chapter?: string) => void;
  openBackup: () => void;
  quickStartSeen: boolean;
  dismissQuickStart: () => void;
}

export const HelpContext = createContext<Help>({
  openQuickStart: () => {},
  openGuide: () => {},
  openBackup: () => {},
  quickStartSeen: true,
  dismissQuickStart: () => {},
});

export const useHelp = () => useContext(HelpContext);
