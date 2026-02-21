import { useState, useRef, useCallback } from "react";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/bmp", "image/gif"];
const MAX_FILE_SIZE = 50 * 1024 * 1024;

export default function ImageUploader({ onImageSelected, isAnalyzing }) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const validateFile = useCallback((file) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return "Please upload a valid image file (JPEG, PNG, WebP, BMP, or GIF).";
    }
    if (file.size > MAX_FILE_SIZE) {
      return "File is too large. Maximum size is 50MB.";
    }
    return null;
  }, []);

  const handleFile = useCallback(
    (file) => {
      setError(null);
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }
      onImageSelected(file);
    },
    [onImageSelected, validateFile]
  );

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);
      if (e.dataTransfer.files?.[0]) {
        handleFile(e.dataTransfer.files[0]);
      }
    },
    [handleFile]
  );

  const handleChange = useCallback(
    (e) => {
      if (e.target.files?.[0]) {
        handleFile(e.target.files[0]);
      }
    },
    [handleFile]
  );

  const handleClick = () => {
    if (!isAnalyzing) inputRef.current?.click();
  };

  return (
    <div className="uploader-container">
      <div
        className={`drop-zone ${dragActive ? "drag-active" : ""} ${isAnalyzing ? "analyzing" : ""}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={handleClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && handleClick()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          onChange={handleChange}
          className="file-input"
          disabled={isAnalyzing}
        />

        <div className="drop-zone-content">
          {isAnalyzing ? (
            <>
              <div className="spinner" />
              <p className="drop-zone-title">Analyzing image...</p>
              <p className="drop-zone-subtitle">Please wait while we assess the quality</p>
            </>
          ) : (
            <>
              <div className="upload-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <p className="drop-zone-title">
                {dragActive ? "Drop your image here" : "Drag & drop an image here"}
              </p>
              <p className="drop-zone-subtitle">or click to browse files</p>
              <p className="drop-zone-formats">Supports JPEG, PNG, WebP, BMP, GIF (max 50MB)</p>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="error-message">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
