import { useEffect, useRef, useState } from "react";

/* ---- HeroNetwork (ported 1:1 from the zip) ---- */
export function HeroNetwork() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current, parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const ctx = canvas.getContext("2d");
    if (!ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0, visible = true, width = 0, height = 0;
    const pointer = { x: -1e3, y: -1e3 };
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const nodes = Array.from({ length: window.innerWidth < 600 ? 28 : 90 }, () => ({ x: Math.random(), y: Math.random(), phase: Math.random() * 6.28 }));
    const teal = getComputedStyle(parent).getPropertyValue("--mesh-teal").trim();
    const content = parent.querySelector(".hero-copy");
    let fadeBox;
    const measure = () => {
      if (!content) return;
      const box = content.getBoundingClientRect(), hero = parent.getBoundingClientRect();
      fadeBox = { x: box.left - hero.left - 14, y: box.top - hero.top - 14, width: box.width + 28, height: box.height + 28 };
    };
    const resize = () => {
      width = parent.clientWidth;
      height = parent.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      measure();
    };
    const draw = (now) => {
      if (!visible || document.hidden) {
        frame = 0;
        return;
      }
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = teal;
      ctx.fillStyle = teal;
      const points = nodes.map((n) => {
        const x = n.x * width + Math.sin(now / 9e3 + n.phase) * 18, y = n.y * height + Math.cos(now / 11e3 + n.phase) * 14;
        const distance = Math.hypot(x - pointer.x, y - pointer.y);
        return { x: x + (distance < 180 ? (pointer.x - x) * 0.2 : 0), y: y + (distance < 180 ? (pointer.y - y) * 0.2 : 0) };
      });
      points.forEach((a, i) => {
        const near = fine && Math.hypot(a.x - pointer.x, a.y - pointer.y) < 180;
        ctx.globalAlpha = near ? 0.95 : 0.6;
        ctx.beginPath();
        ctx.arc(a.x, a.y, near ? 3.5 : 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1;
        if (near) {
          ctx.globalAlpha = 0.5 * (1 - Math.hypot(a.x - pointer.x, a.y - pointer.y) / 180);
          ctx.beginPath();
          ctx.moveTo(pointer.x, pointer.y);
          ctx.lineTo(a.x, a.y);
          ctx.stroke();
        }
        points.slice(i + 1).forEach((b, j) => {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > 150) return;
          ctx.globalAlpha = (1 - d / 150) * 0.5;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          if ((i + j) % 5 !== 0) return;
          const t = (now / 6e3 + i * 0.17) % 1;
          ctx.globalAlpha = 0.6;
          ctx.beginPath();
          ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 1.7, 0, Math.PI * 2);
          ctx.fill();
        });
      });
      if (fadeBox) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.globalAlpha = 0.75;
        ctx.fillRect(fadeBox.x, fadeBox.y, fadeBox.width, fadeBox.height);
        ctx.globalCompositeOperation = "source-over";
      }
      frame = requestAnimationFrame(draw);
    };
    const start = () => {
      if (visible && !document.hidden && !frame) frame = requestAnimationFrame(draw);
    };
    const move = (e) => {
      const box = parent.getBoundingClientRect();
      pointer.x = e.clientX - box.left;
      pointer.y = e.clientY - box.top;
    };
    const leave = () => {
      pointer.x = -1e3;
      pointer.y = -1e3;
    };
    let sizeObserver;
    try {
      sizeObserver = new ResizeObserver(measure);
      if (content) sizeObserver.observe(content);
    } catch {
    }
    resize();
    start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", start);
    if (fine) {
      parent.addEventListener("pointermove", move);
      parent.addEventListener("pointerleave", leave);
    }
    let observer;
    try {
      observer = new IntersectionObserver((entries) => {
        visible = entries[0]?.isIntersecting ?? false;
        if (!visible) {
          cancelAnimationFrame(frame);
          frame = 0;
        } else start();
      });
      observer.observe(parent);
    } catch {
    }
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      sizeObserver?.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", start);
      parent.removeEventListener("pointermove", move);
      parent.removeEventListener("pointerleave", leave);
    };
  }, []);
  return <canvas ref={ref} className="hero-network" aria-hidden="true" />;
}

