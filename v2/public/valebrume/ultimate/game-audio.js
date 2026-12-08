(function(root){
'use strict';
let context,master,musicGain,sfxGain,lastMusic=-10,lastHit=-10,lastZone;
const voices=new Set();
let options={music:true,sfx:true,master:85,musicVolume:65,sfxVolume:85};
function update(){
 if(!context)return;
 for(const [node,value] of [[master,options.master],[musicGain,options.music?options.musicVolume:0],[sfxGain,options.sfx?options.sfxVolume:0]]){
  node.gain.setValueAtTime(value/100,context.currentTime);
 }
 if(!options.music)stopMusic();
}
function stopMusic(){
 for(const node of voices){try{node.stop()}catch{}}
 voices.clear();lastMusic=-10;
}
function unlock(){
 const Audio=root.AudioContext||root.webkitAudioContext;
 if(!Audio)return false;
 try{
  if(!context){
   context=new Audio();master=context.createGain();musicGain=context.createGain();sfxGain=context.createGain();
   musicGain.connect(master);sfxGain.connect(master);master.connect(context.destination);update();
  }
  if(context.state==='suspended')void context.resume().catch(()=>{});
  return context.state==='running';
 }catch{return false}
}
function voice(channel,hz,duration,volume,end=hz,delay=0,wave='sine'){
 const oscillator=context.createOscillator(),gain=context.createGain(),start=context.currentTime+delay;
 oscillator.type=wave;
 oscillator.frequency.setValueAtTime(hz,start);
 oscillator.frequency.exponentialRampToValueAtTime(end,start+duration);
 gain.gain.setValueAtTime(volume,start);
 gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
 oscillator.connect(gain);gain.connect(channel);
 if(channel===musicGain)voices.add(oscillator);
 oscillator.onended=()=>{voices.delete(oscillator);oscillator.disconnect?.();gain.disconnect?.()};
 oscillator.start(start);oscillator.stop(start+duration);
}
const notes={
 blade:[310,.075,.038],punch:[126,.055,.05],heavy:[83,.10,.063],hit:[210,.06,.035],crit:[520,.12,.06],
 kill:[130,.16,.045],dodge:[350,.11,.04],loot:[740,.22,.055],active:[420,.24,.055],death:[95,.45,.06],
 room:[620,.23,.05],hurt:[118,.13,.048],projectile:[280,.08,.024],level:[780,.22,.055],menu:[470,.07,.027]
};
function tone(type,clock=0){
 if(!options.sfx||!unlock()||type==='hit'&&clock>=lastHit&&clock-lastHit<.09)return;
 if(type==='hit')lastHit=clock;
 const [hz,length,amp]=notes[type]||notes.hit;
 voice(sfxGain,hz,length,amp,hz*(type==='death'||type==='hurt'?.5:1.25),0,['hit','punch','heavy','hurt'].includes(type)?'triangle':'sine');
}
function music(zone,clock){
 if(lastZone!==zone){lastZone=zone;stopMusic()}
 if(!options.music||context?.state!=='running'||clock>=lastMusic&&clock-lastMusic<2.8)return;
 lastMusic=clock;
 const chord=[[196,247,294],[146,174,220],[110,131,165],[164,196,233],[130.81,155.56,185]][zone]||[110,131,165];
 chord.forEach((hz,i)=>voice(musicGain,hz,2.1,.018,hz,i*.17));
}
function suspend(){
 if(context?.state==='running')void context.suspend().catch(()=>{});
}
root.VBGameAudio={options:value=>{options={...options,...value};update()},tone,music,unlock,suspend};
})(globalThis);
