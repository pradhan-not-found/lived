/**
 * A tiny WebGL renderer for round dots. No dependencies.
 *
 * Every dot is 8 floats: x, y (CSS px from the canvas's top left), diameter (CSS px),
 * r, g, b, a (0..1), soft (0 = crisp dot, 1 = soft glow).
 */
export const STRIDE = 8;

const VS = `
attribute vec2 a_pos;
attribute float a_size;
attribute vec4 a_col;
attribute float a_soft;
uniform vec2 u_res;
uniform float u_dpr;
varying vec4 v_col;
varying float v_soft;
varying float v_px;
void main() {
  vec2 c = a_pos / u_res * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
  v_px = a_size * u_dpr;
  gl_PointSize = v_px;
  v_col = a_col;
  v_soft = a_soft;
}`;

const FS = `
precision mediump float;
varying vec4 v_col;
varying float v_soft;
varying float v_px;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = v_soft > 0.5
    ? exp(-d * d * 18.0)
    : 1.0 - smoothstep(0.5 - 1.25 / max(v_px, 1.0), 0.5, d);
  a *= v_col.a;
  if (a < 0.003) discard;
  gl_FragColor = vec4(v_col.rgb * a, a);
}`;

export type Dots = {
  /** Size the drawing buffer to w×h CSS px. */
  resize(w: number, h: number): void;
  /** Clear and draw the first `count` dots of `data`. */
  draw(data: Float32Array, count: number): void;
  dispose(): void;
};

function shader(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

export function createDots(canvas: HTMLCanvasElement): Dots | null {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const vs = shader(gl, gl.VERTEX_SHADER, VS);
  const fs = shader(gl, gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  const B = STRIDE * 4;
  const attr = (name: string, size: number, offset: number) => {
    const loc = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, B, offset * 4);
  };
  attr('a_pos', 2, 0);
  attr('a_size', 1, 2);
  attr('a_col', 4, 3);
  attr('a_soft', 1, 7);
  const uRes = gl.getUniformLocation(prog, 'u_res');
  const uDpr = gl.getUniformLocation(prog, 'u_dpr');

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  return {
    resize(w, h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uDpr, dpr);
    },
    draw(data, count) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!count) return;
      gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, count * STRIDE), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, count);
    },
    dispose() {
      // Free GPU objects but keep the context: React may mount the same canvas again.
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Write one dot into `d` at index `i`. */
export function put(d: Float32Array, i: number, x: number, y: number, size: number, r: number, g: number, b: number, a: number, soft = 0) {
  const o = i * STRIDE;
  d[o] = x;
  d[o + 1] = y;
  d[o + 2] = size;
  d[o + 3] = r;
  d[o + 4] = g;
  d[o + 5] = b;
  d[o + 6] = a;
  d[o + 7] = soft;
}
