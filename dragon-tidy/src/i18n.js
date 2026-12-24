// Sárkányrend – languages. The Hungarian text is the key; English is the default language.
(() => {
  const D = window.LANG = window.LANG || {}, KEY = 'sarkanyrend-lang', names = { en: 'English', hu: 'Magyar', de: 'Deutsch', es: 'Español' };
  let lang = 'en'; try { const s = localStorage.getItem(KEY); if (names[s]) lang = s; } catch (e) { }
  const t = (s, ...a) => { const x = lang === 'hu' ? s : (D[lang] && D[lang].ui[s]) || (D.en && D.en.ui[s]) || s; return x.replace(/\{(\d)\}/g, (_, i) => a[i]); };
  const relic = d => { const x = lang !== 'hu' && D[lang] && D[lang].relics[d.id]; return x ? { name: x[0], desc: x[1] } : d; };
  const page = () => { document.documentElement.lang = lang; document.title = t('Sárkányrend'); document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); }); document.querySelectorAll('[data-l]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.l)); }); };
  window.L = { t, relic, page, names, get lang() { return lang; }, set lang(v) { if (names[v]) { lang = v; try { localStorage.setItem(KEY, v); } catch (e) { } } } };
  const all = window.DIALOGS = {}; // every dialog file assigns window.DIALOG; keep them apart by language
  let loading = 'hu'; L.loading = v => { loading = v; };
  Object.defineProperty(window, 'DIALOG', { get: () => all[lang] || all.en || all.hu, set: v => { all[loading] = v; } });
})();
