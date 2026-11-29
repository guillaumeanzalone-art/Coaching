// View model only: the existing Maëlle quest remains the sole gameplay source.
export function questView(player){
 const completed=player.quest===2,active=player.quest===1,count=completed?3:active?Math.min(3,Math.max(0,player.kills-player.questStart)):0
 return {title:'Garde de Valebrume',giver:'Maëlle',completed,active,count,goal:3,marker:player.quest===0?'!':active&&count===3?'?':null,objective:completed?'Quête terminée':!active?'Parler à Maëlle':count===3?'Retourner voir Maëlle':'Vaincre des créatures · '+count+'/3',rewards:'100 XP · 40 or · 3 potions'}
}
