
(() => {
  'use strict';

  // Pure WebGL 2.0 renderer. No Three.js and no Canvas 2D.

  const canvas = document.getElementById('scene');
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true
  });

  if (!gl) {
    document.body.innerHTML =
      '<p style="color:white;padding:2rem;font:16px Arial">This experience needs a browser with WebGL 2.0 support.</p>';
    return;
  }

  const WORLD_W = 1000;
  const WORLD_H = 1100;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rad = d => d * Math.PI / 180;
  const prog = (t, s, d) => clamp((t - s) / d, 0, 1);

  const easeOut = t => 1 - Math.pow(1 - t, 3);

  const easeInOut = t =>
    t < .5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const smooth = (a, b, t) => {
    const x = clamp((t - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };

  const rng = seed => () => {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;

    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const hex = h => [
    parseInt(h.slice(1, 3), 16) / 255,
    parseInt(h.slice(3, 5), 16) / 255,
    parseInt(h.slice(5, 7), 16) / 255
  ];

  const rgba = (h, a = 1) => [...hex(h), a];

  const mixColor = (a, b, t) =>
    a.map((v, i) => lerp(v, b[i], t));

  const bez = (p, t) => {
    const u = 1 - t;

    return [
      u*u*u*p[0][0] +
      3*u*u*t*p[1][0] +
      3*u*t*t*p[2][0] +
      t*t*t*p[3][0],

      u*u*u*p[0][1] +
      3*u*u*t*p[1][1] +
      3*u*t*t*p[2][1] +
      t*t*t*p[3][1]
    ];
  };

  const bezAngle = (p, t) => {
    const a = bez(p, Math.max(0, t - .01));
    const b = bez(p, Math.min(1, t + .01));

    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };

  // --------------------------------------------------
  // FLOWER PALETTES
  // --------------------------------------------------

  const palettes = [
    {
      petal: '#f39ab2',
      edge: '#f9c3d2',
      blush: '#d99aa6',
      throat: '#c9dc78',
      vein: '#aa2850',
      anther: '#4a1d10',
      spots: true
    },
    {
      petal: '#f6f2ea',
      edge: '#ffffff',
      blush: '#d8dcc0',
      throat: '#c8d87a',
      vein: '#78825a',
      anther: '#8a3a16',
      spots: false
    },
    {
      petal: [
        '#e3233a',
        '#d24aa9',
        '#f08a2a',
        '#e9c63c',
        '#f1e4c6',
        '#f39ab2'
      ],
      edge: null,
      blush: '#c98a7a',
      throat: '#e8d070',
      vein: '#500a14',
      anther: '#3a160a',
      spots: true
    }
  ];

  // --------------------------------------------------
  // WEBGL SHADERS
  // --------------------------------------------------

  const vertexShader = `#version 300 es

    in vec2 a_position;
    in vec4 a_color;
    in vec2 a_uv;

    uniform vec2 u_resolution;

    out vec4 v_color;
    out vec2 v_uv;

    void main() {
      vec2 clip =
        (a_position / u_resolution) * 2.0 - 1.0;

      gl_Position = vec4(
        clip.x,
        -clip.y,
        0.0,
        1.0
      );

      v_color = a_color;
      v_uv = a_uv;
    }
  `;

  // Improved petal lighting.
  const fragmentShader = `#version 300 es

    precision highp float;

    in vec4 v_color;
    in vec2 v_uv;

    out vec4 outColor;

    void main() {

      float across =
        abs(v_uv.y * 2.0 - 1.0);

      // Raised central ridge.
      float ridge =
        exp(-pow(across / 0.27, 2.0));

      // Softly shaded petal edges.
      float edge =
        smoothstep(0.72, 1.0, across);

      // Gentle lighting from base to tip.
      float baseLight =
        0.91 + 0.09 * smoothstep(0.0, 0.8, v_uv.x);

      float lighting =
        baseLight + ridge * 0.15 - edge * 0.13;

      // Soft center highlight.
      vec3 highlight =
        vec3(1.0, 0.91, 0.94) * ridge * 0.055;

      outColor = vec4(
        v_color.rgb * lighting + highlight,
        v_color.a
      );
    }
  `;

  function shader(type, source) {
    const s = gl.createShader(type);

    gl.shaderSource(s, source);
    gl.compileShader(s);

    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(s));
    }

    return s;
  }

  const program = gl.createProgram();

  gl.attachShader(
    program,
    shader(gl.VERTEX_SHADER, vertexShader)
  );

  gl.attachShader(
    program,
    shader(gl.FRAGMENT_SHADER, fragmentShader)
  );

  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }

  gl.useProgram(program);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

  const stride = 8 * 4;

  const posLoc =
    gl.getAttribLocation(program, 'a_position');

  const colLoc =
    gl.getAttribLocation(program, 'a_color');

  const uvLoc =
    gl.getAttribLocation(program, 'a_uv');

  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(
    posLoc, 2, gl.FLOAT, false, stride, 0
  );

  gl.enableVertexAttribArray(colLoc);
  gl.vertexAttribPointer(
    colLoc, 4, gl.FLOAT, false, stride, 8
  );

  gl.enableVertexAttribArray(uvLoc);
  gl.vertexAttribPointer(
    uvLoc, 2, gl.FLOAT, false, stride, 24
  );

  const resolutionLoc =
    gl.getUniformLocation(program, 'u_resolution');

  // --------------------------------------------------
  // RENDERING STATE
  // --------------------------------------------------

  let vertices = [];
  let T = 0;

  let started = false;
  let startTime = 0;
  let lastFrame = 0;
  let paletteIndex = 0;

  const FPS = 30;

  function addVertex(x, y, c, u = 0, v = 0) {
    vertices.push(
      x, y,
      c[0], c[1], c[2], c[3] ?? 1,
      u, v
    );
  }

  function quad(a, b, c, d, ca, cb = ca, cc = ca, cd = ca) {
    addVertex(a[0], a[1], ca, 0, 0);
    addVertex(b[0], b[1], cb, 1, 0);
    addVertex(c[0], c[1], cc, 1, 1);

    addVertex(a[0], a[1], ca, 0, 0);
    addVertex(c[0], c[1], cc, 1, 1);
    addVertex(d[0], d[1], cd, 0, 1);
  }

  // Allows continuous UV coordinates across petal sections.
  function quadUV(
    a, b, c, d,
    ca, cb, cc, cd,
    ua, ub, uc, ud
  ) {
    addVertex(a[0], a[1], ca, ua[0], ua[1]);
    addVertex(b[0], b[1], cb, ub[0], ub[1]);
    addVertex(c[0], c[1], cc, uc[0], uc[1]);

    addVertex(a[0], a[1], ca, ua[0], ua[1]);
    addVertex(c[0], c[1], cc, uc[0], uc[1]);
    addVertex(d[0], d[1], cd, ud[0], ud[1]);
  }

  function polygon(points, color) {
    if (points.length < 3) return;

    const center = points.reduce(
      (a, p) => [
        a[0] + p[0] / points.length,
        a[1] + p[1] / points.length
      ],
      [0, 0]
    );

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const q = points[(i + 1) % points.length];

      addVertex(center[0], center[1], color, .5, .5);
      addVertex(p[0], p[1], color, 0, 0);
      addVertex(q[0], q[1], color, 1, 1);
    }
  }

  function disk(x, y, rx, ry, color, segments = 16) {
    const pts = [];

    for (let i = 0; i < segments; i++) {
      const a = i / segments * Math.PI * 2;

      pts.push([
        x + Math.cos(a) * rx,
        y + Math.sin(a) * ry
      ]);
    }

    polygon(pts, color);
  }

  function line(a, b, width, color) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];

    const len = Math.hypot(dx, dy) || 1;

    const nx = -dy / len * width / 2;
    const ny = dx / len * width / 2;

    quad(
      [a[0] + nx, a[1] + ny],
      [b[0] + nx, b[1] + ny],
      [b[0] - nx, b[1] - ny],
      [a[0] - nx, a[1] - ny],
      color
    );
  }

  function curve(points, upto, width, color, sway = true) {
    if (upto <= 0) return;

    const n = 36;
    const end = clamp(upto, 0, 1);

    let prev = null;

    for (let i = 0; i <= n * end; i++) {
      const t = i / n;

      const p = bez(points, t);
      const q = sway ? wind(p[0], p[1]) : p;

      if (prev) {
        line(prev, q, width, color);
      }

      prev = q;
    }
  }

  function wind(x, y) {
    const lift = clamp((1090 - y) / 800, 0, 1);

    return [
      x +
      Math.sin(T * .9 + y * .006) * 8 * lift +
      Math.sin(T * .43 + x * .004) * 4 * lift,
      y
    ];
  }

  function transformed(
    x, y, ox, oy, angle, sx = 1, sy = 1
  ) {
    const xx = x * sx;
    const yy = y * sy;

    const c = Math.cos(angle);
    const s = Math.sin(angle);

    return [
      ox + xx * c - yy * s,
      oy + xx * s + yy * c
    ];
  }

  // --------------------------------------------------
  // PETAL GEOMETRY
  // --------------------------------------------------

  function petalMesh(
    ox, oy, angle, L, W,
    color, edge, throat,
    open, curl, veinColor, spots, rnd
  ) {
    const rows = 36;
    const cols = 14;

    const colorAt = u => {
      const throatC = hex(throat);
      const petalC = hex(color);
      const edgeC = hex(edge);

      if (u < .42) {
        return mixColor(
          throatC,
          petalC,
          smooth(0, .42, u)
        );
      }

      return mixColor(
        petalC,
        edgeC,
        smooth(.42, 1, u)
      );
    };

    const point = (u, v) => {
      const profile = Math.pow(
        Math.sin(Math.PI * u),
        .72
      );

      const width =
        W * profile * (.88 + .12 * u);

      const centerY =
        curl * W * 1.5 * Math.pow(u, 2.1);

      const ripple =
        1 + .025 * Math.sin(u * 28) * u;

      return [
        L * u,
        centerY + (v * 2 - 1) * width * ripple
      ];
    };

    // Create a curved petal mesh.
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {

        const u0 = i / rows;
        const u1 = (i + 1) / rows;

        const v0 = j / cols;
        const v1 = (j + 1) / cols;

        const p00 = transformed(
          ...point(u0, v0), ox, oy, angle
        );

        const p10 = transformed(
          ...point(u1, v0), ox, oy, angle
        );

        const p11 = transformed(
          ...point(u1, v1), ox, oy, angle
        );

        const p01 = transformed(
          ...point(u0, v1), ox, oy, angle
        );

        const c0 = [...colorAt(u0), 1];
        const c1 = [...colorAt(u1), 1];

        quadUV(
          p00, p10, p11, p01,
          c0, c1, c1, c0,
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1]
        );
      }
    }

    // Central raised-looking vein.
    const vein = [];

    for (let i = 0; i <= 24; i++) {
      const u = .05 + (i / 24) * .9;
      const p = point(u, .5);

      vein.push(
        transformed(p[0], p[1], ox, oy, angle)
      );
    }

    for (let i = 1; i < vein.length; i++) {
      line(
        vein[i - 1],
        vein[i],
        1.5,
        [...hex(veinColor), .42]
      );
    }

    // Secondary veins.
    for (let i = 0; i < 7; i++) {
      const u = .22 + i * .085;
      const center = point(u, .5);

      for (const side of [-1, 1]) {
        const end = point(
          Math.min(.96, u + .09),
          side < 0 ? .13 : .87
        );

        const a = transformed(
          center[0], center[1], ox, oy, angle
        );

        const b = transformed(
          end[0], end[1], ox, oy, angle
        );

        line(
          a,
          b,
          .8,
          [...hex(veinColor), .19]
        );
      }
    }

    // Lily freckles.
    if (spots && open > .6) {
      for (let i = 0; i < 5; i++) {
        const u =
          .17 + (rnd[i] || .5) * .27;

        const v =
          .15 + (rnd[i + 5] || .5) * .7;

        const p = point(u, v);

        const q = transformed(
          p[0], p[1], ox, oy, angle
        );

        const alpha = clamp(
          (open - .6) * 1.8,
          0,
          .65
        );

        disk(
          q[0],
          q[1],
          2.2,
          2.2,
          [.43, .06, .16, alpha],
          8
        );
      }
    }
  }

  // --------------------------------------------------
  // LEAF GEOMETRY
  // --------------------------------------------------

  function leafMesh(
    ox, oy, angle, L, W, bend, tint = 0
  ) {
    const dark =
      tint > .5 ? '#356f2a' : '#2d672b';

    const mid =
      tint > .5 ? '#58a13b' : '#438b32';

    const rows = 22;
    const cols = 8;

    const point = (u, v) => {
      const width =
        Math.sin(Math.PI * u) * W * (.8 + .2 * u);

      return [
        L * u,
        bend * u * u + (v * 2 - 1) * width
      ];
    };

    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const u0 = i / rows;
        const u1 = (i + 1) / rows;

        const v0 = j / cols;
        const v1 = (j + 1) / cols;

        const p00 = transformed(
          ...point(u0, v0), ox, oy, angle
        );

        const p10 = transformed(
          ...point(u1, v0), ox, oy, angle
        );

        const p11 = transformed(
          ...point(u1, v1), ox, oy, angle
        );

        const p01 = transformed(
          ...point(u0, v1), ox, oy, angle
        );

        const c0 = [
          ...mixColor(hex(dark), hex(mid), u0),
          1
        ];

        const c1 = [
          ...mixColor(hex(mid), hex('#8cbd51'), u1),
          1
        ];

        quad(p00, p10, p11, p01, c0, c1, c1, c0);
      }
    }

    const a = transformed(
      0, 0, ox, oy, angle
    );

    const b = transformed(
      L * .92,
      bend * .85,
      ox, oy, angle
    );

    line(a, b, 1.5, [.72, .84, .48, .5]);
  }

  // --------------------------------------------------
  // BOUQUET GENERATION
  // --------------------------------------------------

  const STEM_START = 0;
  const STEM_DUR = 2.6;
  const LEAF_START = 1;
  const BUD_START = 2.2;
  const BLUSH_START = 3.6;
  const OPEN_START = 5;
  const OPEN_GAP = .85;
  const OPEN_DUR = 3.2;

  function buildScene() {
    const r = rng(11);

    const S = {
      stems: [],
      leaves: [],
      buds: []
    };

    const tops = [
      [310, 470, 2],
      [395, 360, 2],
      [500, 300, 3],
      [600, 350, 2],
      [700, 420, 2],
      [740, 500, 1],
      [350, 560, 1],
      [650, 560, 1]
    ];

    for (const [tx, ty, sides] of tops) {
      const bx = 485 + r() * 30;

      const stem = [
        [bx, 1090],
        [bx + (tx - bx) * .1, 860],
        [lerp(bx, tx, .7), ty + 220],
        [tx, ty]
      ];

      const lean = (tx - 500) * .1;

      const stemRef = {
        pts: stem,
        start: r() * .4
      };

      S.stems.push(stemRef);

      const n = 5 + Math.floor(r() * 3);

      for (let i = 0; i < n; i++) {
        const t =
          .22 + (i / n) * .5 + r() * .04;

        const side = i % 2 ? 1 : -1;

        S.leaves.push({
          stem,
          t,
          side,
          len: 85 + r() * 55,
          w: 13 + r() * 6,
          spread: rad(28 + r() * 26),
          start: LEAF_START + t * 1.5 + r() * .3,
          tint: r()
        });
      }

      S.buds.push({
        stem,
        stemRef,
        at: 1,
        ped: null,
        dir: rad(-90 + lean + (r() - .5) * 10)
      });

      for (let k = 0; k < sides; k++) {
        const side = k % 2 ? 1 : -1;
        const at = .82 + r() * .12;

        const base = bez(stem, at);

        const ang =
          rad(-90 + lean + side * (30 + r() * 25));

        const len = 40 + r() * 45;

        const end = [
          base[0] + Math.cos(ang) * len,
          base[1] + Math.sin(ang) * len
        ];

        const ped = [
          base,
          [
            lerp(base[0], end[0], .3),
            base[1] - len * .35
          ],
          [
            lerp(base[0], end[0], .8),
            lerp(base[1], end[1], .7)
          ],
          end
        ];

        S.buds.push({
          stem,
          stemRef,
          at,
          ped,
          dir: ang
        });
      }
    }

    const order = S.buds
      .map((_, i) => i)
      .sort(() => r() - .5);

    order.forEach((idx, rank) => {
      const b = S.buds[idx];

      b.len = 120 + r() * 40;
      b.width = 19 + r() * 5;
      b.squash = .6 + r() * .25;
      b.twist = (r() - .5) * .8;

      b.droop = rad(
        (b.dir > rad(-90) ? 1 : -1) *
        (15 + r() * 20)
      );

      b.colorIdx = rank;
      b.rnd = Array.from({ length: 12 }, r);
      b.grow = BUD_START + r() * 1.2;

      if (rank < 7) {
        b.maxOpen = 1;
        b.blush = 1;
        b.openAt = OPEN_START + rank * OPEN_GAP + r() * .3;
      } else if (rank < 11) {
        b.maxOpen = .08;
        b.blush = .8;
        b.openAt = OPEN_START + 2 + r() * 4;
      } else {
        b.maxOpen = 0;
        b.blush = .1 + r() * .2;
        b.openAt = Infinity;
        b.len *= .75;
      }
    });

    addFillers(S);

    return S;
  }

  // --------------------------------------------------
  // RUSCUS AND BABY'S BREATH
  // --------------------------------------------------

  function addFillers(S) {
    const r = rng(29);

    S.ruscus = [];
    S.gyp = [];

    const sprig = (base, ang, len, start, depth) => {
      const end = [
        base[0] + Math.cos(ang) * len,
        base[1] + Math.sin(ang) * len
      ];

      const bend = (r() - .5) * len * .3;

      const pts = [
        base,
        [
          lerp(base[0], end[0], .33) + bend,
          lerp(base[1], end[1], .33)
        ],
        [
          lerp(base[0], end[0], .7) + bend * .5,
          lerp(base[1], end[1], .7)
        ],
        end
      ];

      const leaves = [];

      for (
        let t = .2 + r() * .08, i = 0;
        t <= 1;
        t += .075 + r() * .035, i++
      ) {
        leaves.push({
          t,
          side: i % 2 ? 1 : -1,
          len: 34 + r() * 18,
          w: 10 + r() * 4,
          tint: r()
        });
      }

      leaves.push({
        t: 1,
        side: 0,
        len: 46 + r() * 16,
        w: 11,
        tint: r()
      });

      S.ruscus.push({
        pts,
        leaves,
        start
      });

      if (depth > 0) {
        for (let k = 0; k < 2; k++) {
          const t = .35 + r() * .35;
          const p = bez(pts, t);
          const side = k ? 1 : -1;

          sprig(
            p,
            ang + side * rad(25 + r() * 20),
            len * (.4 + r() * .2),
            start + t * 1.4,
            depth - 1
          );
        }
      }
    };

    for (const end of [
      [210, 560],
      [270, 340],
      [420, 215],
      [600, 205],
      [750, 320],
      [810, 560]
    ]) {
      const base = [
        490 + r() * 20,
        820 - r() * 40
      ];

      const ang = Math.atan2(
        end[1] - base[1],
        end[0] - base[0]
      );

      sprig(
        base,
        ang,
        Math.hypot(
          end[0] - base[0],
          end[1] - base[1]
        ),
        .6 + r() * .8,
        0
      );
    }

    const clouds = [
      [340, 460],
      [660, 430],
      [500, 330],
      [280, 610],
      [740, 610],
      [450, 610],
      [590, 640],
      [400, 340],
      [620, 340],
      [520, 520]
    ];

    clouds.forEach(([cx, cy], ci) => {
      const base = [
        485 + r() * 30,
        1000 + r() * 60
      ];

      const start = 2.4 + ci * .12 + r() * .4;

      const outward = Math.atan2(
        cy - 620,
        cx - 500
      );

      const segs = [];
      const flowers = [];

      const branch = (x, y, ang, len, depth, t) => {
        const x2 = x + Math.cos(ang) * len;
        const y2 = y + Math.sin(ang) * len;

        segs.push({
          x, y, x2, y2,
          t,
          w: 1.5 + depth * .8
        });

        const t2 = t + .18;

        if (depth === 0) {
          flowers.push({
            x: x2,
            y: y2,
            s: 4.5 + r() * 3.5,
            t: t2 + r() * .3,
            puffs: 2 + Math.floor(r() * 2)
          });

          return;
        }

        if (depth < 3 && r() < .75) {
          flowers.push({
            x: x2,
            y: y2,
            s: 3.5 + r() * 2.5,
            t: t2 + r() * .3,
            puffs: 1
          });
        }

        const kids = 2 + (r() < .45 ? 1 : 0);

        for (let k = 0; k < kids; k++) {
          const spread =
            rad(
              lerp(-70, 70, k / (kids - 1 || 1)) +
              (r() - .5) * 30
            );

          const target =
            lerp(ang + spread, outward, .25);

          branch(
            x2,
            y2,
            target,
            len * (.4 + r() * .45),
            depth - 1,
            t2
          );
        }
      };

      const main = [
        [base[0], base[1]],
        [
          lerp(base[0], cx, .2),
          lerp(base[1], cy, .5)
        ],
        [
          lerp(base[0], cx, .8),
          cy + 60
        ],
        [cx, cy + 40]
      ];

      branch(
        cx,
        cy + 40,
        outward * .5 - Math.PI / 4,
        40 + r() * 10,
        4,
        .6
      );

      S.gyp.push({
        main,
        segs,
        flowers,
        start,
        front: ci % 2 === 1
      });
    });
  }

  // --------------------------------------------------
  // ANIMATION STATES
  // --------------------------------------------------

  const stemProgress = st =>
    easeInOut(prog(T, st.start, STEM_DUR));

  function budState(b) {
    const grow = easeOut(prog(T, b.grow, 2.2));

    const blush =
      smooth(
        0,
        1,
        prog(T, BLUSH_START + (b.grow - BUD_START), 2.5)
      ) * b.blush;

    const open =
      easeInOut(prog(T, b.openAt, OPEN_DUR)) *
      b.maxOpen;

    return {
      grow,
      blush,
      open
    };
  }

  // --------------------------------------------------
  // DRAWING FLOWERS AND STEMS
  // --------------------------------------------------

  function drawStem(st) {
    curve(
      st.pts,
      stemProgress(st),
      9,
      [.24, .49, .16, 1]
    );
  }

  function drawLeaf(lf) {
    const p = easeOut(prog(T, lf.start, 1.4));

    if (!p) return;

    const a = bez(lf.stem, lf.t);
    const q = wind(...a);

    const ang =
      bezAngle(lf.stem, lf.t) +
      lf.side * lf.spread * (.4 + .6 * p);

    leafMesh(
      q[0],
      q[1],
      ang,
      lf.len * p,
      lf.w * (.4 + .6 * p),
      lf.side * lf.len * p * .18,
      lf.tint
    );
  }

  function drawBud(b, pal) {
    const sp = stemProgress(b.stemRef);

    if (b.ped) {
      if (sp < b.at) return;

      const pp = easeOut(
        prog(T, b.stemRef.start + STEM_DUR * b.at, 1)
      );

      curve(
        b.ped,
        pp,
        5,
        [.30, .52, .19, 1]
      );

      if (pp < .6) return;
    } else if (sp < .98) {
      return;
    }

    const {
      grow,
      blush,
      open
    } = budState(b);

    if (!grow) return;

    const base = b.ped
      ? b.ped[3]
      : bez(b.stem, 1);

    const q = wind(...base);

    const multi = Array.isArray(pal.petal);

    const petal = multi
      ? pal.petal[b.colorIdx % pal.petal.length]
      : pal.petal;

    const edge = pal.edge ||
      mixHex(petal, '#ffffff', .25);

    const budCol =
      mixHex('#9cc63e', pal.blush, blush);

    const color =
      mixHex(
        budCol,
        petal,
        smooth(.05, .45, open)
      );

    const edgeCol =
      mixHex(
        mixHex('#b4d860', pal.blush, blush),
        edge,
        smooth(.05, .45, open)
      );

    const throat =
      mixHex('#8fbf3a', pal.throat, open);

    const L =
      b.len *
      (.3 + .7 * grow) *
      (1 + .3 * open);

    const W =
      b.width *
      (.6 + .4 * grow) *
      (1 + 1.4 * open);

    disk(
      q[0],
      q[1],
      9,
      7,
      [.30, .52, .19, 1],
      12
    );

    for (const k of [3, 1, -1, 2, -2, 0]) {
      const a =
        b.dir +
        b.droop * open +
        b.twist * open +
        rad(k * 60) * open;

      petalMesh(
        q[0],
        q[1],
        a,
        L * (
          1 +
          (b.rnd[(k + 3) % 12] - .5) *
          .12 * open
        ),
        W,
        color,
        edgeCol,
        throat,
        open,
        k === 0 ? .3 : (Math.sign(k) || 1),
        pal.vein,
        pal.spots,
        b.rnd
      );
    }

    // Stamens and pistil.
    const st = smooth(.55, 1, open);

    if (st > 0) {
      for (let i = 0; i < 6; i++) {
        const a = rad(-28 + i * 11);

        const l =
          L * .72 * st *
          (.92 + b.rnd[i] * .16);

        const end = [
          q[0] +
            Math.cos(a) * l * Math.cos(b.dir) -
            Math.sin(a) * l * Math.sin(b.dir),

          q[1] +
            Math.sin(a) * l * Math.cos(b.dir) +
            Math.cos(a) * l * Math.sin(b.dir)
        ];

        line(
          q,
          end,
          2.6,
          [.82, .86, .66, 1]
        );

        disk(
          end[0],
          end[1],
          9,
          3.7,
          rgba(pal.anther),
          12
        );
      }

      const pl = L * .82 * st;

      const end = [
        q[0] + Math.cos(b.dir) * pl,
        q[1] + Math.sin(b.dir) * pl
      ];

      line(
        q,
        end,
        3.5,
        [.81, .88, .63, 1]
      );

      disk(
        end[0],
        end[1],
        6,
        6,
        [.53, .66, .23, 1],
        12
      );
    }
  }

  function mixHex(a, b, t) {
    const A = hex(a);
    const B = hex(b);

    return '#' + A.map((v, i) =>
      Math.round(
        lerp(v, B[i], t) * 255
      ).toString(16).padStart(2, '0')
    ).join('');
  }

  // --------------------------------------------------
  // DRAW RUSCUS
  // --------------------------------------------------

  function drawRuscus(S) {
    for (const sp of S.ruscus) {
      const p = easeOut(prog(T, sp.start, 2.2));

      if (!p) continue;

      curve(
        sp.pts,
        p,
        4,
        [.27, .43, .19, 1]
      );

      for (const lf of sp.leaves) {
        const lp = easeOut(
          prog(p, lf.t - .04, .22)
        );

        if (!lp) continue;

        const a = bez(sp.pts, lf.t);
        const q = wind(...a);

        const ang =
          bezAngle(sp.pts, lf.t) +
          lf.side * rad(38);

        leafMesh(
          q[0],
          q[1],
          ang,
          lf.len * lp,
          lf.w * lp,
          lf.side * lf.len * lp * .08,
          lf.tint
        );
      }
    }
  }

  // --------------------------------------------------
  // DRAW BABY'S BREATH
  // --------------------------------------------------

  function drawGyp(S, front) {
    for (const c of S.gyp) {
      if (c.front !== front) continue;

      const p = prog(T, c.start, 3.2);

      if (!p) continue;

      curve(
        c.main,
        easeOut(Math.min(1, p * 3)),
        3,
        [.40, .52, .29, 1]
      );

      const local = p * 3.2 - .6;

      for (const sg of c.segs) {
        const k = clamp(
          (local - sg.t) / .25,
          0,
          1
        );

        if (!k) continue;

        const a = wind(sg.x, sg.y);

        const b = wind(
          lerp(sg.x, sg.x2, k),
          lerp(sg.y, sg.y2, k)
        );

        line(
          a,
          b,
          sg.w,
          [.43, .56, .31, 1]
        );
      }

      for (const f of c.flowers) {
        const k = easeOut(
          clamp((local - f.t) / .5, 0, 1)
        );

        if (!k) continue;

        const q = wind(f.x, f.y);

        const tw =
          .88 + .12 * Math.sin(T * 2.5 + f.x * .3);

        for (let i = 0; i < f.puffs; i++) {
          disk(
            q[0] + (i - (f.puffs - 1) / 2) * f.s * .9,
            q[1] - (i % 2) * f.s * .6,
            f.s * k,
            f.s * k,
            [.98, .97, .93, tw],
            10
          );
        }
      }
    }
  }

  // --------------------------------------------------
  // MAIN SCENE
  // --------------------------------------------------

  const scene = buildScene();

  function render() {
    vertices = [];

    // Background.
    polygon(
      [
        [0, 0],
        [WORLD_W, 0],
        [WORLD_W, WORLD_H],
        [0, WORLD_H]
      ],
      [.018, .027, .021, 1]
    );

    // Ambient ground glow.
    for (let i = 0; i < 12; i++) {
      const y = 690 + i * 38;
      const alpha = .018 * (1 - i / 12);

      quad(
        [0, y],
        [WORLD_W, y],
        [WORLD_W, y + 40],
        [0, y + 40],
        [.10, .16, .10, alpha],
        [.10, .16, .10, alpha],
        [.10, .16, .10, alpha],
        [.10, .16, .10, alpha]
      );
    }

    drawRuscus(scene);
    drawGyp(scene, false);

    for (const st of scene.stems) {
      drawStem(st);
    }

    for (const lf of scene.leaves) {
      drawLeaf(lf);
    }

    const sorted = scene.buds.slice().sort(
      (a, b) =>
        budState(a).open - budState(b).open ||
        (a.openAt - b.openAt || 0)
    );

    for (const b of sorted) {
      drawBud(b, palettes[paletteIndex]);
    }

    drawGyp(scene, true);

    gl.clearColor(.018, .027, .021, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array(vertices),
      gl.DYNAMIC_DRAW
    );

    gl.uniform2f(
      resolutionLoc,
      WORLD_W,
      WORLD_H
    );

    gl.drawArrays(
      gl.TRIANGLES,
      0,
      vertices.length / 8
    );
  }

  // --------------------------------------------------
  // RESPONSIVE CANVAS
  // --------------------------------------------------

  function resize() {
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      2
    );

    const w = window.innerWidth;
    const h = window.innerHeight;

    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);

    gl.viewport(
      0,
      0,
      canvas.width,
      canvas.height
    );

    const aspect = WORLD_W / WORLD_H;

    const viewW = Math.min(
      canvas.width,
      canvas.height * aspect
    );

    const viewH = viewW / aspect;

    gl.viewport(
      Math.floor((canvas.width - viewW) / 2),
      Math.floor((canvas.height - viewH) / 2),
      Math.floor(viewW),
      Math.floor(viewH)
    );
  }

  // --------------------------------------------------
  // ANIMATION LOOP
  // --------------------------------------------------

  function frame(now) {
    requestAnimationFrame(frame);

    if (!started) return;

    if (now - lastFrame < 1000 / FPS) return;

    lastFrame = now;

    T = (now - startTime) / 1000;

    render();
  }

  function start() {
    if (started) {
      startTime = performance.now();
      T = 0;
      return;
    }

    started = true;

    startTime = performance.now();
    T = 0;

    document
      .getElementById('intro')
      .classList.add('hidden');

    document
      .getElementById('controls')
      .classList.add('visible');

    requestAnimationFrame(frame);
  }

  // --------------------------------------------------
  // CONTROLS
  // --------------------------------------------------

  document
    .getElementById('start')
    .addEventListener('click', start);

  document
    .getElementById('replay')
    .addEventListener('click', () => {
      startTime = performance.now();
      T = 0;
    });

  document
    .getElementById('palette')
    .addEventListener('click', e => {
      paletteIndex =
        (paletteIndex + 1) % palettes.length;

      e.currentTarget.textContent =
        'PALETTE · 0' + (paletteIndex + 1);

      if (started) {
        startTime = performance.now();
        T = 0;
      }
    });

  window.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'r' && started) {
      startTime = performance.now();
      T = 0;
    }

    if (e.key.toLowerCase() === 'p') {
      paletteIndex =
        (paletteIndex + 1) % palettes.length;
    }
  });

  window.addEventListener('resize', resize);

  resize();

  // Quiet background before starting.
  gl.clearColor(.018, .027, .021, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);

})();
