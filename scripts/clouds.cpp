// Offline volume renderer for the banks of clouds. Pipe RGBA output to ImageMagick.
#include <cmath>
#include <cstdlib>
#include <algorithm>
#include <thread>
#include <vector>
#include <cstdio>
#include <atomic>
using namespace std;
constexpr int W=2400,H=1000;
unsigned char img[H][W][4];
float field[128][128][128];
float mixf(float a,float b,float t){return a*(1-t)+b*t;}
float ease(float x){return x*x*(3-2*x);}
float noise(float x,float y,float z){
 x+=512;y+=512;z+=512;
 int i=int(x)&127,j=int(y)&127,k=int(z)&127,l=(i+1)&127,m=(j+1)&127,n=(k+1)&127;
 float u=ease(x-int(x)),v=ease(y-int(y)),w=ease(z-int(z));
 return mixf(mixf(mixf(field[k][j][i],field[k][j][l],u),mixf(field[k][m][i],field[k][m][l],u),v),
             mixf(mixf(field[n][j][i],field[n][j][l],u),mixf(field[n][m][i],field[n][m][l],u),v),w);
}
struct Puff{float x,y,z,r;};
Puff cloud[]={
 {-10,450,0,278},{210,560,12,235},{410,640,0,165},{592,759,-33,173},{824,774,-83,139},{990,869,-40,186},{1200,864,-30,147},{1362,807,-80,137},{1484,713,-20,118},{1704,710,-20,190},{1920,611,0,164},{2085,463,-40,185},{2300,472,0,277},{2470,322,0,179},
 {-13,823,250,330},{258,804,242,194},{482,886,242,203},{642,1022,250,173},{803,957,275,137},{1004,1046,290,176},{1256,1041,240,175},{1483,958,222,197},{1710,913,229,153},{1813,909,200,151},{1990,810,244,178},{2240,868,211,237},{2432,701,224,216},
 {20,1090,528,265},{322,1100,538,180},{591,1136,545,192},{1604,1180,562,220},{1932,1042,499,211},{2223,1071,533,243},{2463,985,558,214}
};
float dist(float x,float y,float z){
 float d=1000;
 for(auto p:cloud){
   float a=x-p.x,b=y-p.y,c=z-p.z;
   if(abs(a)>p.r+d+45) continue;
   float q=sqrtf(a*a+b*b+c*c)-p.r;
   float h=max(45.f-abs(d-q),0.f);
   d=min(d,q)-h*h/180;
 }
 if(d>140)return d;
 float a=68; x*=.009;y*=.009;z*=.009;
 for(int j=0;j<7;j++){d+=noise(x,y,z)*a;float t=x;x=y*2.07;y=z*2.07;z=t*2.07;a*=.52;}
 return d;
}
atomic_int row{0};
void render(){
 int y;
 while((y=row++)<H)for(int x=0;x<W;x++){
  float r=0,g=0,b=0,alpha=0;
  unsigned int seed=x*6511+y*7129;
  auto rnd=[&](){seed=1664525*seed+1013904223;return (seed>>8)/16777216.f;};
  for(float z=840+rnd()*4;z>-340&&alpha<.998;){
   float d=dist(x,y,z);
   if(d>12){ z-=max(3.f,d*.46f); continue;}
   float a=clamp((12-d)*.011f,0.f,.32f)*(1-alpha);
   float light=0,occ=0;
   for(float t:{12.f,34.f,80.f,156.f,300.f}){
     float v=dist(x-.38*t,y-.88*t,z+.29*t);
     light+=clamp(.38f+(v-d)*1.15f/t,0.f,1.f);
     occ+=clamp(-v/t,0.f,1.f);
   }
   light=clamp(light*.184f-occ*.063f,0.f,1.f);
   float red=mixf(154,255,min(1.f,light*1.75f)), green=mixf(114,261,light), blue=mixf(219,255,light);
   float mist=.09f+max(0.f,(390-z)*.00082f);
   r+=a*mixf(red,255,mist); g+=a*mixf(green,208,mist); b+=a*mixf(blue,245,mist);
   alpha+=a;z-=4.8;
  }
  if(alpha>0){
    auto pixel=img[y][x];
    pixel[0]=min(255.f,r/alpha+1);pixel[1]=min(255.f,g/alpha+1);pixel[2]=min(255.f,b/alpha+1);pixel[3]=min(255.f,alpha*256);
  }
 }
}
int main(){
 for(auto &slice:field)for(auto &line:slice)for(float &p:line)p=rand()*2.f/float(RAND_MAX)-1;
 vector<thread> pool;
 for(int i=0;i<10;i++)pool.emplace_back(render);
 for(auto &t:pool)t.join();
 fwrite(img,1,sizeof img,stdout);
}
