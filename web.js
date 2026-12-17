// Standalone build only. The YouTube package uses the Playables SDK instead.
'use strict';
window.webGame = {
  load() {
    try { return localStorage.getItem('SumBricks.profile'); } catch { return null; }
  },
  save(data) {
    try { localStorage.setItem('SumBricks.profile',data); return true; } catch { return false; }
  },
  watch(pause,resume) {
    document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
    if(document.hidden)pause();
  }
};

// The homepage can specify a language without resetting scores.
const originalSave = window.webGame.save;
window.webGame.save = data => {
  try { localStorage.setItem('aw.lang',JSON.parse(data).hi?'hi':'en'); } catch {}
  return originalSave(data);
};
const language = new URLSearchParams(location.search).get('lang');
if (language === 'hi' || language === 'en') {
  const loadProfile = window.webGame.load;
  window.webGame.load = () => {
    let profile;
    try { profile=JSON.parse(loadProfile()); } catch {}
    if (!profile || ![1,2,3].includes(profile.version)) profile={version:3};
    profile.hi=language==='hi';
    window.webGame.save(JSON.stringify(profile));
    return JSON.stringify(profile);
  };
  try { history.replaceState(null, '', location.pathname); } catch {}
}
