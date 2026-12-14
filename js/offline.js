// 注册 Service Worker，并把这次加载用到的同源文件交给它缓存
export async function enableOffline() {
  const registration = await navigator.serviceWorker.register('sw.js');
  await navigator.serviceWorker.ready;
  const files = performance.getEntriesByType('resource')
    .map(entry => entry.name)
    .filter(url => url.startsWith(location.origin));
  registration.active.postMessage([location.href.split('#')[0], ...files]);
}
