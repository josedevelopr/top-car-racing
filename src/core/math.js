export const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,lambda,dt)=>lerp(a,b,1-Math.exp(-lambda*dt));
export const wrapAngle=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
export const angleDelta=(from,to)=>wrapAngle(to-from);
export const forwardOf=(heading)=>({x:Math.sin(heading),z:Math.cos(heading)});
export const leftOf=(heading)=>({x:Math.cos(heading),z:-Math.sin(heading)});
export const speedKmh=(ms)=>ms*3.6;
