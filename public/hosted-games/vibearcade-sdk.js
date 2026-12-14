/* VibeArcade Unified Game & Rewarded Ad SDK v1.0
 * Works seamlessly on VibeArcade.gg (Google H5 Games Ads ready) and external
 * syndication portals (CrazyGames, Poki, GameDistribution) with graceful
 * ad-blocker-safe fallback so gameplay buttons never break.
 */
(function () {
  function getParentAdBreak() {
    try {
      if (typeof window.adBreak === 'function') return window.adBreak;
      if (window.parent && window.parent !== window && typeof window.parent.adBreak === 'function') {
        return window.parent.adBreak;
      }
    } catch {}
    return null;
  }

  function requestReward(opts) {
    var name = (opts && opts.name) || 'arcade-boost';
    var onGrant = (opts && opts.onGrant) || function () {};
    var onCancel = (opts && opts.onCancel) || function () {};

    // 1. CrazyGames Portal SDK (when syndicated)
    try {
      if (window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.ad) {
        window.CrazyGames.SDK.ad.requestAd('rewarded', {
          adFinished: function () { onGrant('rewarded-ad'); },
          adError: function () { onGrant('fallback'); },
        });
        return;
      }
    } catch {}

    // 2. Poki Portal SDK (when syndicated)
    try {
      if (window.PokiSDK && typeof window.PokiSDK.rewardedBreak === 'function') {
        window.PokiSDK.rewardedBreak().then(function (ok) {
          if (ok) onGrant('rewarded-ad');
          else onCancel();
        }).catch(function () { onGrant('fallback'); });
        return;
      }
    } catch {}

    // 3. Google H5 Games Ads Placement API (on VibeArcade.gg custom domain)
    var adBreakFn = getParentAdBreak();
    if (adBreakFn) {
      var settled = false;
      try {
        adBreakFn({
          type: 'reward',
          name: name,
          beforeReward: function (showAdFn) { showAdFn(); },
          adViewed: function () {
            if (!settled) { settled = true; onGrant('rewarded-ad'); }
          },
          adDismissed: function () {
            if (!settled) { settled = true; onCancel(); }
          },
          adBreakDone: function (info) {
            if (!settled && info && info.breakStatus !== 'viewed' && info.breakStatus !== 'dismissed') {
              settled = true;
              onGrant('fallback');
            }
          },
        });
        return;
      } catch {}
    }

    // 4. Graceful Free Daily / Per-Run Arcade Boost Fallback (ad-blocker & pre-AdSense safe)
    setTimeout(function () {
      onGrant('free-boost');
    }, 120);
  }

  function awardTokens(amount, reason) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          { type: 'VIBEARCADE_REWARD', amount: amount, reason: reason || 'Arcade Bonus' },
          window.location.origin
        );
      }
    } catch {}
  }

  function reportScore(gameId, score) {
    if (!score || score <= 0) return;
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          { type: 'VIBEARCADE_SCORE', gameId: gameId, score: Math.floor(score) },
          window.location.origin
        );
      }
    } catch {}
  }

  window.VibeArcadeSDK = {
    requestReward: requestReward,
    awardTokens: awardTokens,
    reportScore: reportScore,
  };
})();
