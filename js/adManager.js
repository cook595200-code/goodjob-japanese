/**
 * 참 잘했어요 일본어 — 수익화 어댑터 (Google AdMob 1순위 + Web AdSense 보조)
 *
 * [운영 단계 스위치]
 * - 1단계(현재): ADS_ENABLED = false (완전 무료·무광고·외부 네트워크 호출 0건)
 * - 3단계(트래픽 확보 후): 아래 AdMob ID 입력 후 ADS_ENABLED = true 로 변경
 *
 * [엄격 제한 규칙]
 * - 받아쓰기 필기 화면(#view-practice)에는 광고를 절대 노출하지 않음(ALLOWED_SLOTS: lobby, result 전용)
 * - 가족·아동 안전 필터(tagForChildDirectedTreatment, maxAdContentRating: 'G', npa: true) 기본 활성화
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.GoodJobAdManager = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var CONFIG = {
    appId: 'goodjob-japanese',
    packageId: 'com.terry.goodjob.japanese',
    ADS_ENABLED: false,
    PRIMARY_PROVIDER: 'admob',
    WEB_FALLBACK_PROVIDER: 'adsense',
    ALLOWED_SLOTS: ['lobby', 'result'],
    CHILD_SAFE_OPTIONS: {
      tagForChildDirectedTreatment: true,
      tagForUnderAgeOfConsent: true,
      maxAdContentRating: 'G',
      npa: true
    },
    admob: {
      // 실제 출시 후 AdMob 콘솔에서 발급받은 ID로 교체하세요.
      androidAppId: 'ca-app-pub-3940256099942544~3347511713',
      bannerAdId: 'ca-app-pub-3940256099942544/6300978111',
      interstitialAdId: 'ca-app-pub-3940256099942544/1033173712',
      initializeForTesting: true,
      testingDevices: []
    },
    adsense: {
      enabled: false,
      client: 'ca-pub-XXXXXXXXXXXXXXXX',
      slots: {
        lobby: '',
        result: ''
      }
    }
  };

  var state = {
    initialized: false,
    activeSlot: null,
    bannerVisible: false,
    interstitialReady: false,
    provider: 'none'
  };

  function getCapacitorAdMob() {
    if (typeof window === 'undefined') return null;
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
      return window.Capacitor.Plugins.AdMob;
    }
    return null;
  }

  function isSlotAllowed(slotName) {
    return CONFIG.ALLOWED_SLOTS.indexOf(slotName) !== -1;
  }

  function hideAllWebContainers() {
    if (typeof document === 'undefined') return;
    var nodes = document.querySelectorAll('.ad-slot');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].classList.add('hidden');
      nodes[i].setAttribute('aria-hidden', 'true');
    }
  }

  function init() {
    if (!CONFIG.ADS_ENABLED) {
      state.initialized = true;
      state.provider = 'disabled';
      hideAllWebContainers();
      return Promise.resolve({ enabled: false, provider: 'disabled' });
    }

    var admob = getCapacitorAdMob();
    if (admob && typeof admob.initialize === 'function') {
      state.provider = 'admob';
      return Promise.resolve(
        admob.initialize({
          testingDevices: CONFIG.admob.testingDevices,
          initializeForTesting: CONFIG.admob.initializeForTesting,
          tagForChildDirectedTreatment: CONFIG.CHILD_SAFE_OPTIONS.tagForChildDirectedTreatment,
          tagForUnderAgeOfConsent: CONFIG.CHILD_SAFE_OPTIONS.tagForUnderAgeOfConsent,
          maxAdContentRating: CONFIG.CHILD_SAFE_OPTIONS.maxAdContentRating
        })
      ).then(function () {
        state.initialized = true;
        return { enabled: true, provider: 'admob' };
      }).catch(function () {
        state.initialized = false;
        return { enabled: false, provider: 'admob-error' };
      });
    }

    if (CONFIG.adsense.enabled && CONFIG.adsense.client && CONFIG.adsense.client.indexOf('XXXX') === -1) {
      state.provider = 'adsense';
      state.initialized = true;
      return Promise.resolve({ enabled: true, provider: 'adsense' });
    }

    state.provider = 'none';
    state.initialized = true;
    hideAllWebContainers();
    return Promise.resolve({ enabled: false, provider: 'none' });
  }

  function showBanner(slotName, containerEl) {
    if (!isSlotAllowed(slotName)) {
      return hideBanner().then(function () {
        return { shown: false, reason: 'slot-disallowed' };
      });
    }

    if (!CONFIG.ADS_ENABLED) {
      hideAllWebContainers();
      return Promise.resolve({ shown: false, reason: 'disabled' });
    }

    state.activeSlot = slotName;

    var admob = getCapacitorAdMob();
    if (admob && typeof admob.showBanner === 'function') {
      return Promise.resolve(
        admob.showBanner({
          adId: CONFIG.admob.bannerAdId,
          adSize: 'ADAPTIVE_BANNER',
          position: 'BOTTOM_CENTER',
          margin: 0,
          isTesting: CONFIG.admob.initializeForTesting,
          npa: CONFIG.CHILD_SAFE_OPTIONS.npa
        })
      ).then(function () {
        state.bannerVisible = true;
        return { shown: true, provider: 'admob', slot: slotName };
      }).catch(function () {
        return { shown: false, provider: 'admob-error' };
      });
    }

    if (state.provider === 'adsense' && containerEl && CONFIG.adsense.slots[slotName]) {
      containerEl.classList.remove('hidden');
      containerEl.setAttribute('aria-hidden', 'false');
      state.bannerVisible = true;
      return Promise.resolve({ shown: true, provider: 'adsense', slot: slotName });
    }

    hideAllWebContainers();
    return Promise.resolve({ shown: false, reason: 'no-provider' });
  }

  function hideBanner() {
    state.activeSlot = null;
    state.bannerVisible = false;
    hideAllWebContainers();

    if (!CONFIG.ADS_ENABLED) {
      return Promise.resolve({ hidden: true });
    }

    var admob = getCapacitorAdMob();
    if (admob && typeof admob.hideBanner === 'function') {
      return Promise.resolve(admob.hideBanner()).then(function () {
        return { hidden: true, provider: 'admob' };
      }).catch(function () {
        return { hidden: true, provider: 'admob-fallback' };
      });
    }
    return Promise.resolve({ hidden: true });
  }

  function prepareInterstitial() {
    if (!CONFIG.ADS_ENABLED) return Promise.resolve({ ready: false, reason: 'disabled' });
    var admob = getCapacitorAdMob();
    if (!admob || typeof admob.prepareInterstitial !== 'function') {
      return Promise.resolve({ ready: false, reason: 'no-admob' });
    }
    return Promise.resolve(
      admob.prepareInterstitial({
        adId: CONFIG.admob.interstitialAdId,
        isTesting: CONFIG.admob.initializeForTesting,
        npa: CONFIG.CHILD_SAFE_OPTIONS.npa
      })
    ).then(function () {
      state.interstitialReady = true;
      return { ready: true };
    }).catch(function () {
      state.interstitialReady = false;
      return { ready: false };
    });
  }

  function showInterstitialIfReady(slotName) {
    if (!CONFIG.ADS_ENABLED || slotName !== 'result' || !state.interstitialReady) {
      return Promise.resolve({ shown: false });
    }
    var admob = getCapacitorAdMob();
    if (!admob || typeof admob.showInterstitial !== 'function') {
      return Promise.resolve({ shown: false });
    }
    state.interstitialReady = false;
    return Promise.resolve(admob.showInterstitial()).then(function () {
      return { shown: true };
    }).catch(function () {
      return { shown: false };
    });
  }

  return {
    CONFIG: CONFIG,
    init: init,
    showBanner: showBanner,
    hideBanner: hideBanner,
    prepareInterstitial: prepareInterstitial,
    showInterstitialIfReady: showInterstitialIfReady,
    isEnabled: function () { return !!CONFIG.ADS_ENABLED; },
    isSlotAllowed: isSlotAllowed,
    getConfig: function () { return CONFIG; },
    getState: function () { return state; }
  };
});
