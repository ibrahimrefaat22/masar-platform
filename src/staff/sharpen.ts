/**
 * Slides are 1920 pixels wide and most screens are wider. A browser stretches them softly.
 * This enlarges a slide to the exact pixels of the screen and keeps the edges of letters and lines crisp.
 * The method is AMD FidelityFX Super Resolution 1.0 (EASU, then RCAS).
 * Copyright (c) 2021 Advanced Micro Devices, Inc. All rights reserved. Licensed under the MIT licence:
 * https://github.com/GPUOpen-Effects/FidelityFX-FSR/blob/master/license.txt
 */
const HEAD = '#version 300 es\nprecision highp float;uniform sampler2D s;uniform vec2 from,to;out vec4 o;';
const VERTEX =
  '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';

const ENLARGE = `${HEAD}
vec3 at(ivec2 p){return texelFetch(s,clamp(p,ivec2(0),ivec2(from)-1),0).rgb;}
float light(vec3 c){return c.g+.5*(c.r+c.b);}
void edge(inout vec2 dir,inout float len,float w,float up,float left,float mid,float right,float down){
 float x=right-left,y=down-up;dir+=vec2(x,y)*w;
 float a=clamp(abs(x)/max(max(abs(right-mid),abs(mid-left)),1e-5),0.,1.),b=clamp(abs(y)/max(max(abs(down-mid),abs(mid-up)),1e-5),0.,1.);
 len+=(a*a+b*b)*w;}
void tap(inout vec3 sum,inout float all,vec2 off,vec2 dir,vec2 len,float lobe,float cut,vec3 c){
 vec2 v=vec2(dot(off,dir),dot(off,vec2(-dir.y,dir.x)))*len;float d=min(dot(v,v),cut),b=.4*d-1.,a=lobe*d-1.;
 b*=b;a*=a;float w=(1.5625*b-.5625)*a;sum+=c*w;all+=w;}
void main(){
 vec2 p=gl_FragCoord.xy*from/to-.5,f0=floor(p);p-=f0;ivec2 q=ivec2(f0);
 vec3 b=at(q+ivec2(0,-1)),c=at(q+ivec2(1,-1)),e=at(q+ivec2(-1,0)),f=at(q),g=at(q+ivec2(1,0)),h=at(q+ivec2(2,0)),i=at(q+ivec2(-1,1)),j=at(q+ivec2(0,1)),k=at(q+ivec2(1,1)),l=at(q+ivec2(2,1)),n=at(q+ivec2(0,2)),m=at(q+ivec2(1,2));
 float B=light(b),C=light(c),E=light(e),F=light(f),G=light(g),H=light(h),I=light(i),J=light(j),K=light(k),L=light(l),N=light(n),M=light(m);
 vec2 dir=vec2(0);float len=0.;
 edge(dir,len,(1.-p.x)*(1.-p.y),B,E,F,G,J);edge(dir,len,p.x*(1.-p.y),C,F,G,H,K);edge(dir,len,(1.-p.x)*p.y,F,I,J,K,N);edge(dir,len,p.x*p.y,G,J,K,L,M);
 float d=dot(dir,dir);dir=d<1./32768.?vec2(1,0):dir/sqrt(d);
 len*=.5;len*=len;float stretch=1./max(abs(dir.x),abs(dir.y));vec2 size=vec2(1.+(stretch-1.)*len,1.-.5*len);float lobe=.5-.29*len,cut=1./lobe;
 vec3 sum=vec3(0);float all=0.;
 tap(sum,all,vec2(0,-1)-p,dir,size,lobe,cut,b);tap(sum,all,vec2(1,-1)-p,dir,size,lobe,cut,c);tap(sum,all,vec2(-1,1)-p,dir,size,lobe,cut,i);tap(sum,all,vec2(0,1)-p,dir,size,lobe,cut,j);
 tap(sum,all,-p,dir,size,lobe,cut,f);tap(sum,all,vec2(-1,0)-p,dir,size,lobe,cut,e);tap(sum,all,vec2(1,1)-p,dir,size,lobe,cut,k);tap(sum,all,vec2(2,1)-p,dir,size,lobe,cut,l);
 tap(sum,all,vec2(2,0)-p,dir,size,lobe,cut,h);tap(sum,all,vec2(1,0)-p,dir,size,lobe,cut,g);tap(sum,all,vec2(1,2)-p,dir,size,lobe,cut,m);tap(sum,all,vec2(0,2)-p,dir,size,lobe,cut,n);
 o=vec4(clamp(sum/all,min(min(f,g),min(j,k)),max(max(f,g),max(j,k))),1);}`;

