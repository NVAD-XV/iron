self.addEventListener('install', event => {
    console.log('ServiceWorker installed');
});
self.addEventListener('fetch', event => {
    // Không làm gì cả, chỉ để tránh lỗi 404
});