(() => {
  // Resonances and short debris bursts give each material its own sound.
  // A resonance is [frequency, end frequency, peak, duration, delay].
  // A burst is [filter frequency, Q, peak, duration, delay].
  const materials = {
    tree: {
      body: [[180, 95, .32, .145, 0], [430, 300, .24, .093, .003], [790, 560, .10, .045, .006]],
      debris: [[2100, .8, .85, .055, 0], [1250, .65, .52, .14, .016], [3100, .8, .31, .07, .071]]
    },
    rock: {
      body: [[126, 60, .51, .19, 0], [490, 355, .20, .053, .002], [920, 665, .09, .04, .003]],
      debris: [[1300, .7, .76, .060, 0], [3700, .8, .57, .049, .019], [2450, 1, .28, .054, .075]]
    },
    crystal: {
      body: [[460, 390, .16, .061, 0], [1690, 1510, .18, .105, .008], [2870, 2600, .085, .15, .023]],
      debris: [[2800, 1.1, .89, .062, 0], [5300, .85, .67, .12, .01], [4450, .8, .44, .085, .056]]
    },
    log: {
      body: [[220, 117, .33, .13, 0], [570, 400, .24, .10, .004]],
      debris: [[1750, .9, .76, .064, 0], [1050, .65, .31, .09, .035]]
    },
    snowman: {
      body: [[137, 71, .24, .12, 0], [360, 220, .13, .061, .003]],
      debris: [[650, .65, .88, .16, 0], [2100, .65, .53, .19, .019]]
    },
    snow: {body: [[210, 105, .21, .08, 0]], debris: [[1450, .68, .80, .12, 0]]},
    freeze: {
      body: [[660, 440, .18, .15, .002], [1360, 1130, .12, .19, .02]],
      debris: [[3050, 1.2, .65, .12, 0], [5200, 1.6, .44, .19, .03]]
    },
    ram: {
      body: [[148, 69, .44, .15, 0], [390, 235, .17, .065, .003]],
      debris: [[1000, .68, .68, .115, .012]]
    },
    shield: {
      body: [[420, 335, .24, .095, 0], [1120, 860, .17, .13, .008]],
      debris: [[2450, .9, .65, .11, 0]]
    }
  };

  window.createTubinImpactAudio = (context, destination, noise) => {
    const body = context.createGain();
    body.gain.value = .84;
    body.connect(destination);
    const debris = context.createGain();
    debris.gain.value = .82;
    debris.connect(destination);

    function envelope(destination, time, level, duration, attack) {
      const gain = context.createGain();
      gain.gain.setValueAtTime(.0001, time);
      gain.gain.exponentialRampToValueAtTime(level, time + attack);
      gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
      gain.connect(destination);
      return gain;
    }

    return (kind, strength) => {
      const material = materials[kind] ?? materials.snow;
      const energy = Math.min(1.45, Math.max(.28, strength));
      const volume = .30 + .70 * Math.pow(energy, .79);
      const variation = (.95 + .1 * Math.random()) * (.9 + .12 * energy);
      const now = context.currentTime;
      for (const [frequency, end, level, length, delay] of material.body) {
        const time = now + delay;
        const duration = length * (.87 + .15 * energy);
        const source = context.createOscillator();
        source.frequency.setValueAtTime(frequency * variation, time);
        source.frequency.exponentialRampToValueAtTime(end * variation, time + duration);
        source.connect(envelope(body, time, level * volume, duration, .004));
        source.start(time);
        source.stop(time + duration + .01);
      }
      for (const [frequency, q, level, length, delay] of material.debris) {
        const time = now + delay;
        const duration = length * (.85 + .21 * energy);
        const source = context.createBufferSource();
        source.buffer = noise;
        const filter = context.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.value = q;
        filter.frequency.setValueAtTime(frequency * variation, time);
        filter.frequency.exponentialRampToValueAtTime(frequency * variation * .63, time + duration);
        source.connect(filter).connect(envelope(debris, time, level * volume, duration, .003));
        source.start(time, Math.random() * 3, duration + .01);
      }
    };
  };
})();
