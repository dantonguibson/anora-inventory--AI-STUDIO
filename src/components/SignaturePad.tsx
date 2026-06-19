import React, { useRef, useState, useEffect } from "react";
import { RotateCcw, PenTool } from "lucide-react";
import { useTheme } from "../lib/ThemeContext";

interface SignaturePadProps {
  onSave: (signatureDataUrl: string) => void;
  label: string;
}

export default function SignaturePad({ onSave, label }: SignaturePadProps) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);
  const [isTyped, setIsTyped] = useState(false);
  const [typedName, setTypedName] = useState("");

  useEffect(() => {
    if (!isTyped) {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.strokeStyle = "#3b82f6"; // Blue signature ink
          ctx.lineWidth = 2.5;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
        }
      }
    }
  }, [isTyped]);

  // Handle Resize of canvas to fit container bounds
  useEffect(() => {
    if (!isTyped) {
      const canvas = canvasRef.current;
      if (canvas && canvas.parentElement) {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = 120;
        clearCanvas();
      }
    }
  }, [isTyped]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const coords = getEventCoords(e, canvas);
    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
    setIsDrawing(true);
    setIsEmpty(false);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const coords = getEventCoords(e, canvas);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    saveSignature();
  };

  const getEventCoords = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
    canvas: HTMLCanvasElement
  ) => {
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e) {
      if (e.touches && e.touches[0]) {
        return {
          x: e.touches[0].clientX - rect.left,
          y: e.touches[0].clientY - rect.top,
        };
      }
    }
    return {
      x: (e as React.MouseEvent).clientX - rect.left,
      y: (e as React.MouseEvent).clientY - rect.top,
    };
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setIsEmpty(true);
        onSave("");
      }
    }
  };

  const saveSignature = () => {
    if (isTyped) {
      if (typedName.trim() === "") {
        onSave("");
        return;
      }
      // Draw text to an offscreen canvas to get a nice signature representation image
      const offscreen = document.createElement("canvas");
      offscreen.width = 300;
      offscreen.height = 80;
      const ctx = offscreen.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, 300, 80);
        ctx.font = 'italic bold 24px "Playfair Display", "Dancing Script", cursive, sans-serif';
        ctx.fillStyle = "#ff007f"; // Matching theme signature ink
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(typedName, 150, 40);
        
        // Add decorative line underneath
        ctx.strokeStyle = "#ff007f";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(30, 60);
        ctx.bezierCurveTo(90, 58, 210, 62, 270, 59);
        ctx.stroke();
        
        onSave(offscreen.toDataURL());
      }
    } else {
      const canvas = canvasRef.current;
      if (canvas && !isEmpty) {
        onSave(canvas.toDataURL());
      }
    }
  };

  const handleTypedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTypedName(val);
    if (val.trim()) {
      // Offscreen drawing handles save
      setIsEmpty(false);
      // Wait for state updates then save
      setTimeout(() => {
        const offscreen = document.createElement("canvas");
        offscreen.width = 300;
        offscreen.height = 80;
        const ctx = offscreen.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, 300, 80);
          ctx.font = 'italic bold 22px Georgia, serif';
          ctx.fillStyle = "#ff007f";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(val, 150, 40);
          
          ctx.strokeStyle = "#ff007f";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(30, 55);
          ctx.quadraticCurveTo(150, 60, 270, 55);
          ctx.stroke();
          
          onSave(offscreen.toDataURL());
        }
      }, 50);
    } else {
      setIsEmpty(true);
      onSave("");
    }
  };

  return (
    <div className="border border-theme rounded-lg p-3 bg-primary/45">
      <div className="flex justify-between items-center mb-2">
        <label className="text-xs font-semibold text-secondary uppercase tracking-wide flex items-center gap-1.5">
          <PenTool size={14} className="text-[#ff007f]" />
          {label}
        </label>
        
        <div className="flex gap-1 text-[10px] font-bold">
          <button
            type="button"
            onClick={() => {
              setIsTyped(false);
              clearCanvas();
            }}
            className={`px-2.5 py-1 rounded transition cursor-pointer ${
              !isTyped 
                ? "bg-[#ff007f] text-white" 
                : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-primary"
            }`}
          >
            Desenhar
          </button>
          <button
            type="button"
            onClick={() => {
              setIsTyped(true);
              setIsEmpty(true);
              setTypedName("");
              onSave("");
            }}
            className={`px-2.5 py-1 rounded transition cursor-pointer ${
              isTyped 
                ? "bg-[#ff007f] text-white" 
                : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-primary"
            }`}
          >
            Digitar Nome
          </button>
        </div>
      </div>

      {isTyped ? (
        <div className="py-2">
          <input
            type="text"
            value={typedName}
            onChange={handleTypedChange}
            placeholder="Digite seu nome completo como assinatura..."
            className="w-full bg-primary text-primary border border-theme rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#ff007f] italic font-serif placeholder-slate-400 dark:placeholder-slate-500"
          />
          {typedName && (
            <div className="mt-2 text-center py-2 bg-white rounded border border-slate-350 text-[#ff007f] italic font-serif text-lg tracking-wide shadow-sm h-14 flex items-center justify-center select-none">
              {typedName}
            </div>
          )}
        </div>
      ) : (
        <div className="relative">
          <canvas
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
            className="w-full bg-white rounded cursor-crosshair touch-none h-28 border border-slate-350 shadow-inner"
          />
          <button
            type="button"
            onClick={clearCanvas}
            className={`absolute bottom-2 right-2 p-1.5 rounded transition shadow-md cursor-pointer ${
              theme === "dark" 
                ? "bg-slate-800 hover:bg-slate-700 text-slate-250 hover:text-white" 
                : "bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-black"
            }`}
            title="Limpar assinatura"
          >
            <RotateCcw size={14} />
          </button>
          
          {isEmpty && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-xs text-slate-400 font-medium">
              Desenhe sua assinatura aqui
            </div>
          )}
        </div>
      )}
    </div>
  );
}
