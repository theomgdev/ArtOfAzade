import { clamp, ease } from '../math.js'

// A camera frame, specified in units of wingspan. The near side is +Z.
export function view(w,h){
  const halfHeight=Math.max(1.085,1.54*h/w)
  return [halfHeight*w/h,halfHeight]
}

function matrix(view, x, y, size, roll, pitch, yaw) {
  const c=Math.cos(roll),s=Math.sin(roll),u=Math.cos(pitch),v=Math.sin(pitch)
  const a=Math.cos(yaw),b=Math.sin(yaw)
  const X=size/view[0],Y=size/view[1],Z=-.32*size
  return new Float32Array([
    X*(c*a-s*v*b),Y*(s*a+c*v*b),-Z*u*b,0,
    -X*s*u,Y*c*u,Z*v,0,
    X*(c*b+s*v*a),Y*(s*b-c*v*a),Z*u*a,0,
    x,y,0,1
  ])
}

// A landing is a small performance of its own. Hover first, bank into
// the descent, fold the forewings and settle with the feet on the finger.
export function pose(frame,view) {
  const {time:t,perch=0,point=[0,0],drift=[0,0],open=1,turn=0}=frame
  const {sin,cos}=Math
  const moving=sin(.23*t+1.3)
  const air=1-perch
  const flight=Math.sin(Math.PI*perch)
  const size=(.931+.033*moving)*(1-.71*perch)*(.7+.3*open)
  const x=(.031*sin(.326*t)+drift[0]*.032)*air+point[0]*perch+.16*flight*sin(t*3.)
  const y=(.038*sin(t*.85)-.002+drift[1]*.025)*air+perch*(point[1]+.13/view[1])+.18*flight
  const roll=(.043*sin(t*.39)-drift[0]*.048)*air+.08*perch-.25*flight*sin(t*3.)
  const pitch=-.11+.12*sin(t*.56)+.25*drift[1]-.22*perch
  const yaw=.22*sin(t*.47)+drift[0]*.36+turn+.38*flight
  // A moving close-up can follow an eye spot in the film.
  const {zoom=1,focus=[0,0]}=frame
  const anchor=[x-(zoom-1)*focus[0]/view[0],y-(zoom-1)*focus[1]/view[1]]
  const spread=clamp(.5+.5*cos(t*.94))
  const flutter=(frame.flutter??0)*(.5+.5*cos(t*18.))
  const flap=flutter*.73+.135+.24*spread+.061*sin(2.45*t)+.27*perch*(1+sin(t*2.9))+
    (.26+.2*flight)*flight*(1+sin(27*t))+.92*(1-open)
  return {matrix:matrix(view,...anchor,size*zoom,roll,pitch,yaw),anchor,size:size*zoom,flap,yaw}
}
