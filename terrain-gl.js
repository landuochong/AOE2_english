// Opt-in static terrain backing layer. Foreground sprites, fog and hit tests
// keep using the same Canvas2D world coordinates.
const terrainGL = (() => {
  let requested = new URLSearchParams(location.search).get("webgl") === "1";
  let layer,
    gl,
    view,
    dirty = true,
    previous = "";
  async function setup() {
    if (!requested) return;
    layer = document.createElement("canvas");
    layer.id = "terrainGL";
    layer.style.cssText =
      "position:fixed;inset:0;width:100%;height:100%;pointer-events:none";
    gl = layer.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) return;
    try {
      const program = gl.createProgram();
      function shader(type, source) {
        const part = gl.createShader(type);
        gl.shaderSource(part, source);
        gl.compileShader(part);
        if (!gl.getShaderParameter(part, gl.COMPILE_STATUS))
          throw Error(gl.getShaderInfoLog(part));
        gl.attachShader(program, part);
        gl.deleteShader(part);
      }
      shader(
        gl.VERTEX_SHADER,
        `#version 300 es
   uniform vec4 view;
   out vec2 coord;
   void main(){
    vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
    gl_Position=vec4(2.*p-1.,0.,1.);
    coord=view.xy+vec2(p.x,1.-p.y)*view.zw;
   }`,
      );
      shader(
        gl.FRAGMENT_SHADER,
        `#version 300 es
   precision highp float;
   in vec2 coord;
   uniform sampler2D terrain;
   out vec4 color;
   void main(){color=texture(terrain,coord);}`,
      );
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      view = gl.getUniformLocation(program, "view");
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      layer.addEventListener("webglcontextlost", fallback);
      layer.hidden = true;
      canvas.before(layer);
      if (location.protocol === "file:")
        await new Promise((done, fail) => {
          const script = document.createElement("script");
          script.onload = done;
          script.onerror = fail;
          script.src = "art/land-local.js";
          document.head.append(script);
        });
    } catch {
      fallback();
    }
  }
  function fallback() {
    if (layer) layer.remove();
    gl = null;
  }
  function paint() {
    if (!gl) return false;
    const w = innerWidth / S,
      h = innerHeight / S;
    if (w > land.width || h > land.height) {
      layer.hidden = true;
      return false;
    }
    try {
      const key = [cx, cy, S, canvas.width, canvas.height].join(",");
      layer.hidden = false;
      if (dirty || key !== previous) {
        if (dirty) {
          if (land.width > gl.getParameter(gl.MAX_TEXTURE_SIZE))
            throw Error("Texture too wide");
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            land,
          );
          if (gl.getError() !== gl.NO_ERROR)
            throw Error("Terrain upload failed");
          dirty = false;
        }
        if (layer.width !== canvas.width || layer.height !== canvas.height) {
          layer.width = canvas.width;
          layer.height = canvas.height;
          gl.viewport(0, 0, layer.width, layer.height);
        }
        gl.uniform4f(
          view,
          (cx - w / 2 - world.left) / land.width,
          (cy - h / 2 - world.top) / land.height,
          w / land.width,
          h / land.height,
        );
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        previous = key;
      }
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      return true;
    } catch {
      fallback();
      return false;
    }
  }
  return {
    setup,
    paint,
    invalidate() {
      dirty = true;
    },
  };
})();
