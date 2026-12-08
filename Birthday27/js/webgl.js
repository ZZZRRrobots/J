
const WebGL = (() => {
    let canvas = null;
    let gl = null;
    let program = null;
    let glyphTexture = null;
    let animationId = null;

    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let startTime = 0;

    const objects = new Map();

    // Real ASCII characters used by the particle renderer.
    const GLYPHS = "01.:*+x#%@";
    const GLYPH_SIZE = 48;

    // Each particle uses 8 values:
    // x, y, z, red, green, blue, size, glyphIndex

    const vertexShaderSource = `
        attribute vec3 aPosition;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aGlyph;

        uniform mat4 uProjection;
        uniform mat4 uView;
        uniform float uTime;
        uniform float uPixelRatio;

        varying vec3 vColor;
        varying float vAlpha;
        varying float vGlyph;

        void main() {
            vec3 position = aPosition;

            position.x += sin(uTime * 0.7 + position.y * 2.0) * 0.006;
            position.y += cos(uTime * 0.5 + position.x * 2.0) * 0.006;

            vec4 viewPosition = uView * vec4(position, 1.0);

            gl_Position = uProjection * viewPosition;

            float depth = max(1.0, -viewPosition.z);

            gl_PointSize = clamp(
                aSize * uPixelRatio * (30.0 / depth),
                2.0,
                64.0
            );

            vColor = aColor;
            vAlpha = clamp(2.0 / depth, 0.25, 1.0);
            vGlyph = aGlyph;
        }
    `;

    const fragmentShaderSource = `
        precision mediump float;

        uniform sampler2D uGlyphAtlas;
        uniform float uGlyphCount;

        varying vec3 vColor;
        varying float vAlpha;
        varying float vGlyph;

        void main() {
            float glyphIndex = floor(vGlyph + 0.5);

            vec2 uv = vec2(
                (glyphIndex + gl_PointCoord.x) / uGlyphCount,
                1.0 - gl_PointCoord.y
            );

            float glyphAlpha = texture2D(uGlyphAtlas, uv).a;

            if (glyphAlpha < 0.12) {
                discard;
            }

            float glow = glyphAlpha * 0.22;

            vec3 color = vColor * (0.85 + glow);

            gl_FragColor = vec4(
                color,
                glyphAlpha * vAlpha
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

            throw new Error("Shader compilation failed: " + error);
        }

        return shader;
    }

    function createProgram() {
        const vertexShader = compileShader(
            gl.VERTEX_SHADER,
            vertexShaderSource
        );

        const fragmentShader = compileShader(
            gl.FRAGMENT_SHADER,
            fragmentShaderSource
        );

        const shaderProgram = gl.createProgram();

        gl.attachShader(shaderProgram, vertexShader);
        gl.attachShader(shaderProgram, fragmentShader);
        gl.linkProgram(shaderProgram);

        gl.deleteShader(vertexShader);
        gl.deleteShader(fragmentShader);

        if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
            const error = gl.getProgramInfoLog(shaderProgram);
            gl.deleteProgram(shaderProgram);

            throw new Error("Program linking failed: " + error);
        }

        return shaderProgram;
    }

    function createGlyphAtlas() {
        const atlas = document.createElement("canvas");

        atlas.width = GLYPH_SIZE * GLYPHS.length;
        atlas.height = GLYPH_SIZE;

        const context = atlas.getContext("2d");

        context.clearRect(0, 0, atlas.width, atlas.height);
        context.fillStyle = "#ffffff";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.font = "bold 34px monospace";

        for (let i = 0; i < GLYPHS.length; i++) {
            context.fillText(
                GLYPHS[i],
                i * GLYPH_SIZE + GLYPH_SIZE / 2,
                GLYPH_SIZE / 2
            );
        }

        glyphTexture = gl.createTexture();

        gl.bindTexture(gl.TEXTURE_2D, glyphTexture);

        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

        gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            atlas
        );

        gl.texParameteri(
            gl.TEXTURE_2D,
            gl.TEXTURE_MIN_FILTER,
            gl.LINEAR
        );

        gl.texParameteri(
            gl.TEXTURE_2D,
            gl.TEXTURE_MAG_FILTER,
            gl.LINEAR
        );

        gl.texParameteri(
            gl.TEXTURE_2D,
            gl.TEXTURE_WRAP_S,
            gl.CLAMP_TO_EDGE
        );

        gl.texParameteri(
            gl.TEXTURE_2D,
            gl.TEXTURE_WRAP_T,
            gl.CLAMP_TO_EDGE
        );

        gl.bindTexture(gl.TEXTURE_2D, null);
    }

    function resize() {
        if (!canvas || !gl) return;

        const rect = canvas.getBoundingClientRect();

        width = rect.width || window.innerWidth;
        height = rect.height || window.innerHeight;

        pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

        const targetWidth = Math.floor(width * pixelRatio);
        const targetHeight = Math.floor(height * pixelRatio);

        if (
            canvas.width !== targetWidth ||
            canvas.height !== targetHeight
        ) {
            canvas.width = targetWidth;
            canvas.height = targetHeight;
        }

        gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function perspective(fov, aspect, near, far) {
        const f = 1 / Math.tan(fov / 2);
        const range = 1 / (near - far);

        return new Float32Array([
            f / aspect, 0, 0, 0,
            0, f, 0, 0,
            0, 0, (far + near) * range, -1,
            0, 0, 2 * far * near * range, 0
        ]);
    }

    function createViewMatrix(x, y, z) {
        return new Float32Array([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            -x, -y, -z, 1
        ]);
    }

    function createParticleBuffer(data) {
        const buffer = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

        gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array(data),
            gl.STATIC_DRAW
        );

        return buffer;
    }

    function addParticles(name, data) {
        if (!gl || !program) {
            throw new Error("WebGL has not been initialized.");
        }

        if (!data || data.length % 8 !== 0) {
            throw new Error(
                "Particle data must contain groups of 8 values."
            );
        }

        removeParticles(name);

        const buffer = createParticleBuffer(data);

        objects.set(name, {
            buffer,
            count: data.length / 8,
            mode: gl.POINTS
        });
    }

    function updateParticles(name, data) {
        addParticles(name, data);
    }

    function removeParticles(name) {
        const object = objects.get(name);

        if (!object || !gl) return;

        gl.deleteBuffer(object.buffer);
        objects.delete(name);
    }

    function drawObject(object) {
        gl.bindBuffer(gl.ARRAY_BUFFER, object.buffer);

        const stride = 8 * Float32Array.BYTES_PER_ELEMENT;

        const position = gl.getAttribLocation(program, "aPosition");
        const color = gl.getAttribLocation(program, "aColor");
        const size = gl.getAttribLocation(program, "aSize");
        const glyph = gl.getAttribLocation(program, "aGlyph");

        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(
            position, 3, gl.FLOAT, false, stride, 0
        );

        gl.enableVertexAttribArray(color);
        gl.vertexAttribPointer(
            color, 3, gl.FLOAT, false, stride, 12
        );

        gl.enableVertexAttribArray(size);
        gl.vertexAttribPointer(
            size, 1, gl.FLOAT, false, stride, 24
        );

        gl.enableVertexAttribArray(glyph);
        gl.vertexAttribPointer(
            glyph, 1, gl.FLOAT, false, stride, 28
        );

        gl.drawArrays(object.mode, 0, object.count);
    }

    function render(now) {
        if (!gl || !program) return;

        const time = (now - startTime) / 1000;

        gl.clearColor(0, 0, 0, 0);
        gl.clear(
            gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT
        );

        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

        gl.useProgram(program);

        const projection = perspective(
            Math.PI / 3,
            width / Math.max(height, 1),
            0.1,
            100
        );

        const view = createViewMatrix(0, 0, 9);

        gl.uniformMatrix4fv(
            gl.getUniformLocation(program, "uProjection"),
            false,
            projection
        );

        gl.uniformMatrix4fv(
            gl.getUniformLocation(program, "uView"),
            false,
            view
        );

        gl.uniform1f(
            gl.getUniformLocation(program, "uTime"),
            time
        );

        gl.uniform1f(
            gl.getUniformLocation(program, "uPixelRatio"),
            pixelRatio
        );

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, glyphTexture);

        gl.uniform1i(
            gl.getUniformLocation(program, "uGlyphAtlas"),
            0
        );

        gl.uniform1f(
            gl.getUniformLocation(program, "uGlyphCount"),
            GLYPHS.length
        );

        for (const object of objects.values()) {
            drawObject(object);
        }

        animationId = requestAnimationFrame(render);
    }

    function init(canvasElement) {
        if (!canvasElement) {
            throw new Error("A canvas element is required.");
        }

        if (gl) destroy();

        canvas = canvasElement;

        gl = canvas.getContext("webgl", {
            alpha: true,
            antialias: true,
            depth: true,
            preserveDrawingBuffer: false
        });

        if (!gl) {
            canvas = null;
            throw new Error("WebGL is not supported on this device.");
        }

        resize();

        program = createProgram();
        createGlyphAtlas();

        startTime = performance.now();

        window.addEventListener("resize", resize);

        animationId = requestAnimationFrame(render);

        return true;
    }

    function destroy() {
        if (animationId !== null) {
            cancelAnimationFrame(animationId);
        }

        if (gl) {
            for (const object of objects.values()) {
                gl.deleteBuffer(object.buffer);
            }

            objects.clear();

            if (glyphTexture) {
                gl.deleteTexture(glyphTexture);
            }

            if (program) {
                gl.deleteProgram(program);
            }
        }

        window.removeEventListener("resize", resize);

        canvas = null;
        gl = null;
        program = null;
        glyphTexture = null;
        animationId = null;

        width = 0;
        height = 0;
    }

    return {
        init,
        addParticles,
        updateParticles,
        removeParticles,
        destroy,

        getContext: () => gl,

        getSize: () => ({
            width,
            height,
            pixelRatio
        }),

        getGlyphs: () => GLYPHS,
        getGlyphCount: () => GLYPHS.length
    };
})();
        
