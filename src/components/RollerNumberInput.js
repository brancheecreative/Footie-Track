import React, { useEffect, useMemo, useRef } from "react";

function buildValues({ min = 0, max = 10, allowBlank = false }) {
  const values = [];
  if (allowBlank) values.push("");
  for (let value = min; value <= max; value += 1) values.push(String(value));
  return values;
}

function normaliseValue(value, allowBlank) {
  if (value === null || value === undefined) return allowBlank ? "" : "0";
  const text = String(value);
  if (text === "" && allowBlank) return "";
  return text;
}

export function RollerNumberInput({
  value,
  onChange,
  min = 0,
  max = 10,
  allowBlank = false,
  accent = "#fff",
  width = 98,
  height = 112,
  centerFontSize = 36,
  sideFontSize = 18,
  borderRadius = 18,
  stepPixels = 22,
  ariaLabel = "Number input",
}) {
  const rootRef = useRef(null);
  const dragRef = useRef(null);
  const values = useMemo(() => buildValues({ min, max, allowBlank }), [min, max, allowBlank]);
  const currentValue = normaliseValue(value, allowBlank);
  const currentIndex = Math.max(0, values.indexOf(currentValue));
  const previousValue = values[Math.max(0, currentIndex - 1)] ?? "";
  const nextValue = values[Math.min(values.length - 1, currentIndex + 1)] ?? "";

  const applyIndex = (index) => {
    const clampedIndex = Math.max(0, Math.min(values.length - 1, index));
    onChange(values[clampedIndex]);
  };

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return undefined;

    const handleWheel = (event) => {
      event.preventDefault();
      event.stopPropagation();
      const direction = Math.sign(event.deltaY);
      if (direction === 0) return;
      applyIndex(currentIndex + direction);
    };

    node.addEventListener("wheel", handleWheel, { passive: false });
    return () => node.removeEventListener("wheel", handleWheel);
  }, [currentIndex, values]);

  const handlePointerDown = (event) => {
    event.preventDefault();
    dragRef.current = {
      startY: event.clientY,
      startIndex: currentIndex,
      lastIndex: currentIndex,
    };

    const handlePointerMove = (moveEvent) => {
      if (!dragRef.current) return;
      moveEvent.preventDefault();
      const deltaY = moveEvent.clientY - dragRef.current.startY;
      const steps = Math.round(deltaY / stepPixels);
      const nextIndexValue = Math.max(0, Math.min(values.length - 1, dragRef.current.startIndex + steps));
      if (nextIndexValue !== dragRef.current.lastIndex) {
        dragRef.current.lastIndex = nextIndexValue;
        onChange(values[nextIndexValue]);
      }
    };

    const handlePointerUp = () => {
      dragRef.current = null;
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onKeyDown={(event) => {
        if (event.key === "ArrowUp") {
          event.preventDefault();
          applyIndex(currentIndex - 1);
        }
        if (event.key === "ArrowDown") {
          event.preventDefault();
          applyIndex(currentIndex + 1);
        }
      }}
      role="spinbutton"
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={currentValue === "" ? undefined : Number(currentValue)}
      aria-valuetext={currentValue === "" ? "blank" : currentValue}
      style={{
        width,
        height,
        background: "linear-gradient(180deg, rgba(0,0,0,0.24) 0%, rgba(255,255,255,0.05) 50%, rgba(0,0,0,0.24) 100%)",
        border: `1px solid ${accent}55`,
        borderRadius,
        padding: "6px 0",
        color: "#fff",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        outline: "none",
        cursor: "ns-resize",
        userSelect: "none",
        touchAction: "none",
        boxShadow: "inset 0 10px 18px rgba(255,255,255,0.05), inset 0 -12px 18px rgba(0,0,0,0.18)",
      }}
    >
      <div style={{
        fontSize: sideFontSize,
        fontFamily: "'Bebas Neue',cursive",
        lineHeight: 1,
        color: "rgba(255,255,255,0.34)",
        minHeight: sideFontSize,
      }}>
        {previousValue || "-"}
      </div>
      <div style={{
        width: "72%",
        borderTop: "1px solid rgba(255,255,255,0.09)",
        borderBottom: "1px solid rgba(255,255,255,0.09)",
        padding: "6px 0",
        textAlign: "center",
        margin: "2px 0",
      }}>
        <div style={{
          fontSize: centerFontSize,
          fontFamily: "'Bebas Neue',cursive",
          lineHeight: 1,
          color: "#fff",
          textShadow: "0 2px 10px rgba(0,0,0,0.28)",
        }}>
          {currentValue || "-"}
        </div>
      </div>
      <div style={{
        fontSize: sideFontSize,
        fontFamily: "'Bebas Neue',cursive",
        lineHeight: 1,
        color: "rgba(255,255,255,0.34)",
        minHeight: sideFontSize,
      }}>
        {nextValue || "-"}
      </div>
    </div>
  );
}
