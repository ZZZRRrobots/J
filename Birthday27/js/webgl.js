
const WebGL = (() => {
    let canvas;
    let gl;
    let program;
    let animationId;

    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let startTime = 0;

    const objects = new Map();

    const vertexShaderSource = `
        attribute vec3 aPosition;
        attribute vec3 aColor;
        attribute float aSize;

        uniform mat4 uProjection;
        uniform mat4 uView;
        uniform float uTime;
        uniform float uPixelRatio;

        varying vec3 vColor;
        varying float vAlpha;

        void main() {
            vec3 position = aPosition;

            position.x += sin(uTime * 0.7 + position.y * 2.0) * 0.008;
            position.y += cos(uTime * 0.5 + position.x * 2.0) * 0.008;

            vec4 viewPosition = uView * vec4(position, 1.0);
            gl_Position = uProjection * viewPosition;

            float depth = max(1.0, -viewPosition.z);

            gl_PointSize = clamp(
                aSize * uPixelRatio * (30.0 / depth),
                1.0,
                28.0
            );

            vColor = aColor;
            vAlpha = clamp(2.0 / depth, 0.25, 1.0);
        }
    `;

    const fragmentShaderSource = `
        precision mediump float;

        varying vec3 vColor;
        varying float vAlpha;

        void main() {
            vec2 point = gl_PointCoord - vec2(0.5);
            float distanceFromCenter = length(point);

            if (distanceFromCenter > 0.5) {
                discard;
            }

            float glow = exp(-distanceFromCenter * 8.0);

            float core = 1.0 - smoothstep(
                0.0,
                0.18,
                distanceFromCenter
            );

            vec3 color = vColor * (0.65 + glow * 0.8);

            gl_FragColor = vec4(
                color,
                vAlpha * (0.25 + glow * 0.75) + core * 0.2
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

        if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
            throw new Error(
                "Program linking failed: " +
                gl.getProgramInfoLog(shaderProgram)
            );
        }

        gl.deleteShader(vertexShader);
        gl.deleteShader(fragmentShader);

        return shaderProgram;
    }

    function resize() {
        if (!canvas || !gl) return;

        const rect = canvas.getBoundingClientRect();

        width = rect.width || window.innerWidth;
        height = rect.height || window.innerHeight;

        pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.floor(width * pixelRatio);
        canvas.height = Math.floor(height * pixelRatio);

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

    function addParticles(name, data, mode) {
        if (!gl || !program) return;

        removeParticles(name);

        const buffer = createParticleBuffer(data);

        objects.set(name, {
            buffer,
            count: data.length / 7,
            mode: mode || gl.POINTS
        });
    }

    function removeParticles(name) {
        const object = objects.get(name);

        if (!object) return;

        gl.deleteBuffer(object.buffer);
        objects.delete(name);
    }

    function drawObject(object) {
        gl.bindBuffer(gl.ARRAY_BUFFER, object.buffer);

        const stride = 7 * Float32Array.BYTES_PER_ELEMENT;

        const position = gl.getAttribLocation(program, "aPosition");
        const color = gl.getAttribLocation(program, "aColor");
        const size = gl.getAttribLocation(program, "aSize");

        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 3, gl.FLOAT, false, stride, 0);

        gl.enableVertexAttribArray(color);
        gl.vertexAttribPointer(color, 3, gl.FLOAT, false, stride, 12);

        gl.enableVertexAttribArray(size);
        gl.vertexAttribPointer(size, 1, gl.FLOAT, false, stride, 24);

        gl.drawArrays(object.mode, 0, object.count);
    }

    function render(now) {
        if (!gl || !program) return;

        const time = (now - startTime) / 1000;

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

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

        // Camera now faces the flower from the correct direction.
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

        for (const object of objects.values()) {
            drawObject(object);
        }

        animationId = requestAnimationFrame(render);
    }

    function init(canvasElement) {
        if (gl) destroy();

        canvas = canvasElement;

        gl = canvas.getContext("webgl", {
            alpha: true,
            antialias: true,
            depth: true,
            preserveDrawingBuffer: false
        });

        if (!gl) {
            throw new Error("WebGL is not supported on this device.");
        }

        resize();

        window.addEventListener("resize", resize);

        program = createProgram();

        startTime = performance.now();

        animationId = requestAnimationFrame(render);

        return true;
    }

    function destroy() {
        cancelAnimationFrame(animationId);

        if (gl) {
            for (const name of objects.keys()) {
                removeParticles(name);
            }

            if (program) {
                gl.deleteProgram(program);
            }
        }

        window.removeEventListener("resize", resize);

        canvas = null;
        gl = null;
        program = null;
        animationId = null;
    }

    return {
        init,
        addParticles,
        removeParticles,
        destroy,
        getContext: () => gl,
        getSize: () => ({ width, height, pixelRatio })
    };
})();
