interface MenuEntry {
  link?: string;
  /** Also active on the pages under its link, such as create and edit. */
  matchSubroutes?: boolean;
}

export const isMenuEntryActive = ({ link, matchSubroutes }: MenuEntry, path: string) =>
  path === link || (!!matchSubroutes && !!link && path.startsWith(`${link}/`));
