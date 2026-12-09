(function(root){
'use strict';
// Positions are offsets from the north gate line and the central meridian.
// Each block is [left, top, width, depth, object]. Pools and walls have no prop.
root.VBChapterRoomPlans={
 16:['Le Vestibule des veilleurs',416,336,[[-208,0,62,54,'wall'],[146,0,62,54,'wall'],[-160,66,43,54,'coffin'],[105,135,34,32,'pillar'],[-136,224,31,34,'coffin']]],
 17:['Les Ossuaires en vis-à-vis',384,352,[[-192,105,71,42,'wall'],[121,172,71,42,'wall'],[-99,193,35,24,'coffin'],[91,96,34,26,'coffin']]],
 18:['La Chapelle des cierges',448,352,[[-163,86,32,31,'pillar'],[132,86,32,31,'pillar'],[-163,198,32,31,'pillar'],[132,198,32,31,'pillar'],[-31,191,62,29,'altar']]],
 19:['Le Déambulatoire',416,368,[[-208,141,100,227,'wall'],[98,183,110,42,'wall'],[-4,263,31,28,'coffin'],[132,82,32,30,'coffin']]],
 20:['Crypte des Jumeaux',432,336,[[-188,106,32,45,'pillar'],[156,106,32,45,'pillar'],[-182,225,39,28,'coffin'],[143,225,39,28,'coffin']]],
 21:['Les Sépultures veuves',416,336,[[-155,61,45,33,'coffin'],[-92,153,30,58,'coffin'],[92,116,43,31,'coffin'],[135,217,46,34,'coffin']]],
 22:['La Nef profanée',448,368,[[-133,84,29,30,'pillar'],[-133,179,29,30,'pillar'],[-133,267,29,30,'pillar'],[103,116,29,30,'pillar'],[103,219,29,30,'pillar']]],
 23:['Les Trois Alcôves',448,336,[[-224,72,86,39,'wall'],[-224,199,77,38,'wall'],[149,122,75,59,'wall'],[106,77,31,29,'coffin'],[-90,233,38,33,'coffin']]],
 24:['La Promenade des spectres',480,336,[[-240,111,111,89,'wall'],[126,111,114,89,'wall'],[-53,209,36,45,'coffin'],[128,79,29,30,'pillar']]],
 25:['L’Autel en ruine',448,352,[[-34,136,68,31,'altar'],[-175,107,33,27,'pillar'],[142,204,33,27,'pillar'],[-157,239,41,23,'coffin'],[106,74,35,22,'coffin']]],
 26:['Les Galeries fendues',416,368,[[-208,118,101,32,'wall'],[104,193,104,34,'wall'],[-101,227,33,29,'pillar'],[81,79,36,36,'coffin']]],
 27:['Les Tombeaux des exilés',480,352,[[-194,87,36,27,'coffin'],[-148,154,38,25,'coffin'],[-196,236,36,27,'coffin'],[113,95,34,41,'coffin'],[156,208,37,48,'coffin']]],
 28:['Le Reliquaire à double nef',448,368,[[-24,102,48,38,'pillar'],[-24,220,48,42,'pillar'],[-169,157,31,28,'coffin'],[136,157,31,28,'coffin']]],
 29:['Le Parvis de pierre',448,352,[[-202,96,55,52,'altar'],[147,96,55,52,'pillar'],[-129,201,36,35,'coffin'],[92,201,36,35,'coffin']]],
 30:['Sanctuaire du Gwerotaur',480,368,[[-196,94,34,50,'pillar'],[163,165,33,48,'pillar'],[-175,261,40,36,'coffin'],[145,264,40,36,'coffin']]],
 31:['Le Goulet de lave',448,352,[[-224,119,145,67,'pool'],[83,119,141,67,'pool'],[-144,82,34,29,'rock'],[124,228,35,28,'rock']]],
 32:['Les Vasques jumelles',416,352,[[-177,100,67,81,'pool'],[105,208,70,72,'pool'],[113,81,35,30,'rock']]],
 33:['La Faille brisée',480,368,[[-240,76,108,58,'pool'],[113,178,127,56,'pool'],[-240,247,101,57,'pool'],[103,89,29,33,'rock']]],
 34:['Le Seuil de basalte',448,368,[[-34,133,68,42,'rock'],[-188,203,61,42,'pool'],[134,78,56,35,'pool'],[132,240,32,32,'rock']]],
 35:['La Forge infernale',448,352,[[-157,113,47,51,'rock'],[101,116,52,48,'rock'],[-104,232,69,32,'pool'],[131,221,47,34,'pool']]],
 36:['La Terrasse du colosse',480,384,[[-240,117,82,102,'pool'],[156,117,84,102,'pool'],[-137,249,36,38,'rock'],[103,253,36,35,'rock']]],
 37:['Les Veines de magma',480,368,[[-240,74,83,115,'pool'],[155,83,85,83,'pool'],[-83,231,123,33,'pool'],[97,180,35,35,'rock']]],
 38:['Fournaise du Pyromane',480,368,[[-194,104,42,38,'rock'],[151,151,42,42,'rock'],[-180,244,56,32,'pool'],[127,252,65,28,'pool']]],
 39:['Le Vestibule solaire',448,352,[[-155,92,34,36,'obelisk'],[121,92,34,36,'obelisk'],[-224,188,100,39,'pool'],[136,233,41,35,'rock']]],
 40:['Les Braises du temple',448,368,[[-181,94,46,36,'rock'],[125,94,46,36,'rock'],[-58,147,41,53,'pool'],[28,228,49,32,'pool']]],
 41:['La Cour des Adorateurs',480,368,[[-165,120,31,31,'obelisk'],[135,120,31,31,'obelisk'],[-165,211,31,29,'obelisk'],[135,211,31,29,'obelisk'],[-23,260,46,25,'pool']]],
 42:['Le Pont de l’obsidienne',480,384,[[-240,140,175,79,'pool'],[65,140,175,79,'pool'],[-143,73,36,31,'rock'],[114,257,34,27,'obelisk']]],
 43:['Les Remparts calcinés',480,352,[[-240,95,102,35,'rock'],[135,195,105,35,'rock'],[-206,218,49,57,'pool'],[154,78,43,61,'pool']]],
 44:['La Garde du Zénith',448,368,[[-171,86,32,30,'obelisk'],[138,86,32,30,'obelisk'],[-126,159,36,30,'rock'],[91,159,36,30,'rock'],[-54,262,109,26,'pool']]],
 45:['Sanctuaire du Zénith',480,368,[[-196,110,33,35,'obelisk'],[163,110,33,35,'obelisk'],[-176,248,33,32,'obelisk'],[143,248,33,32,'obelisk']]],
};
})(globalThis);
