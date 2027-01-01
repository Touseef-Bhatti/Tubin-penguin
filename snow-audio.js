(() => {
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function makeNoise(context, grainy) {
    const buffer = context.createBuffer(1, Math.round(context.sampleRate * 4), context.sampleRate);
    const samples = buffer.getChannelData(0);
    let drift = 0;
    let grain = 0;
    for (let i = 0; i < samples.length; i++) {
      const white = Math.random() * 2 - 1;
      drift = .94 * drift + .06 * white;
      grain *= .92;
      if (grainy && Math.random() < .009) grain = .25 + Math.random() * .45;
      const taper = Math.min(1, i / 96, (samples.length - 1 - i) / 96);
      samples[i] = taper * (white * (.32 + grain) + drift * .6);
    }
    return buffer;
  }

  window.createTubinSnowAudio = (context, destination) => {
    const bus = context.createGain();
    bus.gain.value = 0;
    bus.connect(destination);
    const movement = context.createGain();
    movement.connect(bus);
    const snowNoise = makeNoise(context, true);
    const airNoise = makeNoise(context, false);
    const playImpact = window.createTubinImpactAudio(context, bus, snowNoise);

    function loop(buffer, frequency, q, offset) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = frequency;
      filter.Q.value = q;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(movement);
      source.start(context.currentTime, offset);
      return {source, filter, gain};
    }

    const powder = loop(snowNoise, 580, .65, 0);
    const edge = loop(snowNoise, 2000, .95, 1.16);
    const spray = loop(snowNoise, 3000, .6, 2.24);
    const wind = loop(airNoise, 430, .58, .7);
    const windDetail = loop(airNoise, 1260, .56, 1.72);
    let lastMotion = -Infinity;
    let wasMoving = false;

    function automate(layer, level, frequency, rate, time, fade) {
      layer.gain.gain.setTargetAtTime(level, time, fade);
      layer.filter.frequency.setTargetAtTime(frequency, time, .065);
      layer.source.playbackRate.setTargetAtTime(rate, time, .09);
    }

    function burst(buffer, time, frequency, endFrequency, q, duration, level, attack) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = q;
      filter.frequency.setValueAtTime(frequency, time);
      filter.frequency.exponentialRampToValueAtTime(endFrequency, time + duration);
      const gain = context.createGain();
      gain.gain.setValueAtTime(.0001, time);
      gain.gain.exponentialRampToValueAtTime(Math.max(.0002, level), time + attack);
      gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
      source.connect(filter).connect(gain).connect(bus);
      source.start(time, Math.random() * 3, duration + .01);
    }

    function dipGlide(time, level, hold) {
      const gain = movement.gain;
      gain.cancelScheduledValues(time);
      gain.setTargetAtTime(level, time, .009);
      gain.setTargetAtTime(1, time + hold, .055);
    }

    return {
      setEnabled(enabled) {
        bus.gain.setTargetAtTime(enabled ? 1 : 0, context.currentTime, .025);
        if (!enabled) this.glide(0, 0, false);
      },
      glide(speed, turn, grounded, airborne = false, height = 0) {
        const pace = clamp(speed / 50, 0, 1.5);
        const carve = clamp(Math.abs(turn) / 12, 0, 1);
        const contact = grounded ? Math.min(1, pace * 2.5) : 0;
        const moving = contact > 0 || airborne;
        const time = context.currentTime;
        if (time - lastMotion < 1 / 30 && moving === wasMoving) return;
        lastMotion = time;
        wasMoving = moving;
        const gust = 1 + .15 * Math.sin(time * 1.73) + .07 * Math.sin(time * 3.41 + 1);
        const airflow = moving ? Math.min(1, pace) * (.10 + .17 * pace + (airborne ? .14 : 0)) * gust : 0;
        automate(powder, contact * (.14 + pace * .27) * (1 - carve * .18),
          410 + pace * 590, .7 + pace * .65, time, .047);
        automate(edge, contact * (.035 + pace * .065 + Math.pow(carve, 1.45) * .30),
          1530 + pace * 660 + carve * 1450, .75 + pace * .48 + carve * .23, time, .043);
        automate(spray, contact * (.025 + .045 * pace + .19 * carve * pace),
          2450 + pace * 480 + carve * 950, .63 + pace * .56, time, .062);
        automate(wind, airflow * .86, 350 + pace * 400, .78 + pace * .31, time, .095);
        automate(windDetail, airflow * (.42 + Math.min(4, height) * .095),
          1020 + pace * 760 + Math.min(4, height) * 80, .84 + pace * .29, time, .09);
      },
      takeoff(speed, lift) {
        const pace = clamp(speed / 48, 0, 1.45);
        const force = clamp(lift / 20, .35, 1.35);
        const time = context.currentTime;
        burst(snowNoise, time, 930 + pace * 460, 520, .7, .082 + .036 * force, .13 + .17 * pace, .009);
        burst(airNoise, time + .015, 680, 1630 + force * 490, 1, .12 + .062 * force, .10 + .16 * force, .027);
      },
      spin(speed) {
        const pace = clamp(speed / 50, 0, 1.4);
        burst(airNoise, context.currentTime, 840, 1910 + pace * 310, .72, .18, .10 + .075 * pace, .035);
      },
      land(downwardSpeed, forwardSpeed) {
        const force = clamp(downwardSpeed / 28, .16, 1.4);
        const pace = clamp(forwardSpeed / 48, 0, 1.45);
        const time = context.currentTime;
        dipGlide(time, 1 - .4 * clamp(force, 0, 1), .044);
        burst(snowNoise, time, 210 + 105 * force, 115, .9, .085 + .08 * force, .13 + .49 * force, .005);
        burst(snowNoise, time + .008, 1650 + 690 * pace, 720, .7, .095 + .10 * force, .10 + .23 * force + .10 * pace, .011);
      },
      impact(kind, strength = 1) {
        const energy = clamp(strength, .19, 1.48);
        dipGlide(context.currentTime, .33 - .17 * Math.min(1, energy), .07 + .045 * energy);
        playImpact(kind, energy);
      }
    };
  };
})();
