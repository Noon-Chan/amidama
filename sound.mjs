const AudioEngine=window.AudioContext||window.webkitAudioContext;
let ctx,bus,buffers={},loading,playing=new Set(),music=null,wantsMusic=false;
export function prepare(){
 if(!AudioEngine)return;
 if(!ctx){ctx=new AudioEngine();bus=ctx.createGain();bus.gain.value=.48;bus.connect(ctx.destination);}
 if(ctx.state!=='running')ctx.resume().catch(()=>{});
 if(!loading)loading=Promise.all(['roll','well','wood','bgm'].map(async name=>{
  const r=await fetch(new URL(name+'.wav',import.meta.url));
  if(!r.ok)throw Error('Sound asset unavailable');
  buffers[name]=await ctx.decodeAudioData(await r.arrayBuffer());
 })).then(()=>{if(wantsMusic&&!music)startMusic()}).catch(()=>{loading=null});
}
function play(name,level,rate,pan,loop=false,randomOffset=loop){
 if(!ctx||ctx.state!=='running'||!buffers[name])return null;
 const source=ctx.createBufferSource(),gain=ctx.createGain();
 source.buffer=buffers[name];source.loop=loop;source.playbackRate.value=rate;gain.gain.value=level;
 let stereo=null;source.connect(gain);
 if(ctx.createStereoPanner){stereo=ctx.createStereoPanner();stereo.pan.value=pan;gain.connect(stereo);stereo.connect(bus)}else gain.connect(bus);
 const voice={source,gain,stereo};source.onended=()=>{playing.delete(voice);source.disconnect();gain.disconnect();stereo?.disconnect()};
 playing.add(voice);source.start(0,randomOffset?Math.random()*source.buffer.duration:0);return voice;
}
export function oneShot(name,rate,pan=0){play(name,name==='wood'?.28:.54,rate,pan)}
export function rolling(){return play('roll',0,1,0,true)}
export function adjust(voice,level,rate,pan){
 const t=ctx.currentTime;voice.gain.gain.setTargetAtTime(level,t,.024);voice.source.playbackRate.setTargetAtTime(rate,t,.064);voice.stereo?.pan.setTargetAtTime(pan,t,.033);
}
export function stop(voice){
 if(!voice||!playing.has(voice))return;
 playing.delete(voice);const t=ctx.currentTime;voice.gain.gain.setTargetAtTime(0,t,.013);voice.source.stop(t+.058);
}
function startMusic(){
 music=play('bgm',0,1,0,true,false);
 if(music)music.gain.gain.setTargetAtTime(.72,ctx.currentTime,.24);
}
export function setAudio(on){
 wantsMusic=on;
 if(on){prepare();if(!music)startMusic()}else{stopAll();stop(music);music=null}
}
export function stopAll(){for(const voice of playing)if(voice!==music)stop(voice)}

