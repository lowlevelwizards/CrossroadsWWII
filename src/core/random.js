// Coordinate-keyed deterministic random, independent of iteration order.
export function hash32(seed, x=0, z=0, channel=0) {
  let n=(seed ^ Math.imul(x,0x9e3779b1) ^ Math.imul(z,0x85ebca77) ^ Math.imul(channel,0xc2b2ae3d))>>>0;
  n=Math.imul(n^(n>>>16),0x7feb352d)>>>0;
  n=Math.imul(n^(n>>>15),0x846ca68b)>>>0;
  return (n^(n>>>16))>>>0;
}
export const random=(seed,x=0,z=0,channel=0)=>hash32(seed,x,z,channel)/4294967296;
