

const Flower = (() => {
    let initialized = false;

    const particles = [];

    const COLORS = {
        petalPink: [0.95, 0.43, 0.59],
        petalLight: [1.0, 0.72, 0.77],
        petalWhite: [1.0, 0.88, 0.86],
        petalDeep: [0.65, 0.16, 0.34],
        center: [0.95, 0.68, 0.27],
        pollen: [1.0, 0.85, 0.35],
        stem: [0.22, 0.58, 0.35],
        leaf: [0.16, 0.48, 0.30],
        leafLight: [0.34, 0.69, 0.40]
    };

    function random(min, max) {
        return min + Math.random() * (max - min);
    }

    function addPoint(x, y, z, color, size) {
        particles.push(
            x, y, z,
            color[0], color[1], color[2],
            size
        );
    }

    function mixColor(a, b, amount) {
        return [
            a[0] + (b[0] - a[0]) * amount,
            a[1] + (b[1] - a[1]) * amount,
            a[2] + (b[2] - a[2]) * amount
        ];
    }

    // Creates a curved lily petal.
    function createPetal(angle, length, width, color) {
        const segments = 38;
        const across = 15;

        for (let i = 0; i <= segments; i++) {
            const t = i / segments;

            // Petal gradually widens and narrows.
            const shape = Math.pow(Math.sin(Math.PI * t), 0.72);

            const petalWidth = width * shape;

            // Slightly curled petal tip.
            const height =
                0.10 +
                t * length * 0.68 +
                Math.sin(t * Math.PI) * 0.28;

            const outward =
                0.12 +
                t * length * 0.42;

            for (let j = 0; j <= across; j++) {
                const side = (j / across) * 2 - 1;

                const localX = side * petalWidth;

                const folded =
                    Math.sin(side * Math.PI) *
                    shape *
                    0.12;

                const radial = outward + folded;

                const x =
                    Math.cos(angle) * radial -
                    Math.sin(angle) * localX;

                const z =
                    Math.sin(angle) * radial +
                    Math.cos(angle) * localX;

                const y =
                    height +
                    Math.abs(side) * shape * 0.10;

                const edge = Math.abs(side);

                let finalColor = mixColor(
                    COLORS.petalLight,
                    color,
                    edge * 0.72
                );

                // Darker colour near the petal base.
                if (t < 0.28) {
                    finalColor = mixColor(
                        COLORS.petalDeep,
                        finalColor,
                        t / 0.28
                    );
                }

                // Small natural colour variation.
                finalColor = mixColor(
                    finalColor,
                    COLORS.petalWhite,
                    random(0, 0.10)
                );

                addPoint(
                    x,
                    y,
                    z,
                    finalColor,
                    random(1.2, 2.2)
                );
            }
        }
    }

    // Small glowing details in the middle.
    function createFlowerCenter() {
        for (let i = 0; i < 180; i++) {
            const angle = random(0, Math.PI * 2);
            const radius = random(0.02, 0.18);

            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            const y = random(0.08, 0.22);

            addPoint(
                x,
                y,
                z,
                mixColor(
                    COLORS.center,
                    COLORS.pollen,
                    random(0, 0.6)
                ),
                random(1.5, 3.2)
            );
        }
    }

    // Six delicate stamens extending from the flower.
    function createStamens() {
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;

            const startX = Math.cos(angle) * 0.07;
            const startZ = Math.sin(angle) * 0.07;

            const endX = Math.cos(angle) * random(0.38, 0.56);
            const endZ = Math.sin(angle) * random(0.38, 0.56);

            const endY = random(0.38, 0.57);

            for (let j = 0; j <= 18; j++) {
                const t = j / 18;

                const x = startX + (endX - startX) * t;
                const z = startZ + (endZ - startZ) * t;
                const y = 0.15 + (endY - 0.15) * t;

                addPoint(
                    x, y, z,
                    mixColor(
                        COLORS.center,
                        COLORS.pollen,
                        t
                    ),
                    random(1.2, 2.0)
                );
            }

            // Pollen at the tip.
            for (let j = 0; j < 16; j++) {
                addPoint(
                    endX + random(-0.035, 0.035),
                    endY + random(-0.035, 0.035),
                    endZ + random(-0.035, 0.035),
                    COLORS.pollen,
                    random(1.8, 3.2)
                );
            }
        }
    }

    // Curved stem made from tiny particles.
    function createStem() {
        for (let i = 0; i <= 120; i++) {
            const t = i / 120;

            const y = -2.65 + t * 2.85;

            const curve =
                Math.sin(t * Math.PI * 1.2) * 0.12;

            const x = curve;

            for (let j = 0; j < 5; j++) {
                const angle = (j / 5) * Math.PI * 2;

                const radius = 0.035;

                addPoint(
                    x + Math.cos(angle) * radius,
                    y,
                    Math.sin(angle) * radius,
                    mixColor(
                        COLORS.stem,
                        COLORS.leafLight,
                        random(0, 0.25)
                    ),
                    random(1.2, 1.8)
                );
            }
        }
    }

    // Long, pointed leaves with curved surfaces.
    function createLeaf(side, startY, length, angle) {
        const segments = 48;
        const across = 12;

        for (let i = 0; i <= segments; i++) {
            const t = i / segments;

            const shape = Math.pow(
                Math.sin(Math.PI * t),
                0.65
            );

            const leafWidth = shape * 0.24;

            const distance = t * length;

            const centerX =
                side * distance * Math.cos(angle);

            const centerY =
                startY + distance * Math.sin(angle) * 0.5;

            for (let j = 0; j <= across; j++) {
                const sidePosition =
                    (j / across) * 2 - 1;

                const x =
                    centerX +
                    sidePosition * leafWidth;

                const y =
                    centerY +
                    Math.abs(sidePosition) * shape * 0.06;

                const z =
                    Math.sin(t * Math.PI) * 0.10;

                addPoint(
                    x,
                    y,
                    z,
                    mixColor(
                        COLORS.leaf,
                        COLORS.leafLight,
                        random(0, 0.5)
                    ),
                    random(1.1, 1.9)
                );
            }
        }
    }

    function createFlower() {
        particles.length = 0;

        // Six petals arranged around the flower.
        for (let i = 0; i < 6; i++) {
            const angle =
                (i / 6) * Math.PI * 2;

            const color =
                i % 2 === 0
                    ? COLORS.petalPink
                    : COLORS.petalLight;

            createPetal(
                angle,
                random(1.65, 1.95),
                random(0.35, 0.46),
                color
            );
        }

        createFlowerCenter();
        createStamens();
        createStem();

        // Leaves growing from different points on the stem.
        createLeaf(-1, -1.65, 1.15, 0.18);
        createLeaf(1, -1.05, 1.05, 0.24);
        createLeaf(-1, -0.45, 0.78, 0.20);
    }

    function initialize() {
        if (initialized) return;

        const canvas = document.getElementById("flower-canvas");

        if (!canvas) {
            console.error("Flower canvas not found.");
            return;
        }

        try {
            WebGL.init(canvas);

            createFlower();

            WebGL.addParticles(
                "lily-flower",
                particles
            );

            initialized = true;
        } catch (error) {
            console.error("Flower initialization failed:", error);
        }
    }

    function destroy() {
        if (!initialized) return;

        WebGL.removeParticles("lily-flower");
        WebGL.destroy();

        initialized = false;
    }

    return {
        initialize,
        destroy
    };
})();

window.initializeFlower = Flower.initialize;
window.destroyFlower = Flower.destroy;
