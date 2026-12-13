export function createNarration(onStatus) {
  const speech = window.speechSynthesis;
  const supported = typeof speech?.speak === 'function' && typeof window.SpeechSynthesisUtterance === 'function';
  let current = null;
  let state = supported ? 'idle' : 'unavailable';
  let lastText = '';

  function update(next) {
    state = next;
    onStatus(state);
  }

  function stop() {
    if (!current) return;
    current = null;
    speech.cancel();
    update('idle');
  }

  function speak(text, rate, volume, language = 'en') {
    if (!text) return;
    lastText = text;
    if (!supported) { update('unavailable'); return; }
    stop();
    const utterance = new SpeechSynthesisUtterance(text);
    const prefix = language.toLowerCase().split('-')[0];
    const voices = speech.getVoices().filter((voice) => voice.lang.toLowerCase().split(/[-_]/)[0] === prefix);
    const voice = voices.find((entry) => entry.default && entry.localService)
      ?? voices.find((entry) => entry.localService) ?? voices.find((entry) => entry.default) ?? voices[0];
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? language;
    utterance.rate = rate;
    utterance.pitch = 0.9;
    utterance.volume = volume;
    utterance.onstart = () => { if (current === utterance) update('speaking'); };
    const finish = (next) => {
      if (current !== utterance) return;
      current = null;
      update(next);
    };
    utterance.onend = () => finish('idle');
    utterance.onerror = () => finish('unavailable');
    current = utterance;
    update('starting');
    try {
      speech.speak(utterance);
    } catch {
      finish('unavailable');
    }
  }

  return { speak, stop, info: () => ({ supported, state, lastText }) };
}
