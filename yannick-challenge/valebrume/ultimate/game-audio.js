(function(root){
'use strict';
let context,master,musicGain,sfxGain,lastHit=-10,allowed=false,hidden=false;
let current=null,fading=null,desired,playedCue,clock=0,fadeAt=0;
const fadeSeconds=.65;
let options={music:true,sfx:true,master:85,musicVolume:65,sfxVolume:85};
function update(){
 if(context){
  for(const [node,value] of [[master,options.master],[musicGain,options.music?options.musicVolume:0],[sfxGain,options.sfx?options.sfxVolume:0]]){
   node.gain.setValueAtTime(value/100,context.currentTime);
  }
 }
 if(!options.music)cut();
 else {volume(current);volume(fading);}
}
function volume(deck){
 if(!deck)return;
 const value=deck.mix*deck.track.volume;
 if(deck.gain)deck.gain.gain.setValueAtTime(value,context.currentTime);
 else deck.audio.volume=Math.max(0,Math.min(1,value*options.musicVolume*options.master/10000));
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
 if(deck?.audio.paused&&!deck.audio.ended)void deck.audio.play()?.catch(()=>{});
}
function ensureContext(){
 const Audio=root.AudioContext||root.webkitAudioContext;
 if(!Audio||hidden)return false;
 try{
  if(!context){
   context=new Audio();master=context.createGain();musicGain=context.createGain();sfxGain=context.createGain();
   musicGain.connect(master);sfxGain.connect(master);master.connect(context.destination);update();
  }
  if(context.state==='suspended'||context.state==='interrupted')void context.resume().catch(()=>{});
  return context.state==='running';
 }catch{return false}
}
function unlock(){
 allowed=true;ensureContext();
 if(!hidden&&options.music){if(!current)playedCue=undefined;music(desired,clock);play(current);}
 return context?.state==='running';
}
function voice(channel,hz,duration,volume,end=hz,delay=0,wave='sine'){
 const oscillator=context.createOscillator(),gain=context.createGain(),start=context.currentTime+delay;
 oscillator.type=wave;
 oscillator.frequency.setValueAtTime(hz,start);
 oscillator.frequency.exponentialRampToValueAtTime(end,start+duration);
 gain.gain.setValueAtTime(volume,start);
 gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
 oscillator.connect(gain);gain.connect(channel);
 oscillator.onended=()=>{oscillator.disconnect?.();gain.disconnect?.()};
 oscillator.start(start);oscillator.stop(start+duration);
}
const notes={
 blade:[310,.075,.038],punch:[126,.055,.05],heavy:[83,.10,.063],hit:[210,.06,.035],crit:[520,.12,.06],
 kill:[130,.16,.045],dodge:[350,.11,.04],loot:[740,.22,.055],active:[420,.24,.055],death:[95,.45,.06],
 room:[620,.23,.05],hurt:[118,.13,.048],projectile:[280,.08,.024],level:[780,.22,.055],menu:[470,.07,.027]
};
function tone(type,clock=0){
 if(!options.sfx||!allowed||!ensureContext()||type==='hit'&&clock>=lastHit&&clock-lastHit<.09)return;
 if(type==='hit')lastHit=clock;
 const [hz,length,amp]=notes[type]||notes.hit;
 voice(sfxGain,hz,length,amp,hz*(type==='death'||type==='hurt'?.5:1.25),0,['hit','punch','heavy','hurt'].includes(type)?'triangle':'sine');
}
function music(cue,time){
 desired=cue;clock=time;
 if(!allowed||hidden||!options.music)return;
 if(cue!==playedCue){
  const track=root.VBMusicCatalog?.catalog[cue];playedCue=cue;
  if(current&&track?.path===current.track.path){
   current.track=track;current.audio.loop=track.loop;
  }else{
   release(fading);fading=current;if(fading)fading.fadeFrom=fading.mix;
   current=track?createTrack(track):null;fadeAt=time;
   play(current);
  }
 }
 const phase=Math.min(1,Math.max(0,(time-fadeAt)/fadeSeconds));
 if(current){current.mix=phase;volume(current);}
 if(fading){
  if(phase===1){release(fading);fading=null;}
  else{fading.mix=fading.fadeFrom*(1-phase);volume(fading);}
 }
}
function suspend(){
 hidden=true;current?.audio.pause();release(fading);fading=null;
 if(context?.state==='running')void context.suspend().catch(()=>{});
}
function resume(){hidden=false;if(allowed){ensureContext();play(current);}}
function preferences(value){
 const enabled=options.music;options={...options,...value};update();
 if(!enabled&&options.music){playedCue=undefined;music(desired,clock);}
}
root.VBGameAudio={options:preferences,tone,music,unlock,suspend,resume,cut};
})(globalThis);
