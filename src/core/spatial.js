export class SpatialGrid {
  constructor(cellSize=32){if(!Number.isFinite(cellSize)||cellSize<=0)throw new RangeError("cell size");this.size=cellSize;this.cells=new Map();}
  rebuild(actors){
    this.cells.clear();
    for(const a of actors){
      const key=this.key(Math.floor(a.x/this.size),Math.floor(a.z/this.size));
      if(!this.cells.has(key))this.cells.set(key,[]);
      this.cells.get(key).push(a);
    }
  }
  key(x,z){return x+","+z;}
  within(x,z,r){
    if(![x,z,r].every(Number.isFinite)||r<0)throw new RangeError("radius query");
    const hits=[];
    for(let iz=Math.floor((z-r)/this.size);iz<=Math.floor((z+r)/this.size);iz++)
      for(let ix=Math.floor((x-r)/this.size);ix<=Math.floor((x+r)/this.size);ix++)
        for(const a of this.cells.get(this.key(ix,iz))??[])
          if((a.x-x)**2+(a.z-z)**2<=r*r)hits.push(a);
    return hits;
  }
}
