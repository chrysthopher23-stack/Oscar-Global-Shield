import { languageNames as supportedLanguages, textDirection } from '../shared/languages.js';
import { createNavigation } from './ui/navigation.js';
import { menus } from './menus/registry.js';
import { changeLanguage, locale, t } from './ui/language.js';
import { $ } from './ui/dom.js';
import { sessionReady } from './ui/api.js';

let theme = localStorage.getItem('oscar-theme') === 'dark' ? 'dark' : 'light';
const navigation = createNavigation(menus);

function localize() {
  document.documentElement.lang = locale;
  document.documentElement.dir = textDirection(locale);
  renderTheme();
  const select = $('language');
  if (!select.length) select.replaceChildren(...Object.keys(supportedLanguages).map(code => new Option(code, code)));
  select.value = locale;
  const languageNames = new Intl.DisplayNames(locale, { type: 'language' });
  for (const option of $('language').options) {
    const name = languageNames.of(option.value);
    option.textContent = name.replace(/^\p{L}/u, initial => initial.toLocaleUpperCase(locale));
  }
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label', t(el.dataset.label));
  for (const el of document.querySelectorAll('[data-placeholder]')) el.placeholder = t(el.dataset.placeholder);
  navigation.refresh();
}
function renderTheme() {
  const light = theme === 'light';
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = light ? '#f2f6fa' : '#0b1018';
  for (const button of document.querySelectorAll('[data-theme-choice]')) {
    button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
  }
}
for (const button of document.querySelectorAll('[data-theme-choice]')) {
  button.onclick = () => {
    theme = button.dataset.themeChoice;
    localStorage.setItem('oscar-theme', theme);
    renderTheme();
  };
}
$('language').onchange = event => { changeLanguage(event.target.value); localize(); };
localize();
void navigation.navigate(menus[0].id);
void sessionReady.then(navigation.refresh);
