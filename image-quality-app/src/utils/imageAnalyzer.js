const MAX_ANALYSIS_DIMENSION = 800;

function resizeForAnalysis(canvas, img) {
  const scale = Math.min(
    MAX_ANALYSIS_DIMENSION / img.width,
    MAX_ANALYSIS_DIMENSION / img.height,
    1
  );
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return ctx;
}

function getPixelData(ctx, width, height) {
  return ctx.getImageData(0, 0, width, height).data;
}

function computeLuminance(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function analyzeSharpness(data, width, height) {
  let laplacianSum = 0;
  let count = 0;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      const center = computeLuminance(data[idx], data[idx + 1], data[idx + 2]);

      const top = computeLuminance(
        data[((y - 1) * width + x) * 4],
        data[((y - 1) * width + x) * 4 + 1],
        data[((y - 1) * width + x) * 4 + 2]
      );
      const bottom = computeLuminance(
        data[((y + 1) * width + x) * 4],
        data[((y + 1) * width + x) * 4 + 1],
        data[((y + 1) * width + x) * 4 + 2]
      );
      const left = computeLuminance(
        data[(y * width + x - 1) * 4],
        data[(y * width + x - 1) * 4 + 1],
        data[(y * width + x - 1) * 4 + 2]
      );
      const right = computeLuminance(
        data[(y * width + x + 1) * 4],
        data[(y * width + x + 1) * 4 + 1],
        data[(y * width + x + 1) * 4 + 2]
      );

      const laplacian = Math.abs(top + bottom + left + right - 4 * center);
      laplacianSum += laplacian;
      count++;
    }
  }

  return count > 0 ? laplacianSum / count : 0;
}

function analyzeNoise(data, width, height) {
  const blockSize = 8;
  let totalVariance = 0;
  let blockCount = 0;

  for (let by = 0; by < height - blockSize; by += blockSize) {
    for (let bx = 0; bx < width - blockSize; bx += blockSize) {
      let sum = 0;
      let sumSq = 0;
      const n = blockSize * blockSize;

      for (let dy = 0; dy < blockSize; dy++) {
        for (let dx = 0; dx < blockSize; dx++) {
          const idx = ((by + dy) * width + (bx + dx)) * 4;
          const lum = computeLuminance(data[idx], data[idx + 1], data[idx + 2]);
          sum += lum;
          sumSq += lum * lum;
        }
      }

      const mean = sum / n;
      const variance = sumSq / n - mean * mean;
      totalVariance += variance;
      blockCount++;
    }
  }

  return blockCount > 0 ? totalVariance / blockCount : 0;
}

function analyzeBrightness(data, length) {
  let totalLum = 0;
  const pixelCount = length / 4;

  for (let i = 0; i < length; i += 4) {
    totalLum += computeLuminance(data[i], data[i + 1], data[i + 2]);
  }

  return totalLum / pixelCount;
}

function analyzeContrast(data, length, meanBrightness) {
  let sumDiffSq = 0;
  const pixelCount = length / 4;

  for (let i = 0; i < length; i += 4) {
    const lum = computeLuminance(data[i], data[i + 1], data[i + 2]);
    sumDiffSq += (lum - meanBrightness) ** 2;
  }

  return Math.sqrt(sumDiffSq / pixelCount);
}

function analyzeColorfulness(data, length) {
  let rgSum = 0;
  let ybSum = 0;
  let rgSqSum = 0;
  let ybSqSum = 0;
  const pixelCount = length / 4;

  for (let i = 0; i < length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const rg = r - g;
    const yb = 0.5 * (r + g) - b;

    rgSum += rg;
    ybSum += yb;
    rgSqSum += rg * rg;
    ybSqSum += yb * yb;
  }

  const rgMean = rgSum / pixelCount;
  const ybMean = ybSum / pixelCount;
  const rgStd = Math.sqrt(rgSqSum / pixelCount - rgMean * rgMean);
  const ybStd = Math.sqrt(ybSqSum / pixelCount - ybMean * ybMean);

  const stdRoot = Math.sqrt(rgStd * rgStd + ybStd * ybStd);
  const meanRoot = Math.sqrt(rgMean * rgMean + ybMean * ybMean);

  return stdRoot + 0.3 * meanRoot;
}

function analyzeEdgeDensity(data, width, height) {
  const threshold = 30;
  let edgePixels = 0;
  let total = 0;

  for (let y = 1; y < height; y++) {
    for (let x = 1; x < width; x++) {
      const idx = (y * width + x) * 4;
      const leftIdx = (y * width + x - 1) * 4;
      const topIdx = ((y - 1) * width + x) * 4;

      const lum = computeLuminance(data[idx], data[idx + 1], data[idx + 2]);
      const lumLeft = computeLuminance(data[leftIdx], data[leftIdx + 1], data[leftIdx + 2]);
      const lumTop = computeLuminance(data[topIdx], data[topIdx + 1], data[topIdx + 2]);

      const gx = Math.abs(lum - lumLeft);
      const gy = Math.abs(lum - lumTop);
      const gradient = Math.sqrt(gx * gx + gy * gy);

      if (gradient > threshold) edgePixels++;
      total++;
    }
  }

  return total > 0 ? edgePixels / total : 0;
}

