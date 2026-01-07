const CACHE_NAME = 'biblia-offline-v5-dynamic';

// Arquivos essenciais que TEM que ter logo de cara
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './img/icon-192.png',
  './img/icon-512.png'
];

// 1. Instalação: Baixa o essencial imediatamente
self.addEventListener('install', (event) => {
  self.skipWaiting(); // Força o SW a ativar imediatamente
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Cache aberto: salvando arquivos essenciais');
      return cache.addAll(urlsToCache);
    })
  );
});

// 2. Requisições: Estratégia "Cache First, Network Fallback + Save"
self.addEventListener('fetch', (event) => {
  // Ignora requisições que não sejam GET (ex: POST para salvar dados) ou esquemas chrome-extension
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // Se achou no cache, retorna ele
      if (cachedResponse) {
        return cachedResponse;
      }

      // Se não achou, vai buscar na rede
      return fetch(event.request).then((networkResponse) => {
        // Verifica se a resposta é válida
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic' && networkResponse.type !== 'cors') {
          return networkResponse;
        }

        // CLONA a resposta para salvar no cache (uma cópia pro navegador, uma pro cache)
        const responseToCache = networkResponse.clone();

        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return networkResponse;
      }).catch(() => {
        // Se falhar a rede (OFFLINE) e não tiver no cache:
        // Aqui você poderia retornar uma página de "Você está offline" customizada.
        // Como é um app de página única, geralmente o index.html já foi carregado.
      });
    })
  );
});

// 3. Ativação: Limpa caches antigos
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deletando cache antigo:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim(); // Assume o controle da página imediatamente
});
