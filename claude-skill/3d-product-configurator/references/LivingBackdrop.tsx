'use client';

import { useEffect, useRef } from 'react';

// Plain WebGL, so it can start with the text and does not wait for three.js.
const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';
const FRAGMENT = `
precision highp float;
uniform vec2 size, at;
uniform float time, scroll;
uniform vec3 near, far;

float folds(vec2 p) {
  p += .34 * vec2(sin(p.y * 1.7 + time * .13), sin(p.x * 1.3 - time * .10));
  p += .15 * vec2(sin(p.y * 3.1 - time * .16), cos(p.x * 2.7 + time * .12));
  return .42 * sin(p.x * 4.2 + p.y * 1.9 + time * .17) + .17 * sin(p.x * 9.3 - p.y * 3.1 - time * .12) + .05 * sin(p.x * 17. + p.y * 5. + time * .2);
}
float pool(vec2 p, vec2 c, float r) { vec2 d = (p - c) / r; return exp(-dot(d, d)); }

void main() {
  float aspect = size.x / size.y;
  vec2 uv = gl_FragCoord.xy / size;
  vec2 p = vec2((uv.x - .5) * aspect, uv.y - .5), c = vec2((at.x - .5) * aspect, at.y - .5);

  // The room: a silk wall that meets a polished floor along a soft line.
  const float LINE = -.3;
  float floorness = smoothstep(.035, -.035, p.y - LINE);
  vec2 q = vec2(p.x, mix(p.y, LINE + (LINE - p.y) * 2.2, floorness)) * 1.15 + vec2(0., scroll);

  // The silk, lit from a lamp that wanders across the room.
  float e = .012, h = folds(q);
  vec3 n = normalize(vec3(h - folds(q + vec2(e, 0.)), h - folds(q + vec2(0., e)), e * 1.5));
  vec2 lamp = vec2(sin(time * .19) * .55 * aspect, .22 + .18 * cos(time * .15));
  float silk = pow(max(dot(n, normalize(vec3(lamp - q + vec2(0., scroll), .55))), 0.), 2.);

  float light = .07 + silk * mix(1., .35, floorness) * (.38 + .8 * pool(p, lamp, .7));
  light += .2 * pool(p, c, .42);                                                      // behind the product
  light += .5 * floorness * pool(vec2(p.x, p.y * 2.6), vec2(c.x, -.42 * 2.6), .55);  // on the floor under it
  light *= 1. - .45 * smoothstep(.35, 1.1, length(p / vec2(max(aspect, 1.), 1.)) * 1.3);

  vec3 base = pow(mix(near, far, smoothstep(.1, 1.1, length(p - c))), vec3(2.2));
  vec3 col = base * light * 2.1 + vec3(1., .86, .68) * silk * pool(p, lamp, .5) * .035;
  // White text has to stay readable on the brightest fold, so brightness levels off below the 4.5:1 limit.
  float l = dot(col, vec3(.2126, .7152, .0722));
  col *= .145 * (1. - exp(-l / .145)) / max(l, .0001);
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  gl_FragColor = vec4(pow(col, vec3(1. / 2.2)) + grain / 128., 1.);
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function createPainter(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = { size: at('size'), at: at('at'), time: at('time'), scroll: at('scroll'), near: at('near'), far: at('far') };
  return (time: number, scroll: number, [x, y, ...c]: number[]) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.size, canvas.width, canvas.height);
    gl.uniform2f(u.at, x, y);
    gl.uniform1f(u.time, time);
    gl.uniform1f(u.scroll, scroll);
    gl.uniform3f(u.near, c[0], c[1], c[2]);
    gl.uniform3f(u.far, c[3], c[4], c[5]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/**
 * The moving room behind a whole page. One canvas stays fixed behind everything, and takes its look from
 * whichever element inside its parent is in the middle of the screen:
 *   data-backdrop="#rrggbb"   the colour
 *   data-backdrop-at="x,y"    where the product is, as shares of the screen from the top left
 *   data-backdrop-words       also shows `words` moving past in giant letters
 */
export function LivingBackdrop({ color, words, reducedMotion }: { color: string; words: string; reducedMotion: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(color);

  useEffect(() => {
    const el = ref.current!, page = el.parentElement!, canvas = el.querySelector('canvas')!;
    const paint = createPainter(canvas);
    let now: number[] | null = null, last = performance.now(), time = 20, drawn = '', frame = 0;

    const tick = (t: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(Math.max(t - last, 0), 34);
      last = t;
      if (!reducedMotion) time += dt / 1000;

      const areas = page.matches('[data-backdrop]') ? [page] : [...page.querySelectorAll<HTMLElement>('[data-backdrop]')];
      const area = areas.findLast((a) => a.getBoundingClientRect().top <= innerHeight / 2) ?? areas[0];
      el.toggleAttribute('data-words', area?.hasAttribute('data-backdrop-words'));
      if (!paint) { el.style.backgroundColor = area?.dataset.backdrop ?? first.current; return; }

      const [x, y] = (area?.dataset.backdropAt ?? '0.5,0.5').split(',').map(Number);
      const c = rgb(area?.dataset.backdrop ?? first.current);
      // The far colour follows more slowly, so a new colour spreads out from the product. Both can be interrupted.
      const goal = [x, 1 - y, ...c, ...c], pace = [420, 420, 150, 150, 150, 480, 480, 480];
      const from: number[] = now ?? goal;
      now = goal.map((g, i) => (reducedMotion ? g : from[i] + (g - from[i]) * (1 - Math.exp(-dt / pace[i]))));

      // Everything here is soft, so half the resolution looks the same and costs a quarter.
      const w = Math.ceil(innerWidth / 2), h = Math.ceil(innerHeight / 2);
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
      const scroll = reducedMotion ? 0 : scrollY / innerHeight * 0.16;
      const key = reducedMotion ? [w, h, ...now].join() : '';
      if (key && key === drawn) return;
      drawn = key;
      paint(time, scroll, now);
      canvas.style.opacity = '1';
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reducedMotion]);

  return (
    <div ref={ref} className="lb" aria-hidden="true" style={{ backgroundColor: color }}>
      <canvas />
      <p><span>{`${words} `.repeat(6)}</span></p>
    </div>
  );
}
