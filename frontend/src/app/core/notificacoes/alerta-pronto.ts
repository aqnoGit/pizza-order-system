let contexto: AudioContext | null = null;

function obterContexto(): AudioContext | null {
  if (!contexto) {
    try {
      contexto = new AudioContext();
    } catch {
      return null;
    }
  }
  if (contexto.state === 'suspended') {
    void contexto.resume();
  }
  return contexto;
}

function destravar(): void {
  const audio = obterContexto();
  if (!audio) {
    return;
  }
  const silencio = audio.createBufferSource();
  silencio.buffer = audio.createBuffer(1, 1, 22050);
  silencio.connect(audio.destination);
  silencio.start(0);
}

export function liberarAlertaPronto(): void {
  for (const evento of ['pointerdown', 'touchstart', 'keydown']) {
    document.addEventListener(evento, destravar, { capture: true, passive: true });
  }
}

export function tocarAlertaPronto(): void {
  tocarNotas([1046, 1046, 1046]);
}

export function tocarPagamentoNovo(): void {
  tocarNotas([659, 988, 659, 988]);
}

export function tocarPagamentoAtrasado(): void {
  tocarNotas([880, 587, 880, 587, 880, 587]);
}

function tocarNotas(frequencias: number[]): void {
  navigator.vibrate?.([400, 150, 400, 150, 400]);

  const audio = obterContexto();
  if (!audio) {
    return;
  }
  frequencias.forEach((frequencia, i) => {
    const oscilador = audio.createOscillator();
    const volume = audio.createGain();
    const inicio = audio.currentTime + 0.05 + i * 0.35;
    oscilador.type = 'sine';
    oscilador.frequency.value = frequencia;
    volume.gain.setValueAtTime(0.0001, inicio);
    volume.gain.exponentialRampToValueAtTime(0.8, inicio + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.25);
    oscilador.connect(volume).connect(audio.destination);
    oscilador.start(inicio);
    oscilador.stop(inicio + 0.3);
  });
}
