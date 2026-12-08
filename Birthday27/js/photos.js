
const Photos = (() => {
    let canvas;
    let ctx;
    let images = [];
    let currentIndex = 0;
    let animationId = null;
    let animationProgress = 0;
    let isTransforming = false;

    const ASCII_CHARS = " .,:;irsXA253hMHGS#9B&@";

    const CONFIG = {
        characterWidth: 7,
        characterHeight: 10,
        maxWidth: 650,
        imageQuality: 0.85,
        transformSpeed: 0.008
    };

    function loadImages(sources) {
        images = [];

        return Promise.all(
            sources.map((source) => {
                return new Promise((resolve) => {
                    const image = new Image();

                    image.onload = () => {
                        images.push(image);
                        resolve(image);
                    };

                    image.onerror = () => {
                        console.warn("Could not load image:", source);
                        resolve(null);
                    };

                    image.src = source;
                });
            })
        );
    }

    function createCanvas() {
        canvas = document.getElementById("photo-ascii-canvas");

        if (!canvas) {
            console.warn("Photo ASCII canvas not found.");
            return false;
        }

        ctx = canvas.getContext("2d", {
            willReadFrequently: true
        });

        return true;
    }

    function drawImage(image) {
        if (!ctx || !image) return;

        const scale = Math.min(
            1,
            CONFIG.maxWidth / image.width
        );

        const width = Math.floor(image.width * scale);
        const height = Math.floor(image.height * scale);

        canvas.width = width;
        canvas.height = height;

        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(image, 0, 0, width, height);
    }

    function getAsciiCharacter(brightness) {
        const index = Math.floor(
            (brightness / 255) * (ASCII_CHARS.length - 1)
        );

        return ASCII_CHARS[index];
    }

    function convertToAscii(progress = 1) {
        if (!ctx || !canvas) return;

        const imageData = ctx.getImageData(
            0, 0, canvas.width, canvas.height
        );

        const pixels = imageData.data;

        const columns = Math.floor(
            canvas.width / CONFIG.characterWidth
        );

        const rows = Math.floor(
            canvas.height / CONFIG.characterHeight
        );

        const output = document.createElement("canvas");

        output.width = columns * CONFIG.characterWidth;
        output.height = rows * CONFIG.characterHeight;

        const outputCtx = output.getContext("2d");

        outputCtx.fillStyle = "#080710";
        outputCtx.fillRect(0, 0, output.width, output.height);

        outputCtx.font = `${CONFIG.characterHeight}px monospace`;
        outputCtx.textBaseline = "top";

        const total = columns * rows;
        const visible = Math.floor(total * progress);

        let position = 0;

        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const pixelX = Math.min(
                    column * CONFIG.characterWidth,
                    canvas.width - 1
                );

                const pixelY = Math.min(
                    row * CONFIG.characterHeight,
                    canvas.height - 1
                );

                const index =
                    (pixelY * canvas.width + pixelX) * 4;

                const red = pixels[index];
                const green = pixels[index + 1];
                const blue = pixels[index + 2];

                const brightness =
                    red * 0.299 +
                    green * 0.587 +
                    blue * 0.114;

                const character = position < visible
                    ? getAsciiCharacter(brightness)
                    : " ";

                outputCtx.fillStyle = `rgb(${red},${green},${blue})`;

                outputCtx.fillText(
                    character,
                    column * CONFIG.characterWidth,
                    row * CONFIG.characterHeight
                );

                position++;
            }
        }

        const display = document.getElementById("photo-display");

        if (display) {
            display.replaceChildren(output);
            output.style.width = "100%";
            output.style.height = "auto";
            output.style.display = "block";
            output.style.imageRendering = "pixelated";
        }
    }

    function showPhoto(index = 0) {
        if (!images.length || !createCanvas()) return;

        currentIndex =
            ((index % images.length) + images.length) %
            images.length;

        drawImage(images[currentIndex]);
        animationProgress = 0;
        isTransforming = false;

        const display = document.getElementById("photo-display");

        if (display) {
            display.replaceChildren(images[currentIndex]);
            images[currentIndex].style.width = "100%";
            images[currentIndex].style.height = "auto";
        }
    }

    function transformToAscii() {
        if (!images.length || !createCanvas()) return;

        const image = images[currentIndex];

        if (!image) return;

        drawImage(image);

        isTransforming = true;
        animationProgress = 0;

        cancelAnimationFrame(animationId);

        function animate() {
            animationProgress = Math.min(
                1,
                animationProgress + CONFIG.transformSpeed
            );

            convertToAscii(animationProgress);

            if (animationProgress < 1 && isTransforming) {
                animationId = requestAnimationFrame(animate);
            } else {
                isTransforming = false;
            }
        }

        animationId = requestAnimationFrame(animate);
    }

    function nextPhoto() {
        if (!images.length) return;

        showPhoto(currentIndex + 1);
    }

    function destroy() {
        isTransforming = false;
        cancelAnimationFrame(animationId);
        images = [];
        currentIndex = 0;
    }

    return {
        loadImages,
        showPhoto,
        transformToAscii,
        nextPhoto,
        destroy
    };
})();

window.loadBirthdayPhotos = Photos.loadImages;
window.showBirthdayPhoto = Photos.showPhoto;
window.transformPhotoToAscii = Photos.transformToAscii;
window.nextBirthdayPhoto = Photos.nextPhoto;
          
