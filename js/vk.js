/* ============================================================
   ШАРАГА — vk.js
   Обёртка над VK Bridge: VKWebAppInit, VKWebAppStorageSet/Get.
   Вне ВКонтакте (локальный браузер) — автоматический фолбэк
   на localStorage с той же схемой данных.
   ============================================================ */

window.SharagaVK = (function () {
  'use strict';

  var STORAGE_KEY = 'sharaga_save_v1';
  var bridge = (typeof vkBridge !== 'undefined') ? vkBridge : null;
  var isVK = false;

  /* ---------- Утилиты ---------- */

  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise(function (_, reject) {
        setTimeout(function () { reject(new Error('vk timeout')); }, ms);
      })
    ]);
  }

  /* ---------- Инициализация ---------- */

  async function init() {
    if (!bridge || window.__noVKBridge) {
      console.info('[Шарага] VK Bridge не найден — локальный режим (localStorage).');
      try { document.documentElement.classList.remove('vk-app'); } catch (e) {}
      return { isVK: false };
    }
    try {
      await withTimeout(bridge.send('VKWebAppInit'), 3000);
      isVK = true;
      try { document.documentElement.classList.add('vk-app'); } catch (e) {}
      console.info('[Шарага] VKWebAppInit ok — запущено внутри ВКонтакте.');
      // Мягкая тема под тёплый интерфейс (не критично, если не поддержится)
      try {
        bridge.send('VKWebAppSetViewSettings', {
          status_bar_style: 'light',
          action_bar_color: '#1e140c',
          navigation_bar_color: '#1e140c'
        });
      } catch (e) { /* необязательно */ }
    } catch (e) {
      isVK = false;
      try { document.documentElement.classList.remove('vk-app'); } catch (e) {}
      console.info('[Шарага] VKWebAppInit не ответил — локальный режим.');
    }
    return { isVK: isVK };
  }

  /* ---------- Чтение ---------- */

  function readLocal() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function readVKBridge() {
    if (!isVK) return Promise.resolve(null);
    return withTimeout(bridge.send('VKWebAppStorageGet', { key: STORAGE_KEY }), 4000)
      .then(function (res) {
        if (res && res.value) {
          var parsed = JSON.parse(res.value);
          parsed.__fromVK = true;
          return parsed;
        }
        return null;
      })
      .catch(function () { return null; });
  }

  /** Возвращает сохранение: облачное из VK Storage, иначе локальное. */
  async function load() {
    var local = readLocal();
    var cloud = null;
    try { cloud = await readVKBridge(); } catch (e) { cloud = null; }

    if (cloud && local) {
      // Берём то, что новее по времени сохранения
      var tCloud = cloud.updatedAt || 0;
      var tLocal = local.updatedAt || 0;
      return tCloud >= tLocal ? cloud : local;
    }
    return cloud || local;
  }

  /* ---------- Запись ---------- */

  async function save(state) {
    var ok = true;
    var payload;
    try {
      payload = JSON.stringify(state);
    } catch (e) { return false; }

    // Всегда дублируем в localStorage (фолбэк и офлайн-копия)
    try { localStorage.setItem(STORAGE_KEY, payload); } catch (e) { ok = false; }

    // В ВКонтакте — ещё и в облако VK Storage
    if (isVK) {
      try {
        await withTimeout(bridge.send('VKWebAppStorageSet', { key: STORAGE_KEY, value: payload }), 4000);
      } catch (e) { ok = false; }
    }
    return ok;
  }

  /* ---------- Реклама VK Ads ---------- */

  function simulateAd(ms) {
    return new Promise(function (resolve) { setTimeout(function () { resolve(true); }, ms); });
  }

  /** Реклама за вознаграждение. Вне ВК — 2-секундная имитация просмотра. */
  async function showRewarded() {
    if (!isVK || !bridge) {
      console.info('[Шарага] Rewarded-реклама: локальная имитация (2 сек).');
      return simulateAd(2000);
    }
    try {
      await bridge.send('VKWebAppShowNativeAds', { ad_format: 'reward' });
      return true;
    } catch (e) {
      console.info('[Шарага] Rewarded-реклама недоступна: ' + (e && e.message || e));
      return false;
    }
  }

  /** Межстраничная реклама. Вне ВК — мгновенный тихий фолбэк. */
  async function showInterstitial() {
    if (!isVK || !bridge) {
      console.info('[Шарага] Interstitial: локальный режим — пропускаем.');
      return true;
    }
    try {
      await bridge.send('VKWebAppShowNativeAds', { ad_format: 'interstitial' });
      return true;
    } catch (e) {
      console.info('[Шарага] Interstitial недоступен: ' + (e && e.message || e));
      return false;
    }
  }

  return {
    init: init,
    load: load,
    save: save,
    showRewarded: showRewarded,
    showInterstitial: showInterstitial,
    isVK: function () { return isVK; }
  };
})();
