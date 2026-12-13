// Ashen Banner — keyboard and mouse input, scaled from CSS pixels to the 1280x720 canvas.
import { VIEW_W, VIEW_H } from './render.js';

export function attachInput(canvas, handlers) {
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      px: (event.clientX - rect.left) * (VIEW_W / rect.width),
      py: (event.clientY - rect.top) * (VIEW_H / rect.height),
    };
  };
  canvas.addEventListener('mousemove', (e) => handlers.onHover(toCanvas(e)));
  canvas.addEventListener('mouseleave', () => handlers.onHover(null));
  canvas.addEventListener('click', (e) => handlers.onClick(toCanvas(e)));
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
    handlers.onKey(key, e);
  });
}
