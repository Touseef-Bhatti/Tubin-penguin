(() => {
  let sdk;
  let playing = false;

  function signal(event) {
    try {
      Promise.resolve(sdk[event]()).catch(() => {});
    } catch {
      // An SDK event must not interrupt the game.
    }
  }

  window.tubinPlatform = {
    get canReward() { return Boolean(sdk); },
    async init() {
      const candidate = window.PokiSDK;
      if (!candidate) return;
      let timeout;
      try {
        const ready = await Promise.race([
          Promise.resolve(candidate.init()).then(() => true),
          new Promise(resolve => { timeout = setTimeout(() => resolve(false), 4000); })
        ]);
        if (ready) sdk = candidate;
      } catch {
        // Keep the game playable if the SDK is blocked or unavailable.
      } finally {
        clearTimeout(timeout);
      }
    },
    loaded() { if (sdk) signal("gameLoadingFinished"); },
    play() {
      if (!sdk || playing) return;
      playing = true;
      signal("gameplayStart");
    },
    stop() {
      if (!sdk || !playing) return;
      playing = false;
      signal("gameplayStop");
    },
    async adBreak() {
      if (!sdk) return;
      try {
        await sdk.commercialBreak();
      } catch {
        // Continue playing when an ad cannot be shown.
      }
    },
    async reward() {
      if (!sdk) return false;
      try {
        return (await sdk.rewardedBreak()) === true;
      } catch {
        return false;
      }
    }
  };
})();
