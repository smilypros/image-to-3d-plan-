/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';
import { Upload, Sliders, Check, RefreshCw, Eye, Sparkles } from 'lucide-react';

interface UploadSectionProps {
  onImageSelected: (processedDataUrl: string) => void;
  initialDemoRepresentation?: string;
}

export default function UploadSection({ onImageSelected, initialDemoRepresentation }: UploadSectionProps) {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [contrast, setContrast] = useState<number>(0); // -100 to 100
  const [brightness, setBrightness] = useState<number>(0); // -100 to 100
  const [sharpen, setSharpen] = useState<number>(0); // 0 to 100
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [fileName, setFileName] = useState<string>('');

  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Drag and drop event handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file (PNG, JPG, JPEG).');
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === 'string') {
        setImageSrc(e.target.result);
        // Reset sliders
        setContrast(0);
        setBrightness(0);
        setSharpen(0);
        setGrayscale(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Redraw preview whenever image or adjustments change
  useEffect(() => {
    if (!imageSrc) return;

    const img = new Image();
    img.src = imageSrc;
    img.onload = () => {
      const origCanvas = originalCanvasRef.current;
      const previewCanvas = previewCanvasRef.current;
      if (!origCanvas || !previewCanvas) return;

      const ctxOrig = origCanvas.getContext('2d');
      const ctxPrev = previewCanvas.getContext('2d');
      if (!ctxOrig || !ctxPrev) return;

      // Limit max dimensions for speed and vision model token limits
      const maxDim = 1024;
      let width = img.width;
      let height = img.height;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      origCanvas.width = width;
      origCanvas.height = height;
      previewCanvas.width = width;
      previewCanvas.height = height;

      // Draw original
      ctxOrig.drawImage(img, 0, 0, width, height);

      // Read image data to apply manual sharpening/contrast/brightness filters
      const imgData = ctxOrig.getImageData(0, 0, width, height);
      const data = imgData.data;

      // 1. Brightness & Contrast
      // Contrast factor formula: (259 * (C + 255)) / (255 * (259 - C))
      const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
      const brightOffset = brightness; // -255 to 255 scaled down or up

      for (let i = 0; i < data.length; i += 4) {
        // Red, Green, Blue
        for (let c = 0; c < 3; c++) {
          let val = data[i + c];
          // Brightness adjustment
          val = val + brightOffset;
          // Contrast adjustment
          val = factor * (val - 128) + 128;
          // Clamp
          data[i + c] = Math.max(0, Math.min(255, val));
        }

        // Grayscale conversion if active
        if (grayscale) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const avg = 0.299 * r + 0.587 * g + 0.114 * b;
          data[i] = avg;
          data[i + 1] = avg;
          data[i + 2] = avg;
        }
      }

      // Draw intermediate to preview canvas
      ctxPrev.putImageData(imgData, 0, 0);

      // 2. Convolution Sharpening (if sharpen > 0)
      if (sharpen > 0) {
        const tempImgData = ctxPrev.getImageData(0, 0, width, height);
        const sourceData = tempImgData.data;
        const targetImgData = ctxPrev.createImageData(width, height);
        const targetData = targetImgData.data;

        // Custom sharpen matrix based on strength
        // Standard high-pass sharpen filter is:
        // [  0  -1   0 ]
        // [ -1   5  -1 ]
        // [  0  -1   0 ]
        // Let's interpolate based on sharpen slider percentage:
        const s = sharpen / 100;
        const center = 1 + 4 * s;
        const edge = -s;

        const weights = [
          0, edge, 0,
          edge, center, edge,
          0, edge, 0
        ];

        const side = Math.round(Math.sqrt(weights.length));
        const halfSide = Math.floor(side / 2);

        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const dstIdx = (y * width + x) * 4;
            
            let rTotal = 0;
            let gTotal = 0;
            let bTotal = 0;

            for (let cy = 0; cy < side; cy++) {
              for (let cx = 0; cx < side; cx++) {
                const scy = Math.min(height - 1, Math.max(0, y + cy - halfSide));
                const scx = Math.min(width - 1, Math.max(0, x + cx - halfSide));
                const srcIdx = (scy * width + scx) * 4;
                const wt = weights[cy * side + cx];

                rTotal += sourceData[srcIdx] * wt;
                gTotal += sourceData[srcIdx + 1] * wt;
                bTotal += sourceData[srcIdx + 2] * wt;
              }
            }

            targetData[dstIdx] = Math.max(0, Math.min(255, rTotal));
            targetData[dstIdx + 1] = Math.max(0, Math.min(255, gTotal));
            targetData[dstIdx + 2] = Math.max(0, Math.min(255, bTotal));
            targetData[dstIdx + 3] = sourceData[dstIdx + 3]; // Copy alpha
          }
        }

        ctxPrev.putImageData(targetImgData, 0, 0);
      }
    };
  }, [imageSrc, contrast, brightness, sharpen, grayscale]);

  const handleReset = () => {
    setContrast(0);
    setBrightness(0);
    setSharpen(0);
    setGrayscale(false);
  };

  const handleConfirm = () => {
    const previewCanvas = previewCanvasRef.current;
    if (!previewCanvas) return;
    
    // Extract processed image
    const processedUrl = previewCanvas.toDataURL('image/png');
    onImageSelected(processedUrl);
  };

  return (
    <div id="upload_section_wrapper" className="w-full bg-[#151619] border border-[#2A2B2F] rounded-lg shadow-lg overflow-hidden">
      {!imageSrc ? (
        <div
          id="drop_zone"
          className={`flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-10 m-6 cursor-pointer transition-all duration-200 ${
            dragActive
              ? 'border-[#38BDF8] bg-[#38BDF8]/10 shadow-[0_0_15px_rgba(56,189,248,0.1)]'
              : 'border-[#2A2B2F] hover:border-[#4A4F57] bg-[#0a0a0b]/40'
          }`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={triggerFileInput}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleFileInputChange}
          />
          <div className="p-4 bg-[#1D1E22] border border-[#2A2B2F] rounded-lg shadow-sm mb-4 text-[#8E9299] group-hover:text-[#38BDF8] transition-colors">
            <Upload className="w-8 h-8 text-[#38BDF8]" />
          </div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Upload floor plan drawing</h3>
          <p className="text-xs text-[#8E9299] text-center max-w-sm mb-4">
            Drag & drop your PNG, JPG, or floor plan screenshot, or <span className="text-[#38BDF8] font-medium hover:underline">browse local files</span>.
          </p>
          <div className="text-[10px] text-[#38BDF8] bg-[#38BDF8]/10 px-3 py-1 border border-[#38BDF8]/30 rounded font-mono uppercase tracking-wider">
            CAD Exports • Sketches • Clean Scans
          </div>
        </div>
      ) : (
        <div id="preprocessing_studio" className="p-6">
          <div className="flex flex-col lg:flex-row gap-6">
            
            {/* Visual Studio Canvas */}
            <div className="flex-1 flex flex-col items-center justify-center bg-[#0a0a0b] border border-[#2A2B2F] rounded-lg p-4 relative min-h-[300px] bg-dot-grid">
              <div className="absolute top-3 left-3 bg-[#1D1E22] text-[#38BDF8] border border-[#2A2B2F] text-[9px] font-mono px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1.5 z-10">
                <Eye className="w-3.5 h-3.5" /> Interactive Preprocessed Scan
              </div>
              
              <canvas ref={originalCanvasRef} className="hidden" />
              <canvas
                ref={previewCanvasRef}
                className="max-w-full max-h-[380px] rounded border border-[#2A2B2F] object-contain bg-white shadow-2xl"
              />
              
              <div className="text-[9px] text-[#8E9299] font-mono mt-3 max-w-md text-center uppercase tracking-wider">
                Visualizing filtered result. Sharpness and high contrast significantly aid Stage A vision accuracy.
              </div>
            </div>

            {/* Editing Sliders Container */}
            <div className="w-full lg:w-80 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[#2A2B2F] pt-6 lg:pt-0 lg:pl-6">
              <div>
                <div className="flex items-center gap-2 mb-4 border-b border-[#2A2B2F] pb-2">
                  <Sliders className="w-4 h-4 text-[#38BDF8]" />
                  <h4 className="text-xs font-bold uppercase tracking-widest text-white">Preprocessing Controls</h4>
                </div>
                
                {/* Sliders block */}
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-[10px] uppercase text-[#8E9299] mb-1">
                      <span>Contrast</span>
                      <span className="font-mono text-[10px] text-white">{contrast > 0 ? `+${contrast}` : contrast}%</span>
                    </div>
                    <input
                      type="range"
                      min="-50"
                      max="100"
                      value={contrast}
                      onChange={(e) => setContrast(Number(e.target.value))}
                      className="w-full h-1 bg-[#2A2B2F] rounded appearance-none cursor-pointer accent-[#38BDF8]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] uppercase text-[#8E9299] mb-1">
                      <span>Grayscale & Contrast Boost</span>
                      <span className="text-[10px] font-mono text-[#38BDF8]">{grayscale ? 'Active' : 'Disabled'}</span>
                    </div>
                    <button
                      onClick={() => setGrayscale(!grayscale)}
                      className={`w-full flex items-center justify-center gap-2 text-[10px] py-2 px-3 border rounded font-bold uppercase tracking-wider transition-all duration-150 ${
                        grayscale
                          ? 'bg-[#38BDF8] text-black border-[#38BDF8] shadow-[0_0_10px_rgba(56,189,248,0.2)]'
                          : 'bg-[#1D1E22] text-[#E0E0E0] border-[#2A2B2F] hover:bg-[#2A2B2F]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {grayscale ? 'Convert back to Color' : 'Convert to High-Contrast Grayscale'}
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] uppercase text-[#8E9299] mb-1">
                      <span>Edge Sharpening</span>
                      <span className="font-mono text-[10px] text-white">{sharpen}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={sharpen}
                      onChange={(e) => setSharpen(Number(e.target.value))}
                      className="w-full h-1 bg-[#2A2B2F] rounded appearance-none cursor-pointer accent-[#38BDF8]"
                    />
                    <span className="text-[9px] text-[#8E9299] font-mono uppercase tracking-tight block mt-1">Enhances faint CAD lines and handwritten sketch markings.</span>
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] uppercase text-[#8E9299] mb-1">
                      <span>Brightness Adjust</span>
                      <span className="font-mono text-[10px] text-white">{brightness > 0 ? `+${brightness}` : brightness}%</span>
                    </div>
                    <input
                      type="range"
                      min="-50"
                      max="50"
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                      className="w-full h-1 bg-[#2A2B2F] rounded appearance-none cursor-pointer accent-[#38BDF8]"
                    />
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-2.5 mt-8 border-t border-[#2A2B2F] pt-4">
                <button
                  onClick={handleReset}
                  className="flex-1 flex items-center justify-center gap-1.5 border border-[#2A2B2F] text-[#8E9299] rounded py-2 text-[10px] uppercase tracking-wider font-bold hover:bg-[#1D1E22] hover:text-white transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reset
                </button>
                <button
                  onClick={handleConfirm}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-[#38BDF8] text-black hover:bg-[#0EA5E9] active:bg-[#0284c7] rounded py-2 text-[10px] font-bold uppercase tracking-wider transition-colors shadow-[0_4px_10px_rgba(56,189,248,0.2)]"
                >
                  <Check className="w-3.5 h-3.5" /> Confirm Scan
                </button>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
