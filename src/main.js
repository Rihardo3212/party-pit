import { mount } from 'svelte';
// Fonts are bundled with the game (no Google Fonts request). Each file only loads the
// letters a page actually uses (unicode ranges), so accented names still work.
import '@fontsource/lilita-one/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import './app.css';
import './phone.css';
import App from './App.svelte';

mount(App, { target: document.getElementById('app') });