/* ---- HeroFilm (ported 1:1 from the zip) ---- */
const VERT = "attribute vec2 p;varying vec2 t;void main(){t=vec2((p.x+1.)/2.,(1.-p.y)/2.);gl_Position=vec4(p,0.,1.);}";
const FRAG = "precision mediump float;uniform sampler2D f;varying vec2 t;void main(){vec3 c=texture2D(f,vec2(t.x,t.y*.5)).rgb;float a=smoothstep(.02,.98,texture2D(f,vec2(t.x,.5+t.y*.5)).r);gl_FragColor=vec4(c*a,a);}";
export function HeroFilm({ src, poster }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fallbackCanvasRef = useRef(null);
  const posterRef = useRef(null);
  const autoplay = typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const fallbackCanvas = fallbackCanvasRef.current;
    if (!video || !canvas || !fallbackCanvas) return;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionPreference.matches;
    let inViewport = false;
    let pageVisible = !document.hidden;
    let usingFallback = false;
    let frame = 0;
    let videoFrame = null;
    let lastTime = -1;
    let gl = null;
    let program = null;
    let vertexShader = null;
    let fragmentShader = null;
    let buffer = null;
    let texture = null;
    let watcher;

    const shouldAnimate = () => inViewport && pageVisible && !reducedMotion && !usingFallback;
    const cancelFrames = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (videoFrame !== null && typeof video.cancelVideoFrameCallback === "function") {
        video.cancelVideoFrameCallback(videoFrame);
      }
      videoFrame = null;
    };
    const stop = () => {
      video.pause();
      cancelFrames();
    };
    const showPoster = () => {
      canvas.style.display = "none";
      fallbackCanvas.style.display = "none";
      if (posterRef.current?.src) posterRef.current.style.display = "block";
    };
    const drawStaticFallback = () => {
      if (video.readyState < 2 || !video.videoWidth || !video.videoHeight || video.videoHeight % 2 !== 0) return false;
      const width = video.videoWidth;
      const sourceHeight = video.videoHeight;
      const height = sourceHeight / 2;
      const sourceCanvas = document.createElement("canvas");
      sourceCanvas.width = width;
      sourceCanvas.height = sourceHeight;
      const sourceContext = sourceCanvas.getContext("2d", { willReadFrequently: true });
      fallbackCanvas.width = width;
      fallbackCanvas.height = height;
      const outputContext = fallbackCanvas.getContext("2d");
      if (!sourceContext || !outputContext) throw new Error("2D canvas is unavailable for the static hero fallback.");

      sourceContext.drawImage(video, 0, 0, width, sourceHeight);
      const source = sourceContext.getImageData(0, 0, width, sourceHeight).data;
      const output = outputContext.createImageData(width, height);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const colorIndex = (y * width + x) * 4;
          const maskIndex = ((y + height) * width + x) * 4;
          const mask = Math.min(1, Math.max(0, (source[maskIndex] / 255 - 0.02) / 0.96));
          const alpha = mask * mask * (3 - 2 * mask);
          output.data[colorIndex] = source[colorIndex];
          output.data[colorIndex + 1] = source[colorIndex + 1];
          output.data[colorIndex + 2] = source[colorIndex + 2];
          output.data[colorIndex + 3] = Math.round(alpha * 255);
        }
      }
      outputContext.putImageData(output, 0, 0);
      canvas.style.display = "none";
      fallbackCanvas.style.display = "block";
      if (posterRef.current) posterRef.current.style.display = "none";
      return true;
    };
    function seekToStill() {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      video.pause();
      lastTime = -1;
      const stillTime = Math.min(26, Math.max(0, video.duration - 0.05));
      if (Math.abs(video.currentTime - stillTime) < 0.01) draw();
      else video.currentTime = stillTime;
    }
    const activateFallback = (error) => {
      if (!usingFallback) {
        console.error("[HeroFilm] WebGL is unavailable; showing a static transparent frame instead.", error);
        usingFallback = true;
        stop();
        canvas.style.display = "none";
        fallbackCanvas.style.display = "block";
      }
      if (video.readyState >= 1) seekToStill();
    };
    const releaseWebGL = () => {
      if (!gl || gl.isContextLost()) return;
      if (texture) gl.deleteTexture(texture);
      if (buffer) gl.deleteBuffer(buffer);
      if (program) gl.deleteProgram(program);
      if (vertexShader) gl.deleteShader(vertexShader);
      if (fragmentShader) gl.deleteShader(fragmentShader);
    };
    const draw = () => {
      if (video.readyState < 2 || video.currentTime === lastTime) return;
      lastTime = video.currentTime;
      if (usingFallback) {
        try {
          if (!drawStaticFallback()) showPoster();
        } catch (error) {
          console.error("[HeroFilm] Could not create the static hero frame.", error);
          showPoster();
        }
        return;
      }
      try {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } catch (error) {
        activateFallback(error);
      }
    };
    const queueVideoFrame = () => {
      if (!shouldAnimate() || video.paused) return;
      if (typeof video.requestVideoFrameCallback === "function") {
        if (videoFrame !== null) return;
        videoFrame = video.requestVideoFrameCallback(() => {
          videoFrame = null;
          if (!shouldAnimate()) return;
          frame = requestAnimationFrame(() => {
            frame = 0;
            draw();
            queueVideoFrame();
          });
        });
        return;
      }
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!shouldAnimate() || video.paused) return;
        draw();
        queueVideoFrame();
      });
    };
    const start = () => {
      if (!shouldAnimate()) return;
      video.play().then(() => {
        if (!shouldAnimate()) {
          video.pause();
          return;
        }
        queueVideoFrame();
      }).catch((error) => {
        if (error.name !== "AbortError") console.error("[HeroFilm] Autoplay could not start.", error);
        seekToStill();
      });
    };
    const handleMetadata = () => {
      if (!video.videoWidth || !video.videoHeight || video.videoHeight % 2 !== 0) {
        activateFallback(new Error("The hero video must have two equal vertical frames."));
        return;
      }
      const outputHeight = video.videoHeight / 2;
      canvas.width = video.videoWidth;
      canvas.height = outputHeight;
      fallbackCanvas.width = video.videoWidth;
      fallbackCanvas.height = outputHeight;
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
      if (reducedMotion || usingFallback) seekToStill();
      else start();
    };
    const handleSeeked = () => {
      lastTime = -1;
      draw();
    };
    const handleError = () => {
      console.error("[HeroFilm] The hero video failed to load.", video.error || src);
      showPoster();
    };
    const handleIntersection = ([entry]) => {
      inViewport = Boolean(entry?.isIntersecting);
      if (shouldAnimate()) start();
      else stop();
    };
    const handleVisibility = () => {
      pageVisible = !document.hidden;
      if (shouldAnimate()) start();
      else stop();
    };
    const handleMotionPreference = (event) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        stop();
        seekToStill();
      } else if (shouldAnimate()) start();
    };
    const handleContextLost = (event) => {
      event.preventDefault();
      activateFallback(new Error("The WebGL context was lost."));
    };

    try {
      gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true });
      if (!gl) throw new Error("WebGL is not available in this browser.");
      program = gl.createProgram();
      if (!program) throw new Error("Could not create the WebGL shader program.");
      vertexShader = gl.createShader(gl.VERTEX_SHADER);
      fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
      if (!vertexShader || !fragmentShader) throw new Error("Could not create WebGL shaders.");
      gl.shaderSource(vertexShader, VERT);
      gl.compileShader(vertexShader);
      if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(vertexShader) || "Vertex shader compilation failed.");
      gl.shaderSource(fragmentShader, FRAG);
      gl.compileShader(fragmentShader);
      if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(fragmentShader) || "Fragment shader compilation failed.");
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "WebGL shader linking failed.");
      gl.useProgram(program);
      buffer = gl.createBuffer();
      if (!buffer) throw new Error("Could not create the WebGL vertex buffer.");
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, "p");
      if (position < 0) throw new Error("The WebGL position attribute is unavailable.");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      texture = gl.createTexture();
      if (!texture) throw new Error("Could not create the WebGL video texture.");
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(gl.getUniformLocation(program, "f"), 0);
      gl.clearColor(0, 0, 0, 0);
      canvas.addEventListener("webglcontextlost", handleContextLost, false);
    } catch (error) {
      releaseWebGL();
      activateFallback(error);
    }

    video.muted = true;
    video.pause();
    video.addEventListener("loadedmetadata", handleMetadata);
    video.addEventListener("seeked", handleSeeked);
    video.addEventListener("error", handleError);
    document.addEventListener("visibilitychange", handleVisibility);
    if (typeof motionPreference.addEventListener === "function") motionPreference.addEventListener("change", handleMotionPreference);
    else motionPreference.addListener(handleMotionPreference);
    try {
      watcher = new IntersectionObserver(handleIntersection);
      watcher.observe(canvas);
    } catch (error) {
      console.error("[HeroFilm] IntersectionObserver is unavailable; starting the hero animation immediately.", error);
      inViewport = true;
      start();
    }
    if (video.readyState >= 1) handleMetadata();

    return () => {
      stop();
      watcher?.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      video.removeEventListener("loadedmetadata", handleMetadata);
      video.removeEventListener("seeked", handleSeeked);
      video.removeEventListener("error", handleError);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (typeof motionPreference.removeEventListener === "function") motionPreference.removeEventListener("change", handleMotionPreference);
      else motionPreference.removeListener(handleMotionPreference);
      releaseWebGL();
    };
  }, [src]);
  return <figure style={{ margin: 0, width: "100%" }}>
      <video ref={videoRef} crossOrigin="anonymous" src={src} poster={poster} autoPlay={autoplay} muted loop playsInline preload="auto" aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }} />
      <canvas ref={canvasRef} width={1050} height={960} role="img" aria-label="Animation: emails, invoices, documents and calls brought into one connected system" style={{ display: "block", width: "100%", height: "auto" }} />
      <canvas ref={fallbackCanvasRef} width={1050} height={960} aria-hidden="true" style={{ display: "none", width: "100%", height: "auto" }} />
      {poster && <img ref={posterRef} src={poster} alt="" aria-hidden="true" style={{ display: "none", width: "100%", height: "auto", objectFit: "contain" }} />}
      <figcaption style={{ textAlign: "center", fontSize: 12, color: "#5B625A" }}>Illustrative example</figcaption>
    </figure>;
}

