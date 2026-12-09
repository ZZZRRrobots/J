
(() => {
    "use strict";

    /* =========================================
       BETWEEN TWO YEARS
       FLOWER ENGINE — WEBGL 2.0
    ========================================= */

    const WORLD_W = 1000;
    const WORLD_H = 1100;

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const rad = d => d * Math.PI / 180;

    const prog = (t, s, d) => clamp((t - s) / d, 0, 1);

    const easeOut = t => 1 - Math.pow(1 - t, 3);

    const easeInOut = t =>
        t < .5 ? 4 * t * t * t :
        1 - Math.pow(-2 * t + 2, 3) / 2;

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

    const mixHex = (a, b, t) => {
        const A = hex(a);
        const B = hex(b);

        return "#" + A.map((v, i) =>
            Math.round(lerp(v, B[i], t) * 255)
                .toString(16).padStart(2, "0")
        ).join("");
    };

    const bez = (p, t) => {
        const u = 1 - t;

        return [
            u*u*u*p[0][0] + 3*u*u*t*p[1][0] +
            3*u*t*t*p[2][0] + t*t*t*p[3][0],

            u*u*u*p[0][1] + 3*u*u*t*p[1][1] +
            3*u*t*t*p[2][1] + t*t*t*p[3][1]
        ];
    };

    const bezAngle = (p, t) => {
        const a = bez(p, Math.max(0, t - .01));
        const b = bez(p, Math.min(1, t + .01));

        return Math.atan2(b[1] - a[1], b[0] - a[0]);
    };

    /* =========================================
       COLOR PALETTE
    ========================================= */

    const PALETTE = {
        petal: "#f7f0e5",
        edge: "#fffaf0",
        blush: "#e6d5bc",
        throat: "#d6c18b",
        vein: "#b29a69",
        anther: "#a77b43",
        spots: false
    };

    const LEAF_DARK = "#344b35";
    const LEAF_MID = "#627d53";
    const LEAF_LIGHT = "#a0a77b";

    /* =========================================
       RENDERER
    ========================================= */

    let canvas;
    let gl;
    let program;
    let vao;
    let buffer;
    let resolutionLoc;

    let api = null;
    let initialized = false;
    let running = false;
    let destroyed = false;

    let animationId = null;
    let startTime = 0;
    let lastFrame = 0;
    let T = 0;

    let vertices = [];
    let scene = null;

    let WORLD_VIEW = {
        x: 0,
        y: 0,
        width: WORLD_W,
        height: WORLD_H
    };

    let targetFPS = 30;

    const FPS = {
        mobile: 30,
        desktop: 45
    };

    /* =========================================
       SHADERS
    ========================================= */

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

    const fragmentShader = `#version 300 es
        precision highp float;

        in vec4 v_color;
        in vec2 v_uv;

        out vec4 outColor;

        void main() {
            float edgeLight =
                0.96 + 0.08 * (1.0 - abs(v_uv.y * 2.0 - 1.0));

            float soft =
                0.985 + 0.015 * sin(v_uv.x * 3.14159);

            outColor = vec4(
                v_color.rgb * edgeLight * soft,
                v_color.a
            );
        }
    `;

    function compileShader(type, source) {
        const shader = gl.createShader(type);

        gl.shaderSource(shader, source);
        gl.compileShader(shader);

        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            const error = gl.getShaderInfoLog(shader);
            gl.deleteShader(shader);
            throw new Error(error);
        }

        return shader;
    }

    function initializeRenderer() {
        canvas = api.getCanvas("scene");

        if (!canvas) {
            throw new Error("Shared scene canvas was not found.");
        }

        gl = canvas.getContext("webgl2", {
            alpha: true,
            antialias: !isMobile(),
            depth: false,
            stencil: false,
            powerPreference: "low-power",
            premultipliedAlpha: true
        });

        if (!gl) {
            throw new Error("WebGL 2.0 is unavailable.");
        }

        const vs = compileShader(
            gl.VERTEX_SHADER,
            vertexShader
        );

        const fs = compileShader(
            gl.FRAGMENT_SHADER,
            fragmentShader
        );

        program = gl.createProgram();

        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        gl.deleteShader(vs);
        gl.deleteShader(fs);

        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            throw new Error(gl.getProgramInfoLog(program));
        }

        gl.useProgram(program);

        vao = gl.createVertexArray();
        gl.bindVertexArray(vao);

        buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

        const stride = 8 * 4;

        const posLoc = gl.getAttribLocation(program, "a_position");
        const colLoc = gl.getAttribLocation(program, "a_color");
        const uvLoc = gl.getAttribLocation(program, "a_uv");

        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, stride, 0);

        gl.enableVertexAttribArray(colLoc);
        gl.vertexAttribPointer(colLoc, 4, gl.FLOAT, false, stride, 8);

        gl.enableVertexAttribArray(uvLoc);
        gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, stride, 24);

        resolutionLoc = gl.getUniformLocation(
            program,
            "u_resolution"
        );

        gl.enable(gl.BLEND);

        gl.blendFunc(
            gl.SRC_ALPHA,
            gl.ONE_MINUS_SRC_ALPHA
        );

        gl.disable(gl.DEPTH_TEST);

        gl.clearColor(0, 0, 0, 0);

        updateViewport();

        scene = buildScene();

        initialized = true;
    }

    function isMobile() {
        return window.innerWidth < 700;
    }

    /* =========================================
       RESPONSIVE VIEWPORT
    ========================================= */

    function updateViewport() {
        if (!gl || !canvas) return;

        const dimensions = api.getDimensions();

        const width = dimensions.width;
        const height = dimensions.height;
        const dpr = Math.min(
            dimensions.pixelRatio,
            isMobile() ? 1.5 : 2
        );

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        const aspect = WORLD_W / WORLD_H;

        let viewWidth;
        let viewHeight;

        if (width / height > aspect) {
            viewHeight = height;
            viewWidth = height * aspect;
        } else {
            viewWidth = width;
            viewHeight = width / aspect;
        }

        const pixelWidth = Math.round(viewWidth * dpr);
        const pixelHeight = Math.round(viewHeight * dpr);

        const x = Math.round((canvas.width - pixelWidth) / 2);
        const y = Math.round((canvas.height - pixelHeight) / 2);

        WORLD_VIEW = {
            x,
            y,
            width: pixelWidth,
            height: pixelHeight
        };

        gl.viewport(
            0,
            0,
            canvas.width,
            canvas.height
        );

        targetFPS = isMobile()
            ? FPS.mobile
            : FPS.desktop;

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.viewport(
            x,
            y,
            pixelWidth,
            pixelHeight
        );
    }

    /* =========================================
       GEOMETRY
    ========================================= */

    const addVertex = (x, y, color, u = 0, v = 0) => {
        vertices.push(
            x, y,
            color[0], color[1], color[2], color[3] ?? 1,
            u, v
        );
    };

    const tri = (a, b, c) => {
        addVertex(...a);
        addVertex(...b);
        addVertex(...c);
    };

    function quad(a, b, c, d, ca, cb = ca, cc = ca, cd = ca) {
        addVertex(a[0], a[1], ca, 0, 0);
        addVertex(b[0], b[1], cb, 1, 0);
        addVertex(c[0], c[1], cc, 1, 1);

        addVertex(a[0], a[1], ca, 0, 0);
        addVertex(c[0], c[1], cc, 1, 1);
        addVertex(d[0], d[1], cd, 0, 1);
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
        const points = [];

        for (let i = 0; i < segments; i++) {
            const a = i / segments * Math.PI * 2;

            points.push([
                x + Math.cos(a) * rx,
                y + Math.sin(a) * ry
            ]);
        }

        polygon(points, color);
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

    function transformed(x, y, ox, oy, angle, sx = 1, sy = 1) {
        const xx = x * sx;
        const yy = y * sy;

        const c = Math.cos(angle);
        const s = Math.sin(angle);

        return [
            ox + xx * c - yy * s,
            oy + xx * s + yy * c
        ];
    }

    /* =========================================
       WIND
    ========================================= */

    function wind(x, y) {
        const lift = clamp((1090 - y) / 800, 0, 1);

        return [
            x +
            Math.sin(T * .9 + y * .006) * 8 * lift +
            Math.sin(T * .43 + x * .004) * 4 * lift,

            y
        ];
    }

    function curve(points, upto, width, color, sway = true) {
        if (upto <= 0) return;

        const n = 36;
        const end = clamp(upto, 0, 1);

        let previous = null;

        for (let i = 0; i <= n * end; i++) {
            const t = i / n;

            const p = bez(points, t);
            const q = sway ? wind(p[0], p[1]) : p;

            if (previous) {
                line(previous, q, width, color);
            }

            previous = q;
        }
    }

    /* =========================================
       PETAL MESH
    ========================================= */

    function petalMesh(
        ox, oy, angle, L, W,
        color, edge, throat, open, curl,
        veinColor, spots, rnd
    ) {
        const rc = smooth(.45, 1, open);

        const tipY = curl * W * 1.6 * rc;

        const rows = 28;
        const cols = isMobile() ? 7 : 10;

        const point = (u, v) => {
            const x = L * u;

            const width =
                Math.pow(Math.sin(Math.PI * u), .72) *
                W * (.82 + .18 * Math.cos(u * Math.PI));

            const centerY = tipY * Math.pow(u, 2.2);

            return [
                x,
                centerY + (v * 2 - 1) * width * (1 - .08 * u)
            ];
        };

        const colorAt = u => {
            const throatColor = hex(throat);
            const petalColor = hex(color);
            const edgeColor = hex(edge);

            if (u < .45) {
                return mixColor(
                    throatColor,
                    petalColor,
                    smooth(0, .45, u)
                );
            }

            return mixColor(
                petalColor,
                edgeColor,
                smooth(.45, 1, u)
            );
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

                const c0 = [...colorAt((u0 + u1) / 2), 1];
                const c1 = [...colorAt(u1), 1];

                quad(p00, p10, p11, p01, c0, c1, c1, c0);
            }
        }

        // Fine central petal vein
        const vein = [];

        for (let i = 0; i <= 18; i++) {
            const u = .06 + i / 18 * .88;
            const p = point(u, .5);

            vein.push(
                transformed(p[0], p[1], ox, oy, angle)
            );
        }

        for (let i = 1; i < vein.length; i++) {
            line(
                vein[i - 1],
                vein[i],
                1.6,
                [...hex(veinColor), open > .2 ? .48 : .28]
            );
        }

        if (spots && open > .6) {
            for (let i = 0; i < 4; i++) {
                const u = .18 + (rnd[i] || .5) * .22;
                const v = .2 + (rnd[i + 4] || .5) * .6;

                const p = transformed(
                    ...point(u, v), ox, oy, angle
                );

                disk(
                    p[0], p[1],
                    2.5, 2.5,
                    [.43, .06, .16, (open - .6) * 1.4],
                    8
                );
            }
        }
    }

    /* =========================================
       LEAF MESH
    ========================================= */

    function leafMesh(ox, oy, angle, L, W, bend, tint = 0) {
        const dark = LEAF_DARK;
        const mid = LEAF_MID;

        const rows = 22;
        const cols = isMobile() ? 5 : 8;

        const point = (u, v) => {
            const width = Math.sin(Math.PI * u) * W * (.8 + .2 * u);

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

                const c0 = [...mixColor(hex(dark), hex(mid), u0), 1];
                const c1 = [...mixColor(hex(mid), hex(LEAF_LIGHT), u1), 1];

                quad(p00, p10, p11, p01, c0, c1, c1, c0);
            }
        }

        const a = transformed(0, 0, ox, oy, angle);

        const b = transformed(
            L * .92,
            bend * .85,
            ox,
            oy,
            angle
        );

        line(a, b, 1.5, [.78, .78, .59, .45]);
    }

    /* =========================================
       BOUQUET CONSTRUCTION
    ========================================= */

    const STEM_DUR = 2.6;
    const LEAF_START = 1;
    const BUD_START = 2.2;
    const BLUSH_START = 3.6;

    const OPEN_START = 5;
    const OPEN_GAP = .85;
    const OPEN_DUR = 3.2;

    function buildScene() {
        const random = rng(11);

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
            const bx = 485 + random() * 30;

            const stem = [
                [bx, 1090],
                [bx + (tx - bx) * .1, 860],
                [lerp(bx, tx, .7), ty + 220],
                [tx, ty]
            ];

            const stemRef = {
                pts: stem,
                start: random() * .4
            };

            S.stems.push(stemRef);

            const count = 5 + Math.floor(random() * 3);

            for (let i = 0; i < count; i++) {
                const t = .22 + (i / count) * .5 + random() * .04;
                const side = i % 2 ? 1 : -1;

                S.leaves.push({
                    stem,
                    t,
                    side,
                    len: 85 + random() * 55,
                    w: 13 + random() * 6,
                    spread: rad(28 + random() * 26),
                    start: LEAF_START + t * 1.5 + random() * .3,
                    tint: random()
                });
            }

            S.buds.push({
                stem,
                stemRef,
                at: 1,
                ped: null,
                dir: rad(-90 + (tx - 500) * .01)
            });

            for (let k = 0; k < sides; k++) {
                const side = k % 2 ? 1 : -1;
                const at = .82 + random() * .12;

                const base = bez(stem, at);

                const angle = rad(
                    -90 + (tx - 500) * .1 +
                    side * (30 + random() * 25)
                );

                const len = 40 + random() * 45;

                const end = [
                    base[0] + Math.cos(angle) * len,
                    base[1] + Math.sin(angle) * len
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
                    dir: angle
                });
            }
        }

        const order = S.buds
            .map((_, i) => i)
            .sort(() => random() - .5);

        order.forEach((index, rank) => {
            const b = S.buds[index];

            b.len = 120 + random() * 40;
            b.width = 19 + random() * 5;

            b.squash = .6 + random() * .25;
            b.twist = (random() - .5) * .8;

            b.droop = rad(
                (b.dir > rad(-90) ? 1 : -1) *
                (15 + random() * 20)
            );

            b.colorIdx = rank;
            b.rnd = Array.from({ length: 12 }, random);

            b.grow = BUD_START + random() * 1.2;

            if (rank < 7) {
                b.maxOpen = 1;
                b.blush = 1;
                b.openAt = OPEN_START + rank * OPEN_GAP + random() * .3;
            } else if (rank < 11) {
                b.maxOpen = .08;
                b.blush = .8;
                b.openAt = OPEN_START + 2 + random() * 4;
            } else {
                b.maxOpen = 0;
                b.blush = .1 + random() * .2;
                b.openAt = Infinity;
                b.len *= .75;
            }
        });

        addFillers(S);

        return S;
    }

    /* =========================================
       DECORATIVE FILLERS
    ========================================= */

    function addFillers(S) {
        const random = rng(29);

        S.ruscus = [];
        S.gyp = [];

        function sprig(base, angle, len, start, depth) {
            const end = [
                base[0] + Math.cos(angle) * len,
                base[1] + Math.sin(angle) * len
            ];

            const bend = (random() - .5) * len * .3;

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
                let t = .2 + random() * .08, i = 0;
                t <= 1;
                t += .075 + random() * .035, i++
            ) {
                leaves.push({
                    t,
                    side: i % 2 ? 1 : -1,
                    len: 34 + random() * 18,
                    w: 10 + random() * 4,
                    tint: random()
                });
            }

            leaves.push({
                t: 1,
                side: 0,
                len: 46 + random() * 16,
                w: 11,
                tint: random()
            });

            S.ruscus.push({
                pts,
                leaves,
                start
            });

            if (depth > 0) {
                for (let k = 0; k < 2; k++) {
                    const t = .35 + random() * .35;
                    const p = bez(pts, t);
                    const side = k ? 1 : -1;

                    sprig(
                        p,
                        angle + side * rad(25 + random() * 20),
                        len * (.4 + random() * .2),
                        start + t * 1.4,
                        depth - 1
                    );
                }
            }
        }

        const ends = [
            [210, 560],
            [270, 340],
            [420, 215],
            [600, 205],
            [750, 320],
            [810, 560]
        ];

        for (const end of ends) {
            const base = [
                490 + random() * 20,
                820 - random() * 40
            ];

            const angle = Math.atan2(
                end[1] - base[1],
                end[0] - base[0]
            );

            sprig(
                base,
                angle,
                Math.hypot(end[0] - base[0], end[1] - base[1]),
                .6 + random() * .8,
                0
            );
        }

        const clouds = [
            [340, 460], [660, 430], [500, 330],
            [280, 610], [740, 610], [450, 610],
            [590, 640], [400, 340], [620, 340],
            [520, 520]
        ];

        clouds.forEach(([cx, cy], ci) => {
            const base = [
                485 + random() * 30,
                1000 + random() * 60
            ];

            const start = 2.4 + ci * .12 + random() * .4;

            const outward = Math.atan2(
                cy - 620,
                cx - 500
            );

            const segs = [];
            const flowers = [];

            function branch(x, y, angle, len, depth, t) {
                const x2 = x + Math.cos(angle) * len;
                const y2 = y + Math.sin(angle) * len;

                segs.push({
                    x, y, x2, y2, t,
                    w: 1.5 + depth * .8
                });

                const t2 = t + .18;

                if (depth === 0) {
                    flowers.push({
                        x: x2,
                        y: y2,
                        s: 4.5 + random() * 3.5,
                        t: t2 + random() * .3,
                        puffs: 2 + Math.floor(random() * 2)
                    });

                    return;
                }

                if (depth < 3 && random() < .75) {
                    flowers.push({
                        x: x2,
                        y: y2,
                        s: 3.5 + random() * 2.5,
                        t: t2 + random() * .3,
                        puffs: 1
                    });
                }

                const kids = 2 + (random() < .45 ? 1 : 0);

                for (let k = 0; k < kids; k++) {
                    const spread = rad(
                        lerp(-70, 70, k / (kids - 1 || 1)) +
                        (random() - .5) * 30
                    );

                    const target = lerp(
                        angle + spread,
                        outward,
                        .25
                    );

                    branch(
                        x2,
                        y2,
                        target,
                        len * (.4 + random() * .45),
                        depth - 1,
                        t2
                    );
                }
            }

            const main = [
                base,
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
                40 + random() * 10,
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

    /* =========================================
       ANIMATION STATES
    ========================================= */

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

        return { grow, blush, open };
    }

    /* =========================================
       DRAW STEMS AND LEAVES
    ========================================= */

    function drawStem(st) {
        curve(
            st.pts,
            stemProgress(st),
            9,
            [.19, .31, .20, 1]
        );
    }

    function drawLeaf(lf) {
        const p = easeOut(prog(T, lf.start, 1.4));

        if (!p) return;

        const a = bez(lf.stem, lf.t);
        const q = wind(...a);

        const angle =
            bezAngle(lf.stem, lf.t) +
            lf.side * lf.spread * (.4 + .6 * p);

        leafMesh(
            q[0],
            q[1],
            angle,
            lf.len * p,
            lf.w * (.4 + .6 * p),
            lf.side * lf.len * p * .18,
            lf.tint
        );
    }

    /* =========================================
       DRAW LILIES
    ========================================= */

    function drawBud(b, palette) {
        const sp = stemProgress(b.stemRef);

        if (b.ped) {
            if (sp < b.at) return;

            const pp = easeOut(
                prog(T, b.stemRef.start + STEM_DUR * b.at, 1)
            );

            curve(b.ped, pp, 5, [.30, .42, .24, 1]);

            if (pp < .6) return;
        } else if (sp < .98) {
            return;
        }

        const { grow, blush, open } = budState(b);

        if (!grow) return;

        const base = b.ped
            ? b.ped[3]
            : bez(b.stem, 1);

        const q = wind(...base);

        const budColor = mixHex(
            "#9cc63e",
            palette.blush,
            blush
        );

        const color = mixHex(
            budColor,
            palette.petal,
            smooth(.05, .45, open)
        );

        const edgeColor = mixHex(
            mixHex("#b4d860", palette.blush, blush),
            palette.edge,
            smooth(.05, .45, open)
        );

        const throat = mixHex(
            "#8fbf3a",
            palette.throat,
            open
        );

        const L = b.len * (.3 + .7 * grow) * (1 + .3 * open);
        const W = b.width * (.6 + .4 * grow) * (1 + 1.4 * open);

        disk(
            q[0], q[1],
            9, 7,
            [.30, .42, .24, 1],
            12
        );

        for (const k of [3, 1, -1, 2, -2, 0]) {
            const angle =
                b.dir +
                b.droop * open +
                b.twist * open +
                rad(k * 60) * open;

            petalMesh(
                q[0],
                q[1],
                angle,
                L * (1 + (b.rnd[(k + 3) % 12] - .5) * .12 * open),
                W,
                color,
                edgeColor,
                throat,
                open,
                k === 0 ? .3 : (Math.sign(k) || 1),
                palette.vein,
                palette.spots,
                b.rnd
            );
        }

        const st = smooth(.55, 1, open);

        if (st > 0) {
            for (let i = 0; i < 6; i++) {
                const angle = rad(-28 + i * 11);

                const len =
                    L * .72 * st * (.92 + b.rnd[i] * .16);

                const end = [
                    q[0] + Math.cos(angle) * len * Math.cos(b.dir) -
                    Math.sin(angle) * len * Math.sin(b.dir),

                    q[1] + Math.sin(angle) * len * Math.cos(b.dir) +
                    Math.cos(angle) * len * Math.sin(b.dir)
                ];

                line(q, end, 2.6, [.82, .78, .61, 1]);

                disk(
                    end[0], end[1],
                    9, 3.7,
                    rgba(palette.anther),
                    12
                );
            }

            const pl = L * .82 * st;

            const end = [
                q[0] + Math.cos(b.dir) * pl,
                q[1] + Math.sin(b.dir) * pl
            ];

            line(q, end, 3.5, [.81, .78, .59, 1]);

            disk(
                end[0], end[1],
                6, 6,
                [.72, .60, .34, 1],
                12
            );
        }
    }

    /* =========================================
       RUSCUS
    ========================================= */

    function drawRuscus(S) {
        for (const sprig of S.ruscus) {
            const p = easeOut(prog(T, sprig.start, 2.2));

            if (!p) continue;

            curve(sprig.pts, p, 4, [.27, .36, .23, 1]);

            for (const lf of sprig.leaves) {
                const lp = easeOut(
                    prog(p, lf.t - .04, .22)
                );

                if (!lp) continue;

                const a = bez(sprig.pts, lf.t);
                const q = wind(...a);

                const angle =
                    bezAngle(sprig.pts, lf.t) +
                    lf.side * rad(38);

                leafMesh(
                    q[0],
                    q[1],
                    angle,
                    lf.len * lp,
                    lf.w * lp,
                    lf.side * lf.len * lp * .08,
                    lf.tint
                );
            }
        }
    }

    /* =========================================
       GYPSOPHILA
    ========================================= */

    function drawGyp(S, front) {
        for (const cloud of S.gyp) {
            if (cloud.front !== front) continue;

            const p = prog(T, cloud.start, 3.2);

            if (!p) continue;

            curve(
                cloud.main,
                easeOut(Math.min(1, p * 3)),
                3,
                [.40, .46, .34, 1]
            );

            const local = p * 3.2 - .6;

            for (const segment of cloud.segs) {
                const k = clamp(
                    (local - segment.t) / .25,
                    0,
                    1
                );

                if (!k) continue;

                const a = wind(segment.x, segment.y);

                const b = wind(
                    lerp(segment.x, segment.x2, k),
                    lerp(segment.y, segment.y2, k)
                );

                line(
                    a,
                    b,
                    segment.w,
                    [.43, .48, .36, 1]
                );
            }

            for (const flower of cloud.flowers) {
                const k = easeOut(
                    clamp((local - flower.t) / .5, 0, 1)
                );

                if (!k) continue;

                const q = wind(flower.x, flower.y);

                const tw = .88 + .12 * Math.sin(
                    T * 2.5 + flower.x * .3
                );

                for (let i = 0; i < flower.puffs; i++) {
                    disk(
                        q[0] + (i - (flower.puffs - 1) / 2) * flower.s * .9,
                        q[1] - (i % 2) * flower.s * .6,
                        flower.s * k,
                        flower.s * k,
                        [.98, .97, .93, tw],
                        10
                    );
                }
            }
        }
    }

    /* =========================================
       BOUQUET RENDER
    ========================================= */

    function render() {
        if (!gl || !scene || destroyed) return;

        vertices.length = 0;

        drawRuscus(scene);
        drawGyp(scene, false);

        for (const stem of scene.stems) {
            drawStem(stem);
        }

        for (const leaf of scene.leaves) {
            drawLeaf(leaf);
        }

        const sorted = scene.buds.slice().sort(
            (a, b) =>
                budState(a).open - budState(b).open ||
                (a.openAt - b.openAt || 0)
        );

        for (const bud of sorted) {
            drawBud(bud, PALETTE);
        }

        drawGyp(scene, true);

        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.viewport(
            WORLD_VIEW.x,
            WORLD_VIEW.y,
            WORLD_VIEW.width,
            WORLD_VIEW.height
        );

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

    /* =========================================
       ANIMATION LOOP
    ========================================= */

    function frame(now) {
        if (!running || destroyed) return;

        animationId = requestAnimationFrame(frame);

        const frameInterval = 1000 / targetFPS;

        if (now - lastFrame < frameInterval) return;

        lastFrame = now;
        T = Math.max(0, (now - startTime) / 1000);

        render();
    }

    function start(sceneName = "transformation") {
        if (!initialized || destroyed) return;

        stop();

        running = true;

        // The flower is already blooming when the wish appears.
        T = sceneName === "wish" ? 13 : 0;

        startTime = performance.now() - T * 1000;
        lastFrame = 0;

        updateViewport();

        render();

        animationId = requestAnimationFrame(frame);
    }

    function stop() {
        running = false;

        if (animationId !== null) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
    }

    function reset() {
        stop();

        T = 0;
        startTime = 0;
        lastFrame = 0;

        if (gl && !destroyed) {
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
        }
    }

    /* =========================================
       RESIZE / DEVICE CHANGES
    ========================================= */

    function handleResize() {
        if (!initialized || destroyed) return;

        updateViewport();

        if (running) {
            render();
        }
    }

    /* =========================================
       WEBGL RESOURCE CLEANUP
    ========================================= */

    function destroy() {
        stop();

        if (!gl) return;

        if (buffer) gl.deleteBuffer(buffer);
        if (vao) gl.deleteVertexArray(vao);
        if (program) gl.deleteProgram(program);

        destroyed = true;
        initialized = false;
    }

    /* =========================================
       MODULE INTERFACE
    ========================================= */

    const flowerModule = {
        init(controller) {
            if (initialized) return;

            api = controller;

            try {
                initializeRenderer();

                window.addEventListener(
                    "resize",
                    handleResize,
                    { passive: true }
                );

                canvas.addEventListener(
                    "webglcontextlost",
                    event => {
                        event.preventDefault();
                        stop();

                        console.warn(
                            "Flower renderer: WebGL context lost."
                        );
                    }
                );

                canvas.addEventListener(
                    "webglcontextrestored",
                    () => {
                        console.warn(
                            "Flower renderer: WebGL context restored. Reload the experience to reinitialize."
                        );
                    }
                );

                console.log(
                    "Flower engine initialized successfully."
                );

            } catch (error) {
                console.error(
                    "Flower engine initialization failed:",
                    error
                );
            }
        },

        start,

        stop,

        reset,

        destroy,

        getState() {
            return {
                initialized,
                running,
                time: T,
                fps: targetFPS
            };
        }
    };

    // Register with the main experience controller.
    if (window.BTY) {
        window.BTY.register("flower", flowerModule);
    } else {
        window.addEventListener(
            "bty:ready",
            () => window.BTY?.register("flower", flowerModule),
            { once: true }
        );
    }

})();
