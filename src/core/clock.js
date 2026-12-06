export const DT=1/20;
export function createClock({maxSteps=8,maxDebt=0.5}={}) {
  let debt=0,dropped=0;
  return {
    advance(seconds,speed,step) {
      if(!Number.isFinite(seconds)||seconds<0||![0,1,2,4].includes(speed)) throw new RangeError("Invalid clock input");
      if(speed===0)return {steps:0,debt,dropped};
      const pending=debt+seconds*speed;
      dropped+=Math.max(0,pending-maxDebt);
      debt=Math.min(maxDebt,pending);
      const count=Math.min(maxSteps,Math.floor((debt+1e-9)/DT));
      for(let i=0;i<count;i++){step();debt=Math.max(0,debt-DT);}
      return {steps:count,debt,dropped};
    },
    reset(){debt=0;dropped=0;}
  };
}