/* ---- MotionText (ported 1:1 from the zip) ---- */
export function HeroWord({ text, offset = 0, sweep = false }) {
  return <span className={sweep ? "hero-word hero-sweep" : "hero-word"}>{Array.from(text).map((letter, i) => <span className="letter-mask" key={i}><span style={{ "--letter-delay": `${offset + i * 28}ms` }}>{letter}</span></span>)}</span>;
}
export function WorkflowMotion({ name, children, style }) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    element.classList.remove("workflow-active");
    let frame = requestAnimationFrame(() => {
      const box = element.getBoundingClientRect();
      if (box.top < innerHeight && box.bottom > 0) element.classList.add("workflow-active");
    });
    let observer;
    try {
      observer = new IntersectionObserver((entries) => {
        if (entries[0]?.isIntersecting) {
          element.classList.add("workflow-active");
          observer?.disconnect();
        }
      });
      observer.observe(element);
    } catch {
    }
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [name]);
  return <div ref={ref} className="workflow-motion" style={style}>{children}</div>;
}

/* ---- awardMotion (ported 1:1 from the zip) ---- */
export function installAwardMotion(root) {
  const cleanups = [];
  const headings = root.querySelectorAll("section h2");
  let observer;
  try {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("heading-active");
          observer?.unobserve(entry.target);
        }
      });
    });
  } catch {
  }
  headings.forEach((heading) => {
    const originals = Array.from(heading.childNodes);
    const text = heading.textContent ?? "";
    heading.replaceChildren();
    text.split(/(\s+)/).forEach((word, i) => {
      if (!word.trim()) {
        heading.append(document.createTextNode(word));
        return;
      }
      const mask = document.createElement("span"), inner = document.createElement("span");
      mask.className = "heading-mask";
      inner.textContent = word;
      inner.style.setProperty("--word-delay", `${Math.min(i * 35, 350)}ms`);
      mask.append(inner);
      heading.append(mask);
    });
    observer?.observe(heading);
    cleanups.push(() => {
      heading.replaceChildren(...originals);
      heading.classList.remove("heading-active");
    });
  });
  const progress = document.createElement("div");
  progress.className = "scroll-progress";
  progress.setAttribute("aria-hidden", "true");
  root.append(progress);
  let scrollFrame = 0;
  const scroll = () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0})`;
      scrollFrame = 0;
    });
  };
  scroll();
  window.addEventListener("scroll", scroll, { passive: true });
  cleanups.push(() => {
    window.removeEventListener("scroll", scroll);
    cancelAnimationFrame(scrollFrame);
    progress.remove();
  });
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let pointerFrame = 0;
    const move = (event) => {
      const target = event.target instanceof Element ? event.target.closest("#services .row, #work .row, .worked-example .row, .hero-film-motion, .btnp") : null;
      if (!(target instanceof HTMLElement) || !root.contains(target)) return;
      cancelAnimationFrame(pointerFrame);
      pointerFrame = requestAnimationFrame(() => {
        const box = target.getBoundingClientRect(), x = (event.clientX - box.left) / box.width - 0.5, y = (event.clientY - box.top) / box.height - 0.5;
        target.style.setProperty("--pointer-x", `${(x + 0.5) * 100}%`);
        target.style.setProperty("--pointer-y", `${(y + 0.5) * 100}%`);
        target.style.setProperty("--tilt-x", `${-y * 5}deg`);
        target.style.setProperty("--tilt-y", `${x * 5}deg`);
        target.style.setProperty("--pull-x", `${x * 5}px`);
        target.style.setProperty("--pull-y", `${y * 5}px`);
      });
    };
    const leave = (event) => {
      cancelAnimationFrame(pointerFrame);
      const target = event.target instanceof Element ? event.target.closest("#services .row, #work .row, .worked-example .row, .hero-film-motion, .btnp") : null;
      if (!(target instanceof HTMLElement)) return;
      if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return;
      ["--tilt-x", "--tilt-y", "--pull-x", "--pull-y", "--pointer-x", "--pointer-y"].forEach((key) => target.style.removeProperty(key));
    };
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerout", leave);
    cleanups.push(() => {
      cancelAnimationFrame(pointerFrame);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerout", leave);
    });
  }
  return () => {
    observer?.disconnect();
    cleanups.reverse().forEach((cleanup) => cleanup());
  };
}

/* ---- useSiteMotion (ported 1:1 from the zip) ---- */
export function useSiteMotion(dep) {
  useEffect(() => {
    const root = document.querySelector(".ex");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const removeAwardMotion = installAwardMotion(root);
    if (!window.IntersectionObserver) return removeAwardMotion;
    let observer;
    try {
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add(entry.target.classList.contains("system-sequence") ? "system-active" : "reveal-once");
          observer?.unobserve(entry.target);
        }
      }, { threshold: 0.08 });
      root.querySelectorAll("section > div[style*='max-width'], footer > div").forEach((container) => {
        Array.from(container.children).filter((child) => child.tagName !== "SVG").forEach((child, i) => {
          if (container.closest("#top, .industry-hero")) return;
          child.style.setProperty("--reveal-delay", `${Math.min(i, 3) * 70}ms`);
          observer?.observe(child);
        });
      });
      root.querySelectorAll(".row, [data-card], .system-sequence").forEach((element, i) => {
        element.style.setProperty("--reveal-delay", `${i % 3 * 70}ms`);
        observer?.observe(element);
      });
      root.querySelectorAll(".also-build-row").forEach((element, i) => {
        element.style.setProperty("--reveal-delay", `${i * 70}ms`);
        observer?.observe(element);
      });
    } catch {
      observer?.disconnect();
    }
    return () => {
      observer?.disconnect();
      removeAwardMotion();
    };
  }, [dep]);
}

/* ---- LeakTypewriter (ported 1:1 from the zip) ---- */
const LINES = [
  "work delivered but never billed.",
  "invoices held up by missing paperwork.",
  "quotes sent after the customer has moved on.",
  "orders retyped from email into your system.",
  "reports built by hand at month-end.",
  "approvals stuck because one person is away."
];
export function LeakTypewriter({ lines = LINES, prefix = "No more " }) {
  const [text, setText] = useState(lines[0] ?? "");
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer;
    let i = 0;
    let cur = lines[0] ?? "";
    const del = () => {
      if (cur.length) {
        cur = cur.slice(0, -1);
        setText(cur);
        timer = setTimeout(del, 16);
      } else {
        i = (i + 1) % lines.length;
        timer = setTimeout(type, 320);
      }
    };
    const type = () => {
      const target = lines[i] ?? "";
      if (cur.length < target.length) {
        cur = target.slice(0, cur.length + 1);
        setText(cur);
        timer = setTimeout(type, 42);
      } else timer = setTimeout(del, 2200);
    };
    timer = setTimeout(del, 2200);
    return () => clearTimeout(timer);
  }, []);
  return <div className={"rise d1"} style={{ marginTop: "30px", maxWidth: "580px", minHeight: "150px", boxSizing: "border-box" }}>
      <span className="sr-only">{prefix}{lines[0]}</span>
      <div aria-hidden="true" style={{ fontFamily: "'Manrope', sans-serif", fontSize: "clamp(20px, 1.9vw, 26px)", lineHeight: "1.3", fontWeight: "800", color: "#1C1C1C" }}>
        <span style={{ color: "#4A7324" }}>{prefix}</span>
        {text}
        <span className={"tw-cursor"} aria-hidden={"true"} style={{ display: "inline-block", width: "3px", height: "1em", marginLeft: "3px", verticalAlign: "-0.12em", background: "#4A7324" }} />
      </div>
    </div>;
}