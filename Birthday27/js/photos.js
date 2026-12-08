
const Photos = (() => {
    const $ = (id) => document.getElementById(id);

    const characters = "@#W$9876543210?!abc;:+=-,._ ";

    let images = [];
    let currentIndex = 0;
    let animationFrame = null;

    const wait = (ms) =>
        new Promise(resolve => setTimeout(resolve, ms));

    // Load the birthday photos.
    async function loadImages(sources) {
        images = [];

        for (const source of sources) {
            const image = new Image();
            image.src = source;

            try {
                await new Promise((resolve, reject) => {
                    image.onload = resolve;
                    image.onerror = reject;
                });

                images.push(image);
            } catch (error) {
                console.warn("Could not load photo:", source);
            }
        }

        console.log(`${images.length} birthday photos loaded.`);
        return images.length;
    }

    // Prepare the ASCII canvas.
    function createCanvas() {
        const canvas = $("photo-ascii-canvas");

        if (!canvas) return null;

        const width = Math.max(1, canvas.clientWidth);
        const height = Math.max(1, canvas.clientHeight);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        const ctx = canvas.getContext("2d");

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        return { canvas, ctx, width, height };
    }

    // Display a photograph.
    function showPhoto(index) {
        if (!images.length) return;

        currentIndex = Math.max(
            0,
            Math.min(index, images.length - 1)
        );

        const display = $("photo-display");
        const image = images[currentIndex];

        if (!display || !image) return;

        display.innerHTML = "";

        const element = document.createElement("img");

        element.src = image.src;
        element.alt = "A birthday memory";
        element.draggable = false;

        display.appendChild(element);

        const canvas = $("photo-ascii-canvas");

        if (canvas) {
            canvas.style.opacity = "0";
        }
    }

    // Draw the photograph into an offscreen canvas.
    function prepareImage(image, width, height) {
        const offscreen = document.createElement("canvas");
        const ctx = offscreen.getContext("2d");

        offscreen.width = width;
        offscreen.height = height;

        const scale = Math.min(
            width / image.width,
            height / image.height
        );

        const drawWidth = image.width * scale;
        const drawHeight = image.height * scale;

        const x = (width - drawWidth) / 2;
        const y = (height - drawHeight) / 2;

        ctx.fillStyle = "#050509";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(image, x, y, drawWidth, drawHeight);

        return ctx.getImageData(0, 0, width, height);
    }

    // Convert the image into ASCII characters.
    async function transformToAscii(duration = 4500) {
        if (!images.length) return;

        const image = images[currentIndex];
        const setup = createCanvas();

        if (!setup || !image) return;

        const { canvas, ctx, width, height } = setup;

        const cellWidth = width < 500 ? 7 : 9;
        const cellHeight = cellWidth * 1.65;

        const columns = Math.ceil(width / cellWidth);
        const rows = Math.ceil(height / cellHeight);

        const sampleWidth = Math.max(1, columns);
        const sampleHeight = Math.max(1, rows);

        const imageData = prepareImage(
            image,
            sampleWidth,
            sampleHeight
        );

        const pixels = imageData.data;
        const total = columns * rows;

        const fontSize = cellWidth * 1.1;

        ctx.font = `${fontSize}px monospace`;
        ctx.textBaseline = "top";

        canvas.style.opacity = "1";

        const start = performance.now();

        return new Promise(resolve => {
            function draw(now) {
                const progress = Math.min(
                    1,
                    (now - start) / duration
                );

                const revealed = Math.floor(total * progress);

                ctx.clearRect(0, 0, width, height);

                for (let i = 0; i < revealed; i++) {
                    const column = i % columns;
                    const row = Math.floor(i / columns);

                    const pixelIndex =
                        (row * sampleWidth + column) * 4;

                    const red = pixels[pixelIndex];
                    const green = pixels[pixelIndex + 1];
                    const blue = pixels[pixelIndex + 2];

                    const brightness =
                        red * 0.299 +
                        green * 0.587 +
                        blue * 0.114;

                    const characterIndex = Math.floor(
                        (brightness / 255) *
                        (characters.length - 1)
                    );

                    const character =
                        characters[characterIndex];

                    ctx.fillStyle =
                        `rgb(${red}, ${green}, ${blue})`;

                    ctx.fillText(
                        character,
                        column * cellWidth,
                        row * cellHeight
                    );
                }

                if (progress < 1) {
                    animationFrame = requestAnimationFrame(draw);
                } else {
                    animationFrame = null;
                    resolve();
                }
            }

            animationFrame = requestAnimationFrame(draw);
        });
    }

    // Play every loaded photograph.
    async function playSequence() {
        if (!images.length) {
            console.warn("No birthday photos have been loaded.");
            window.enterMemories?.();
            return;
        }

        for (let i = 0; i < images.length; i++) {
            showPhoto(i);

            await wait(1200);
            await transformToAscii(4500);
            await wait(1800);
        }

        window.enterMemories?.();
    }

    function nextPhoto() {
        if (!images.length) return;

        currentIndex = (currentIndex + 1) % images.length;
        showPhoto(currentIndex);
    }

    function destroy() {
        if (animationFrame !== null) {
            cancelAnimationFrame(animationFrame);
            animationFrame = null;
        }

        images = [];
    }

    return {
        loadImages,
        showPhoto,
        transformToAscii,
        nextPhoto,
        playSequence,
        destroy
    };
})();

window.loadBirthdayPhotos = Photos.loadImages;
window.showBirthdayPhoto = Photos.showPhoto;
window.transformPhotoToAscii = Photos.transformToAscii;
window.nextBirthdayPhoto = Photos.nextPhoto;
window.playBirthdayPhotoSequence = Photos.playSequence;
