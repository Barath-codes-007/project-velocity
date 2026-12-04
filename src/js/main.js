// Entry point: wires the modules together.
import { Store } from './storage/Storage.js';
import { AudioSys } from './audio/Audio.js';
import { Input } from './core/Input.js';
import { Renderer } from './core/Renderer.js';
import { Game } from './core/Game.js';
import { UI } from './ui/UI.js';

const stage = document.getElementById('stage'), canvas = document.getElementById('game');
const store = new Store(), audio = new AudioSys(store), input = new Input(stage, canvas), renderer = new Renderer(canvas), game = new Game(store, audio, input, renderer);
const ui = new UI(game, store, audio); game.ui = ui;

function layout() {
  const vw = innerWidth, vh = innerHeight; let w = Math.min(vw, vh * 16 / 9), h = w * 9 / 16;
  stage.style.width = w + 'px'; stage.style.height = h + 'px'; stage.style.fontSize = (w / 60) + 'px';
  renderer.resize(); document.getElementById('rotate').classList.toggle('show', vh > vw * 1.1 && vw < 700);
}
addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 120)); layout();
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => audio.unlock(), { passive: true }));
game.start();
window.__velocity = game; // debug handle for the browser console
