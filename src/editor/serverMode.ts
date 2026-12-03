// The headless tools serve the standalone editor over HTTP, not the live editor's API server.
declare global {
  interface Window {
    __BAZISAZ_STANDALONE_EDITOR__?: boolean;
  }
}

/** True for the offline HTML editor and the private headless authoring editor. */
export function isStandaloneEditor(): boolean {
  return location.protocol === 'file:' || window.__BAZISAZ_STANDALONE_EDITOR__ === true;
}