function computeHistogramEntropy(data, length) {
  const histogram = new Array(256).fill(0);
  const pixelCount = length / 4;

  for (let i = 0; i < length; i += 4) {
    const lum = Math.round(computeLuminance(data[i], data[i + 1], data[i + 2]));
    histogram[Math.min(255, Math.max(0, lum))]++;
  }

  let entropy = 0;
  for (let i = 0; i < 256; i++) {
    if (histogram[i] > 0) {
      const p = histogram[i] / pixelCount;
      entropy -= p * Math.log2(p);
    }
  }

  return entropy;
}

function determineRating(metrics) {
  const { sharpness, noise, brightness, contrast, colorfulness, edgeDensity, entropy, resolution } = metrics;

  const isVeryLowSharpness = sharpness < 1.5;
  const isVeryHighNoise = noise > 2000;
  const isExtremelyDark = brightness < 20;
  const isExtremelyBright = brightness > 240;
  const isVeryLowContrast = contrast < 10;
  const isVeryLowEdges = edgeDensity < 0.01;
  const isVeryLowEntropy = entropy < 2.0;

  let unrecognizableFlags = 0;
  if (isVeryLowSharpness) unrecognizableFlags++;
  if (isVeryHighNoise) unrecognizableFlags++;
  if (isExtremelyDark || isExtremelyBright) unrecognizableFlags++;
  if (isVeryLowContrast) unrecognizableFlags++;
  if (isVeryLowEdges) unrecognizableFlags++;
  if (isVeryLowEntropy) unrecognizableFlags++;

  if (unrecognizableFlags >= 3) {
    return {
      grade: "-A",
      label: "Unrecognizable",
      description: "The image is too degraded to understand its content.",
      color: "#ef4444",
    };
  }

  let qualityScore = 0;
  const maxScore = 100;

  // Resolution scoring (max 25 points)
  const megapixels = resolution.width * resolution.height / 1_000_000;
  if (megapixels >= 2) qualityScore += 25;
  else if (megapixels >= 1) qualityScore += 20;
  else if (megapixels >= 0.5) qualityScore += 15;
  else if (megapixels >= 0.1) qualityScore += 8;
  else qualityScore += 3;

  // Sharpness scoring (max 25 points)
  if (sharpness >= 12) qualityScore += 25;
  else if (sharpness >= 8) qualityScore += 20;
  else if (sharpness >= 5) qualityScore += 15;
  else if (sharpness >= 3) qualityScore += 8;
  else qualityScore += 2;

  // Contrast scoring (max 15 points)
  if (contrast >= 50 && contrast <= 80) qualityScore += 15;
  else if (contrast >= 35 && contrast <= 90) qualityScore += 12;
  else if (contrast >= 20) qualityScore += 8;
  else qualityScore += 2;

  // Brightness scoring (max 10 points)
  if (brightness >= 80 && brightness <= 180) qualityScore += 10;
  else if (brightness >= 50 && brightness <= 210) qualityScore += 7;
  else if (brightness >= 30 && brightness <= 230) qualityScore += 4;
  else qualityScore += 1;

  // Colorfulness scoring (max 10 points)
  if (colorfulness >= 30 && colorfulness <= 120) qualityScore += 10;
  else if (colorfulness >= 15 && colorfulness <= 150) qualityScore += 7;
  else if (colorfulness >= 5) qualityScore += 4;
  else qualityScore += 1;

  // Noise scoring (max 10 points) — lower noise is better
  if (noise < 200) qualityScore += 10;
  else if (noise < 500) qualityScore += 7;
  else if (noise < 1000) qualityScore += 4;
  else qualityScore += 1;

  // Entropy scoring (max 5 points)
  if (entropy >= 6) qualityScore += 5;
  else if (entropy >= 4.5) qualityScore += 4;
  else if (entropy >= 3) qualityScore += 2;
  else qualityScore += 1;

  const normalizedScore = (qualityScore / maxScore) * 100;

  if (normalizedScore >= 70) {
    return {
      grade: "A+",
      label: "Excellent Quality",
      description: "The image has great quality and resolution.",
      color: "#22c55e",
      score: normalizedScore,
    };
  } else {
    return {
      grade: "A",
      label: "Recognizable but Poor Quality",
      description: "The image is recognizable, but the quality could be improved.",
      color: "#f59e0b",
      score: normalizedScore,
    };
  }
}

export async function analyzeImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = resizeForAnalysis(canvas, img);
        const { width, height } = canvas;
        const data = getPixelData(ctx, width, height);
        const length = data.length;

        const sharpness = analyzeSharpness(data, width, height);
        const noise = analyzeNoise(data, width, height);
        const brightness = analyzeBrightness(data, length);
        const contrast = analyzeContrast(data, length, brightness);
        const colorfulness = analyzeColorfulness(data, length);
        const edgeDensity = analyzeEdgeDensity(data, width, height);
        const entropy = computeHistogramEntropy(data, length);

        const metrics = {
          sharpness: Math.round(sharpness * 100) / 100,
          noise: Math.round(noise * 100) / 100,
          brightness: Math.round(brightness * 100) / 100,
          contrast: Math.round(contrast * 100) / 100,
          colorfulness: Math.round(colorfulness * 100) / 100,
          edgeDensity: Math.round(edgeDensity * 10000) / 10000,
          entropy: Math.round(entropy * 100) / 100,
          resolution: { width: img.naturalWidth, height: img.naturalHeight },
          fileSize: file.size,
          analyzedSize: { width, height },
        };

        const rating = determineRating(metrics);

        URL.revokeObjectURL(url);
        resolve({ metrics, rating, previewUrl: URL.createObjectURL(file) });
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load image"));
    };

    img.src = url;
  });
}
