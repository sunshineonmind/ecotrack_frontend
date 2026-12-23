import {useEffect,useRef} from "react";
import type {Bag,Grid} from "./api";
export function IsoMap({bags,grid}:{bags:Bag[];grid:Grid}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas?.getContext("2d");if(!canvas||!ctx)return;
  const maxZ=Math.max(1,...bags.map(b=>Math.min(100,b.positionZ))),unit=Math.min(40,Math.max(14,950/(grid.cols+grid.rows))),half=unit/2,vertical=unit*.82;
  const width=Math.ceil((grid.cols+grid.rows)*unit+60),height=Math.ceil((grid.cols+grid.rows)*half+maxZ*vertical+60);
  canvas.width=width;canvas.height=height;
  ctx.fillStyle="#edf4ef";ctx.fillRect(0,0,width,height);
  const x0=grid.rows*unit+30,y0=maxZ*vertical+20;
  const project=(x:number,y:number,z:number)=>[x0+(x-y)*unit,y0+(x+y)*half-z*vertical] as [number,number];
  function poly(points:[number,number][],fill:string,stroke="#44645666"){ctx!.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];if(i===0)ctx!.moveTo(x,y);else ctx!.lineTo(x,y);}ctx!.closePath();ctx!.fillStyle=fill;ctx!.fill();ctx!.strokeStyle=stroke;ctx!.stroke();}
  for(let y=0;y<grid.rows;y++)for(let x=0;x<grid.cols;x++)poly([project(x,y,0),project(x+1,y,0),project(x+1,y+1,0),project(x,y+1,0)],"#dbe7dc");
  const valid=bags.filter(b=>b.positionX>=0&&b.positionY>=0&&b.positionX<grid.cols&&b.positionY<grid.rows&&b.positionZ>=1&&b.positionZ<=100).sort((a,b)=>(a.positionX+a.positionY)-(b.positionX+b.positionY)||a.positionZ-b.positionZ);
  for(const b of valid){const {positionX:x,positionY:y,positionZ:z}=b,c=/^#[0-9a-f]{6}$/i.test(b.color??"")?b.color!:"#64748b";
   // Equal-cell geometry; size classes are recorded as metadata, not measured dimensions.
   const a=project(x,y,z),d=project(x+1,y,z),e=project(x+1,y+1,z),f=project(x,y+1,z),db=project(x+1,y,z-1),eb=project(x+1,y+1,z-1),fb=project(x,y+1,z-1);
   poly([f,e,eb,fb],c);poly([d,e,eb,db],c);poly([d,e,eb,db],"#00000026","#314c3b66");poly([a,d,e,f],c,"#ffffffaa");
   if(unit>=24){ctx.fillStyle="#fff";ctx.font="bold 9px sans-serif";ctx.textAlign="center";ctx.shadowColor="#000";ctx.shadowBlur=2;ctx.fillText(String(z), (a[0]+e[0])/2,(a[1]+e[1])/2+3);ctx.shadowBlur=0;}
  }
 },[bags,grid]);
 return <div className="iso-scroll"><canvas ref={ref} role="img" aria-label="Vista isometrica 3D della disposizione dei sacchi per strato"/><p className="storage-note">Vista schematica derivata da X, Y, Z. Il numero sul sacco indica lo strato, non l'altezza in metri.</p></div>;
}
