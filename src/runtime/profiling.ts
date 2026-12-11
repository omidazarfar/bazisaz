/** Optional CPU distributions. No sampling/history allocation exists until Game.startProfile(). */
export const PROFILE_LIMITS = {categories:32,samples:256} as const;
interface Series {values:number[];next:number;total:number;sum:number;worst:number}
export class ProfileSamples {
  private series=new Map<string,Series>();
  rejected=0;
  add(name:string,ms:number):void {
    if(!Number.isFinite(ms)||ms<0){this.rejected++;return;}
    let s=this.series.get(name);
    if(!s){if(this.series.size>=PROFILE_LIMITS.categories){this.rejected++;return;}s={values:[],next:0,total:0,sum:0,worst:0};this.series.set(name,s);}
    s.total++;s.sum+=ms;s.worst=Math.max(s.worst,ms);
    if(s.values.length<PROFILE_LIMITS.samples)s.values.push(ms);else{s.values[s.next]=ms;s.next=(s.next+1)%PROFILE_LIMITS.samples;}
  }
  read(names?:string[]) {
    const categories:Record<string,{count:number;retained:number;mean:number;median:number;p95:number;worst:number;windowMean:number;windowWorst:number}>={};
    for(const [name,s] of this.series){if(names&&!names.includes(name))continue;
      const a=[...s.values].sort((a,b)=>a-b),n=a.length;
      categories[name]={count:s.total,retained:n,mean:s.sum/s.total,median:n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2,p95:a[Math.max(0,Math.ceil(n*.95)-1)],worst:s.worst,windowMean:a.reduce((x,y)=>x+y,0)/n,windowWorst:a[n-1]};
    }
    return {unit:'CPU milliseconds',limits:{...PROFILE_LIMITS},quantiles:'latest retained samples; mean/worst/count are lifetime since start',rejected:this.rejected,categories};
  }
}
