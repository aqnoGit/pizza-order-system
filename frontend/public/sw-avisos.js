// Service worker dos avisos (Web Push): mostra a notificação mesmo com o celular bloqueado
// ou o navegador em segundo plano.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()));

self.addEventListener('push', (evento) => {
  let aviso = {};
  try {
    aviso = evento.data ? evento.data.json() : {};
  } catch {
    aviso = { titulo: evento.data ? evento.data.text() : '' };
  }
  const titulo = aviso.titulo || 'Pede Pizza';
  evento.waitUntil(
    telaAbertaNaFrente().then((aberta) => {
      // Com o app aberto na frente, o próprio app já toca o alerta e mostra o popup.
      if (aberta) {
        return undefined;
      }
      return self.registration.showNotification(titulo, {
        body: aviso.corpo || '',
        icon: '/icones/icone-192.png',
        badge: '/icones/icone-badge.png',
        tag: aviso.etiqueta || undefined,
        renotify: true,
        requireInteraction: true,
        vibrate: [400, 150, 400, 150, 400],
        data: { url: aviso.url || '/' },
      });
    }),
  );
});

// O Safari exige uma notificação para cada push; nos outros dá para pular quando a tela está aberta.
function telaAbertaNaFrente() {
  const agente = self.navigator.userAgent;
  const apple = /iPhone|iPad|iPod/.test(agente) || (/Safari/.test(agente) && !/Chrome|Chromium|Edg|Android/.test(agente));
  if (apple) {
    return Promise.resolve(false);
  }
  return self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((janelas) => janelas.some((janela) => janela.focused && janela.visibilityState === 'visible'));
}

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const url = new URL((evento.notification.data && evento.notification.data.url) || '/', self.location.origin).href;
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      const aberta = janelas.find((janela) => janela.url.startsWith(url));
      if (aberta) {
        return aberta.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
