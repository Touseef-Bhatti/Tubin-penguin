(() => {
  let sdk;
  let playing = false;

  function signal(event) {
    try {
      sdk?.game[event]();
    } catch {
      // The game can continue if the SDK cannot report an event.
    }
  }

  async function initialize() {
    const candidate = window.CrazyGames?.SDK;
    if (!candidate) return;
    try {
      await candidate.init();
      if (["local", "crazygames"].includes(candidate.environment)) {
        sdk = candidate;
        signal("loadingStart");
      }
    } catch {
      // Local progress stays available if the SDK fails.
    }
  }

  const ready = initialize();
  window.tubinPlatform = {
    canReward: false,
    init: () => ready,
    loaded() { signal("loadingStop"); },
    play() {
      if (playing) return;
      playing = true;
      signal("gameplayStart");
    },
    stop() {
      if (!playing) return;
      playing = false;
      signal("gameplayStop");
    },
    getItem(key) { return sdk?.data.getItem(key) ?? null; },
    setItem(key, value) { sdk?.data.setItem(key, value); }
  };
})();
