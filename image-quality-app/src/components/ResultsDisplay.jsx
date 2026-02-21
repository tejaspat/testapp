import { useEffect, useState } from "react";

function MetricBar({ label, value, max, unit = "" }) {
  const percentage = Math.min((value / max) * 100, 100);
  const [animated, setAnimated] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(percentage), 100);
    return () => clearTimeout(timer);
  }, [percentage]);

  return (
    <div className="metric-bar">
      <div className="metric-bar-header">
        <span className="metric-label">{label}</span>
        <span className="metric-value">
          {typeof value === "number" ? value.toLocaleString() : value}
          {unit}
        </span>
      </div>
      <div className="metric-bar-track">
        <div
          className="metric-bar-fill"
          style={{ width: `${animated}%` }}
        />
      </div>
    </div>
  );
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ResultsDisplay({ result, onReset }) {
  const { metrics, rating, previewUrl } = result;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={`results-container ${visible ? "visible" : ""}`}>
      <div className="results-header">
        <h2>Analysis Complete</h2>
        <button className="reset-button" onClick={onReset}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
          Analyze Another
        </button>
      </div>

      <div className="results-body">
        <div className="preview-section">
          <div className="image-preview">
            <img src={previewUrl} alt="Analyzed" />
          </div>
          <div className="image-info">
            <span>{metrics.resolution.width} x {metrics.resolution.height}px</span>
            <span>{formatFileSize(metrics.fileSize)}</span>
          </div>
        </div>

        <div className="rating-section">
          <div className="grade-card" style={{ borderColor: rating.color }}>
            <div className="grade-badge" style={{ background: rating.color }}>
              {rating.grade}
            </div>
            <h3 className="grade-label">{rating.label}</h3>
            <p className="grade-description">{rating.description}</p>
            {rating.score !== undefined && (
              <div className="score-ring">
                <svg viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke={rating.color}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${(rating.score / 100) * 327} 327`}
                    transform="rotate(-90 60 60)"
                    className="score-circle"
                  />
                </svg>
                <span className="score-text">{Math.round(rating.score)}</span>
              </div>
            )}
          </div>

          <div className="metrics-panel">
            <h4>Detailed Metrics</h4>
            <MetricBar label="Sharpness" value={metrics.sharpness} max={20} />
            <MetricBar label="Contrast" value={metrics.contrast} max={100} />
            <MetricBar label="Brightness" value={metrics.brightness} max={255} />
            <MetricBar label="Colorfulness" value={metrics.colorfulness} max={150} />
            <MetricBar label="Detail (Entropy)" value={metrics.entropy} max={8} />
            <MetricBar label="Edge Density" value={(metrics.edgeDensity * 100).toFixed(1)} max={30} unit="%" />
          </div>
        </div>
      </div>

      <div className="rating-legend">
        <h4>Rating Scale</h4>
        <div className="legend-items">
          <div className="legend-item">
            <span className="legend-badge" style={{ background: "#22c55e" }}>A+</span>
            <span>Excellent quality and resolution</span>
          </div>
          <div className="legend-item">
            <span className="legend-badge" style={{ background: "#f59e0b" }}>A</span>
            <span>Recognizable but poor quality</span>
          </div>
          <div className="legend-item">
            <span className="legend-badge" style={{ background: "#ef4444" }}>-A</span>
            <span>Cannot understand the image</span>
          </div>
        </div>
      </div>
    </div>
  );
}
