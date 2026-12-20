import './player.css';
import { BRAND } from '../brand';
import type { GameProject } from '../format/types';
import { migrate } from '../format/migrate';
import { startAds, type Ads } from '../runtime/ads';
import { loadFonts } from '../runtime/fonts';
import { Game } from '../runtime/Game';
import { buildExample } from '../templates';
import { dispatchReplayInput, stateHash, boundedState } from '../runtime/replay';
import { startRecordingPlayer } from './recorder';

declare global {
  interface Window {
    /** Set by the export server (and by tests) to play a game other than a built-in starter. */
    __GAME_PROJECT__?: GameProject;
    /** Set to false by the export server for games that should not carry the "Made with" note. */
    __WATERMARK__?: boolean;
    /** false keeps every effect however slow the game runs. */
    __LIGHTEN__?: boolean;
    /** false keeps the design's shape, with strips beside it, on a screen of another shape (the tests use this). */
    __FILL__?: boolean;
    /** Official laboratory only: create at frame zero without running the ticker. */
    __BAZISAZ_MANUAL_CLOCK__?: boolean;
    __game?: Game;
    /** Laboratory and replay only (M3.C): the gameplay seed and the settings a recording was made with. */
    __BAZISAZ_PLAY_OPTIONS__?: { seed?: number; deterministic?: boolean; reducedMotion?: boolean; startValues?: Record<string, number | string>; noTutorials?: boolean };
    /** M3.C: the input dispatcher and state hash the laboratory, recorder and replay share. */
    __bazisazReplay?: { dispatch: typeof dispatchReplayInput; stateHash: typeof stateHash; boundedState: typeof boundedState };
    /** The game being played, so tests can hand an example to the editor. */
    __project?: GameProject;
  }
}

async function main(): Promise<void> {
  const mount = document.getElementById('game')!;
  try {
    await loadFonts();
    // With no game supplied, an example plays; ?template=catch picks which, for development and tests.
    const example = new URLSearchParams(location.search).get('template') ?? 'runner';
    // A game saved by an older Bazisaz is made current first (src/format/migrate.ts).
    const project = migrate(window.__GAME_PROJECT__ ?? buildExample(example));
    window.__project = project;
    document.title = project.meta.name;

    // The game starts at once; ads join when (and if) they finish loading.
    let ads: Ads = { showInterstitial: () => {}, showRewarded: () => Promise.resolve(false) };
    window.__bazisazReplay = { dispatch: dispatchReplayInput, stateHash, boundedState };
    const play = window.__BAZISAZ_PLAY_OPTIONS__ ?? {};
    const base = {
      fill: window.__FILL__ !== false,
      onShowAd: () => ads.showInterstitial(),
      onShowRewardedAd: () => ads.showRewarded(),
    };
    // A recording-enabled export (M3.C) asks first, then records; an ordinary export never does.
    if (window.__BAZISAZ_RECORDER__ === true && window.__BAZISAZ_MANUAL_CLOCK__ !== true) window.__game = await startRecordingPlayer(project, mount, { ...base, lighten: window.__LIGHTEN__ !== false });
    else window.__game = await Game.create(project, mount, {
      manualClock: window.__BAZISAZ_MANUAL_CLOCK__ === true,
      ...(typeof play.seed === 'number' ? { seed: play.seed } : {}),
      ...(play.deterministic ? { deterministic: true } : {}),
      ...(typeof play.reducedMotion === 'boolean' ? { reducedMotion: play.reducedMotion } : {}),
      ...(play.startValues && typeof play.startValues === 'object' ? { startValues: play.startValues } : {}),
      ...(play.noTutorials === true ? { noTutorials: true } : {}),
      // The tests turn this off: headless Chrome is slow, and they check the full look.
      lighten: window.__LIGHTEN__ !== false,
      // A phone taller or wider than the game is filled to its edges, with no strips.
      fill: window.__FILL__ !== false,
      onShowAd: () => ads.showInterstitial(),
      onShowRewardedAd: () => ads.showRewarded(),
    });
    void startAds(project.ads).then((started) => (ads = started));
    // Playtest marks (flagship Phase G): leaving the game is one; they are kept on the phone when it goes.
    addEventListener('pagehide', () => {
      // Look up the current owner at dispatch time: this page hook must not retain a torn-down Game.
      const game = window.__game;
      if (!game) return;
      game.markPlaytest('quit');
      try {
        localStorage.setItem(`playtest:${project.app.appId}`, JSON.stringify(game.playtest.slice(-300)));
      } catch {
        // No storage here; the marks were for this visit only.
      }
    });

    if (window.__GAME_PROJECT__ && window.__WATERMARK__ !== false) showWatermark();
  } catch (error) {
    const box = document.createElement('div');
    box.className = 'load-error';
    box.dir = 'auto';
    box.textContent = error instanceof Error ? error.message : String(error);
    mount.replaceChildren(box);
  }
}

/** A small note in the corner for the first seconds of an exported game. */
function showWatermark(): void {
  const note = document.createElement('div');
  note.className = 'watermark';
  note.textContent = `Made with ${BRAND.en}`;
  document.body.appendChild(note);
  setTimeout(() => note.remove(), 5000);
  // Gone at the first touch too, so that it never sits over the game's own buttons.
  window.addEventListener('pointerdown', () => note.remove(), { once: true });
}

void main();
