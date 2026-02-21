import { useState, useCallback } from "react";
import ImageUploader from "./components/ImageUploader";
import ResultsDisplay from "./components/ResultsDisplay";
import { analyzeImage } from "./utils/imageAnalyzer";
import "./App.css";

export default function App() {
  const [result, setResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  const handleImageSelected = useCallback(async (file) => {
    setIsAnalyzing(true);
    setError(null);
    setResult(null);

    try {
      const analysisResult = await analyzeImage(file);
      setResult(analysisResult);
    } catch (err) {
      setError("Failed to analyze the image. Please try a different file.");
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const handleReset = useCallback(() => {
    if (result?.previewUrl) {
      URL.revokeObjectURL(result.previewUrl);
    }
    setResult(null);
    setError(null);
  }, [result]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="logo">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
          <h1>Image Quality Assessor</h1>
        </div>
        <p className="app-subtitle">
          Upload an image to analyze its quality, sharpness, and resolution
        </p>
      </header>

      <main className="app-main">
        {!result && (
          <ImageUploader
            onImageSelected={handleImageSelected}
            isAnalyzing={isAnalyzing}
          />
        )}

        {error && (
          <div className="global-error">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {result && <ResultsDisplay result={result} onReset={handleReset} />}
      </main>

      <footer className="app-footer">
        <p>Image analysis is performed entirely in your browser. No images are uploaded to any server.</p>
      </footer>
    </div>
  );
}