const CRISP = `${HEAD}
vec3 at(ivec2 p){return texelFetch(s,clamp(p,ivec2(0),ivec2(to)-1),0).rgb;}
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);vec3 b=at(p+ivec2(0,-1)),d=at(p+ivec2(-1,0)),e=at(p),f=at(p+ivec2(1,0)),h=at(p+ivec2(0,1));
 vec3 low=min(min(b,d),min(f,h)),high=max(max(b,d),max(f,h));
 vec3 down=min(low,e)/max(4.*high,1e-5),up=(1.-max(high,e))/min(4.*low-4.,-1e-5),v=max(-down,up);
 float w=max(-.1875,min(max(v.r,max(v.g,v.b)),0.))*.87;
 o=vec4((w*(b+d+f+h)+e)/(4.*w+1.),1);}`;

interface Tools {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  steps: [WebGLProgram, WebGLProgram];
}
let tools: Tools | null | undefined;

function prepare(): Tools | null {
  const canvas = document.createElement('canvas'),
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const build = (code: string) => {
    const program = gl.createProgram();
    for (const [kind, text] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, code],
    ] as const) {
      const part = gl.createShader(kind)!;
      gl.shaderSource(part, text);
      gl.compileShader(part);
      gl.attachShader(program, part);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program) ?? 'shader');
    return program;
  };
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      tools = undefined;
    },
    { once: true },
  );
  return { canvas, gl, steps: [build(ENLARGE), build(CRISP)] };
}

/** Draws the picture into `target` at `width` real pixels. False when it does not need it, or this device cannot. */
export function enlarge(picture: HTMLImageElement, target: HTMLCanvasElement, width: number): boolean {
  const from = [picture.naturalWidth, picture.naturalHeight] as const;
  if (!from[0] || width <= from[0] * 1.02) return false;
  try {
    if (tools === undefined) tools = prepare();
  } catch {
    tools = null;
  }
  if (!tools) return false;
  const { canvas, gl, steps } = tools,
    most = Math.min(3840, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
  const w = Math.min(Math.round(width), most),
    h = Math.round((w * from[1]) / from[0]);
  canvas.width = w;
  canvas.height = h;
  gl.viewport(0, 0, w, h);
  const texture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    return t;
  };
  const run = (step: WebGLProgram, source: WebGLTexture) => {
    gl.useProgram(step);
    gl.bindTexture(gl.TEXTURE_2D, source);
    gl.uniform2f(gl.getUniformLocation(step, 'from'), ...from);
    gl.uniform2f(gl.getUniformLocation(step, 'to'), w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const slide = texture();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  const middle = texture();
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, middle, 0);
  run(steps[0], slide);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  run(steps[1], middle);
  const good = gl.getError() === gl.NO_ERROR && !gl.isContextLost();
  if (good) {
    // the graphics card counts rows from the bottom
    target.width = w;
    target.height = h;
    const paint = target.getContext('2d')!;
    paint.setTransform(1, 0, 0, -1, 0, h);
    paint.drawImage(canvas, 0, 0);
  }
  gl.deleteTexture(slide);
  gl.deleteTexture(middle);
  gl.deleteFramebuffer(frame);
  return good;
}
