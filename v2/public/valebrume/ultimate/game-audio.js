(function(root){
'use strict';
let context,master,musicGain,sfxGain,allowed=false,hidden=false,resuming=false,voices=0,ducked=false;
let current=null,fading=null,desired,playedCue,clock=0,fadeAt=0;
const fadeSeconds=.65;
const recentEffects=new Map();
let options={music:true,sfx:true,master:85,musicVolume:65,sfxVolume:85};
function update(){
 if(context){
  for(const [node,value] of [[master,options.master],[musicGain,options.music&&!ducked?options.musicVolume:0],[sfxGain,options.sfx&&!ducked?options.sfxVolume:0]]){
   node.gain.setValueAtTime(value/100,context.currentTime);
  }
 }
 if(!options.music)cut();
 else {volume(current);volume(fading);}
}
function volume(deck){
 if(!deck)return;
 const value=deck.mix*deck.track.volume;
 const target=deck.gain?value:ducked?0:Math.max(0,Math.min(1,value*options.musicVolume*options.master/10000));
 if(deck.volume===target)return;
 deck.volume=target;
 if(deck.gain)deck.gain.gain.setValueAtTime(target,context.currentTime);
 else deck.audio.volume=target;
}
function release(deck){
 if(!deck)return;
 deck.audio.pause();deck.audio.removeAttribute('src');deck.audio.load();
 deck.source?.disconnect();deck.gain?.disconnect();
}
function cut(){
 release(current);release(fading);current=fading=null;
 playedCue=desired;
}
function createTrack(track){
 if(typeof root.Audio!=='function')return null;
 const audio=new root.Audio(),deck={audio,track,mix:0};
 audio.preload='metadata';audio.loop=track.loop;audio.src=track.path;
 if(context?.createMediaElementSource){
  try{
   deck.source=context.createMediaElementSource(audio);
   deck.gain=context.createGain();deck.source.connect(deck.gain);deck.gain.connect(musicGain);
  }catch{deck.source?.disconnect();deck.gain=null;}
 }
 volume(deck);return deck;
}
function play(deck){
 if(!deck?.audio.paused||deck.audio.ended||deck.playing)return;
 const pending=Promise.resolve(deck.audio.play());
 deck.playing=pending;
 void pending.catch(()=>{}).finally(()=>{if(deck.playing===pending)deck.playing=null});
}
function ensureContext(){
 const Audio=root.AudioContext||root.webkitAudioContext;
 if(!Audio||hidden)return false;
 try{
  if(!context){
   context=new Audio();master=context.createGain();musicGain=context.createGain();sfxGain=context.createGain();
   musicGain.connect(master);sfxGain.connect(master);master.connect(context.destination);update();
  }
  if(!resuming&&(context.state==='suspended'||context.state==='interrupted')){
   resuming=true;
   void context.resume().catch(()=>{}).finally(()=>{resuming=false});
  }
  return context.state==='running';
 }catch{return false}
}
function unlock(){
 allowed=true;ensureContext();
 if(!hidden&&options.music){if(!current)playedCue=undefined;music(desired,clock);play(current);}
 return context?.state==='running';
}
function voice(channel,hz,duration,volume,end=hz,delay=0,wave='sine'){
 if(voices>=10)return;
 const oscillator=context.createOscillator(),gain=context.createGain(),start=context.currentTime+delay;
 voices++;
 oscillator.type=wave;
 oscillator.frequency.setValueAtTime(hz,start);
 oscillator.frequency.exponentialRampToValueAtTime(end,start+duration);
 gain.gain.setValueAtTime(volume,start);
 gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
 oscillator.connect(gain);gain.connect(channel);
 oscillator.onended=()=>{voices--;oscillator.disconnect?.();gain.disconnect?.()};
 oscillator.start(start);oscillator.stop(start+duration);
}
const notes={
 blade:[310,.075,.038],punch:[126,.055,.05],heavy:[83,.10,.063],hit:[210,.06,.035],crit:[520,.12,.06],
 kill:[130,.16,.045],dodge:[350,.11,.04],loot:[740,.22,.055],active:[420,.24,.055],death:[95,.45,.06],
 room:[620,.23,.05],hurt:[118,.13,.048],projectile:[280,.08,.024],level:[780,.22,.055],menu:[470,.07,.027]
};
function tone(type){
 if(!options.sfx||!allowed||!ensureContext())return;
 const now=context.currentTime,last=recentEffects.get(type)??-Infinity;
 if(now-last<(type==='hit'?.09:.055))return;
 recentEffects.set(type,now);
 const [hz,length,amp]=notes[type]||notes.hit;
 voice(sfxGain,hz,length,amp,hz*(type==='death'||type==='hurt'?.5:1.25),0,['hit','punch','heavy','hurt'].includes(type)?'triangle':'sine');
 if(type==='crit')voice(sfxGain,880,.13,.035,1320,.028,'triangle');
}
function music(cue,time){
 desired=cue;clock=time;
 if(!allowed||hidden||!options.music)return;
 if(cue!==playedCue){
  const track=root.VBMusicCatalog?.catalog[cue];playedCue=cue;
  if(current&&track?.path===current.track.path){
   current.track=track;current.audio.loop=track.loop;
  }else if(playedCue===null&&current?.track.id==='sixtyseven'){
   cut();
  }else{
   release(fading);fading=current;if(fading)fading.fadeFrom=fading.mix;
   current=track?createTrack(track):null;fadeAt=time;
   play(current);
  }
 }
 advance(time);
}
function advance(time){
 clock=time;
 if(!allowed||hidden||!options.music||!fading&&(!current||current.mix===1))return;
 const phase=Math.min(1,Math.max(0,(time-fadeAt)/fadeSeconds));
 if(current){current.mix=phase;volume(current);}
 if(fading){
  if(phase===1){release(fading);fading=null;}
  else{fading.mix=fading.fadeFrom*(1-phase);volume(fading);}
 }
}
function suspend(){
 hidden=true;
 if(current){current.audio.pause();current.playing=null;}
 release(fading);fading=null;
 if(context?.state==='running')void context.suspend().catch(()=>{});
}
function resume(){hidden=false;if(allowed){ensureContext();music(desired,clock);play(current);}}
function preferences(value){
 const enabled=options.music;options={...options,...value};update();
 if(!enabled&&options.music){playedCue=undefined;music(desired,clock);}
}
function duck(value){if(ducked!==value){ducked=value;update()}}
root.VBGameAudio={options:preferences,tone,music,advance,unlock,suspend,resume,cut,duck};
})(globalThis);
