const CACHE_NAME = 'carrom-aim-v1';
const ASSETS = [
    './',
    './index.html',
    './style.css',
    './physics.js',
    './simulator.js',
    './manifest.json',
    './icon-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS);
        })
    );
});

self.addEventListener('fetch', (event) => {
    event.respondWith(
        caches.match(event.request).then((response) => {
            return response || fetch(event.request);
        })
    );
});
