/** Toca um aviso curto e vibra o celular quando um pedido fica pronto para o garçom levar. */
export function tocarAlertaPronto(): void {
  navigator.vibrate?.([300, 150, 300]);

  let contexto: AudioContext;
  try {
    contexto = new AudioContext();
  } catch {
    return;
  }
  for (let i = 0; i < 3; i++) {
    const oscilador = contexto.createOscillator();
    const volume = contexto.createGain();
    const inicio = contexto.currentTime + i * 0.35;
    oscilador.type = 'sine';
    oscilador.frequency.value = 1046;
    volume.gain.setValueAtTime(0.0001, inicio);
    volume.gain.exponentialRampToValueAtTime(0.5, inicio + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.25);
    oscilador.connect(volume).connect(contexto.destination);
    oscilador.start(inicio);
    oscilador.stop(inicio + 0.3);
  }
  setTimeout(() => void contexto.close(), 1500);
}
