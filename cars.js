/* THE CARS: a catalogue of original designs, and the code that turns each description into a 3D shape.
   Sizes are in metres. Heights are measured from the ground, "t" runs from 0 at the rear bumper to 1 at the nose. */
'use strict';

/* ---------- Catalogue ----------
   deck: height of bonnet/boot along the car      sh: height of the shoulder line      gh.z: rear glass base, roof rear, roof front, windscreen base
   stats are 0-100: top speed, acceleration, handling, brakes, nitro */
const CARS=[
{id:'pip',lvl:1,snd:{lo:30,hi:92,g:5,rough:.55,bright:.3},brand:'Fennic',name:'Pip',kind:'City hatch',ev:0,price:0,bonus:0,spec:'1.0 litre three-cylinder, 71 hp',stats:{top:12,acc:14,han:34,brk:26,nos:20},
 paint:'#f7c325',bg:['#2f8f8a','#256f6c','#f7dd8a'],rims:0,
 L:3.5,W:1.62,H:1.5,wb:2.3,fo:.62,R:.29,tw:.17,gc:.17,nf:.2,nr:.12,rkF:.16,rkR:.1,
 deck:[[0,.88],[.08,.95],[.2,.98],[.72,.99],[.88,.9],[1,.7]],sh:[[0,.86],[.5,.9],[.8,.86],[1,.66]],
 gh:{z:[.012,.1,.58,.8],gb:.95,gt:.8,win:[[.12,.42],[.44,.74]],sl:.1},door:[[-.1,.95]],
 nb:.05, front:[['o','black',.52,.6,.15],['o','head',.52,.6,.115,.06],['o','drl',.52,.6,.145,.125],['o','head',.52,.6,.04],['r','black',.035,[0,.47],[.3,.485],[.5,.53]],['c','mesh',.42,.36,.34,.25],['o','drl',.6,.33,.045]],
 rear:[['q','tail',[.58,.86],[.74,.86],[.74,.52],[.62,.52]],['q','amber',[.63,.6],[.73,.6],[.73,.55],[.64,.55]],['c','black',.46,.36,.42,.24]],plate:[.6,.36],ex:[[.42,.24,.03]]},

{id:'dart',lvl:1,snd:{lo:36,hi:122,g:6,rough:.4,bright:.5,turbo:.8},brand:'Fennic',name:'Dart R',kind:'Hot hatch',ev:0,price:3500,bonus:0.03,spec:'1.6 litre turbo, 228 hp',stats:{top:26,acc:34,han:48,brk:38,nos:28},
 paint:'#e8441f',cfg:{rimC:'#33363d'},bg:['#24506e','#1b3d55','#f0b48a'],rims:2,
 L:4.0,W:1.8,H:1.42,wb:2.55,fo:.78,R:.325,tw:.21,gc:.14,nf:.26,nr:.16,rkF:.2,rkR:.12,flF:.03,flR:.04,
 deck:[[0,.86],[.07,.97],[.2,1],[.72,.97],[.9,.86],[1,.66]],sh:[[0,.86],[.5,.92],[.8,.86],[1,.62]],
 gh:{z:[.02,.13,.58,.79],gb:.94,gt:.77,win:[[.17,.38],[.4,.74]],sl:.2,black:1},door:[[-.15,.95]],wing:'lip',
 nb:.05, front:[['q','black',[.36,.64],[.86,.68],[.86,.55],[.4,.55]],['r','drl',.022,[.38,.63],[.62,.645],[.86,.67]],['o','head',.56,.595,.035],['o','head',.7,.6,.035],['c','mesh',.6,.46,.5,.22],['q','black',[.66,.44],[.84,.48],[.84,.26],[.7,.24]],['b','red',.018,[-.6,.47],[0,.455],[.6,.47]]],
 rear:[['q','black',[.42,.86],[1.0,.88],[1.0,.72],[.46,.72]],['r','tail',.035,[.46,.835],[.98,.85]],['r','tail',.035,[.5,.755],[.98,.765]],['c','black',.66,.4,.56,.2],['b','red',.018,[-.62,.42],[.62,.42]]],plate:[.66,.5],ex:[[.5,.27,.05],[.38,.27,.05]]},

{id:'nami',lvl:2,snd:{lo:170,hi:760},brand:'Ohmara',name:'Nami',kind:'Electric compact',ev:1,price:8000,bonus:0.06,spec:'Single motor, 204 hp',stats:{top:24,acc:46,han:42,brk:44,nos:40},
 paint:'#74d3c4',bg:['#3b4a8c','#2e3a70','#ffd2b8'],rims:5,
 L:4.2,W:1.82,H:1.54,wb:2.75,fo:.72,R:.34,tw:.2,gc:.17,nf:.3,nr:.2,rkF:.22,rkR:.16,
 deck:[[0,.92],[.08,1.02],[.2,1.05],[.74,1.02],[.9,.9],[1,.72]],sh:[[0,.9],[.5,.95],[.82,.88],[1,.68]],
 gh:{z:[.02,.17,.6,.84],gb:.94,gt:.78,win:[[.15,.24],[.255,.5],[.515,.8]],sl:.22,roof:'glass'},door:[[-.95,.02],[.04,1.02]],wing:'lip',clad:1,
 nb:.05, front:[['b','black',.13,[-.78,.62],[-.4,.655],[.4,.655],[.78,.62]],['b','drl',.028,[-.92,.6],[-.62,.625],[-.3,.6],[0,.585],[.3,.6],[.62,.625],[.92,.6]],['o','head',.66,.655,.03],['o','head',.56,.66,.03],['c','dark',.55,.34,.48,.24]],
 rear:[['b','black',.12,[-.95,.88],[-.4,.9],[.4,.9],[.95,.88]],['b','tail',.03,[-1.02,.88],[-.62,.9],[-.3,.875],[0,.86],[.3,.875],[.62,.9],[1.02,.88]],['c','dark',.66,.42,.6,.24]],plate:[.64,.5]},

{id:'yoru',lvl:2,snd:{lo:38,hi:138,g:5,rough:.5,bright:.62,turbo:1},brand:'Kitsu',name:'Yoru S',kind:'Drift coupe',ev:0,price:14000,bonus:0.07,spec:'2.0 litre turbo, 280 hp',stats:{top:34,acc:40,han:62,brk:44,nos:38},
 paint:'#5b45c9',bg:['#d9536b','#b73f56','#ffe2a8'],rims:1,
 L:4.45,W:1.78,H:1.27,wb:2.56,fo:.88,R:.325,rf:.318,tw:.22,gc:.13,nf:.24,nr:.2,rkF:.24,rkR:.1,flF:.035,flR:.05,
 deck:[[0,.86],[.08,.93],[.2,.93],[.66,.9],[.88,.8],[1,.6]],sh:[[0,.84],[.3,.86],[.7,.84],[.88,.76],[1,.56]],
 gh:{z:[.11,.33,.5,.68],gb:.9,gt:.74,win:[[.24,.33],[.345,.64]],sl:.24},door:[[-.6,.7]],wing:'wing',
 nb:.045, front:[['q','black',[.36,.57],[.84,.62],[.86,.53],[.42,.5]],['q','head',[.42,.555],[.6,.57],[.6,.53],[.45,.518]],['q','head',[.64,.575],[.78,.59],[.79,.55],[.64,.535]],['q','amber',[.8,.595],[.92,.61],[.92,.565],[.81,.555]],['c','mesh',.62,.4,.52,.2],['q','black',[.68,.4],[.84,.42],[.82,.24],[.7,.22]]],
 rear:[['b','black',.17,[-.86,.76],[.86,.76]],['r','tail',.026,[.3,.81],[.9,.81]],['r','tail',.026,[.3,.762],[.92,.762]],['r','tail',.026,[.3,.714],[.9,.714]],['c','dark',.6,.38,.52,.2]],plate:[.56,.4],ex:[[.5,.24,.065]],
 top:[['q','black',[.18,1.25],[.42,1.2],[.4,1.02],[.2,1.02]]]},

{id:'meister',lvl:3,snd:{lo:42,hi:152,g:7,rough:.2,bright:.5,turbo:.4},brand:'Strandt',name:'Meister 30',kind:'Sport sedan',ev:0,price:24000,bonus:0.08,spec:'3.0 litre straight-six, 374 hp',stats:{top:42,acc:46,han:56,brk:52,nos:38},
 paint:'#1f5fb8',bg:['#c9813a','#a4672b','#ffe9c2'],rims:2,
 L:4.7,W:1.84,H:1.42,wb:2.85,fo:.8,R:.345,tw:.23,gc:.14,nf:.28,nr:.2,rkF:.14,rkR:.08,flF:.02,flR:.03,
 deck:[[0,.94],[.06,1.02],[.18,1.02],[.7,.98],[.9,.88],[1,.72]],sh:[[0,.9],[.3,.95],[.7,.92],[.9,.82],[1,.68]],
 gh:{z:[.13,.33,.58,.75],gb:.92,gt:.76,win:[[.235,.275],[.285,.455],[.47,.7]],sl:.2,chrome:1},door:[[-.95,-.05],[-.03,.95]],
 nb:.05, front:[['q','black',[.42,.66],[.88,.69],[.9,.585],[.46,.57]],['r','drl',.02,[.46,.655],[.88,.685]],['r','drl',.02,[.46,.655],[.49,.585],[.62,.59]],['o','head',.6,.625,.032],['o','head',.74,.635,.032],['c','slat',.36,.67,.3,.46],['b','chrome',.014,[-.36,.672],[.36,.672]],['c','mesh',.66,.36,.56,.2],['q','black',[.7,.42],[.86,.46],[.85,.28],[.72,.24]]],
 rear:[['q','black',[.46,.88],[1.12,.9],[1.12,.75],[.5,.74]],['r','tail',.036,[.5,.845],[1.1,.862]],['r','tail',.036,[.5,.845],[.52,.77],[.72,.772]],['c','black',.66,.38,.58,.22]],plate:[.66,.5],ex:[[.56,.27,.05],[.44,.27,.05]]},

{id:'bison',lvl:3,snd:{lo:25,hi:96,g:5,rough:1,bright:.55},brand:'Ironridge',name:'Bison V8',kind:'Muscle car',ev:0,price:36000,bonus:0.1,spec:'6.2 litre V8, 485 hp',stats:{top:50,acc:58,han:40,brk:44,nos:50},
 paint:'#14713f',bg:['#e0a030','#bb8222','#fff0c4'],rims:0,
 L:4.85,W:1.94,H:1.35,wb:2.8,fo:.92,R:.36,tw:.26,gc:.14,nf:.14,nr:.1,rkF:-.1,rkR:-.06,flF:.02,flR:.06,rr:.12,
 deck:[[0,.96],[.1,1.02],[.24,1.0],[.6,1.02],[.9,.96],[1,.84]],sh:[[0,.93],[.22,.99],[.45,.92],[.8,.93],[1,.8]],
 gh:{z:[.07,.31,.47,.6],gb:.87,gt:.74,win:[[.2,.27],[.29,.555]],sl:.28},door:[[-.75,.5]],wing:'duck',cfg:{rimC:'#33363d',stripe:'twin',stripeC:'#ffffff'},
 nb:.0, front:[['c','black',.84,.79,.8,.56],['c','mesh',.44,.76,.42,.59],['q','head',[.52,.75],[.63,.75],[.63,.62],[.52,.62]],['q','head',[.67,.75],[.78,.75],[.78,.62],[.67,.62]],['c','mesh',.6,.42,.54,.24],['q','drl',[.68,.44],[.86,.44],[.86,.4],[.7,.4]],['d','chrome',.675,.05]],
 rear:[['c','black',.9,.9,.88,.66],['q','tail',[.3,.875],[.86,.875],[.86,.8],[.3,.8]],['q','tail',[.3,.76],[.86,.76],[.86,.685],[.3,.685]],['c','dark',.68,.4,.6,.22],['d','chrome',.78,.055]],plate:[.52,.38],ex:[[.6,.28,.06],[.46,.28,.06]],
 top:[['q','black',[.1,1.35],[.3,1.3],[.3,.85],[.12,.85]]]},

{id:'mesa',lvl:4,snd:{lo:24,hi:82,g:6,rough:.85,bright:.32},brand:'Ironridge',name:'Mesa 4x4',kind:'Off-roader',ev:0,price:48000,bonus:0.11,spec:'5.0 litre V8, 420 hp',stats:{top:36,acc:42,han:44,brk:50,nos:54},
 paint:'#c9a468',cfg:{rimC:'#33363d'},bg:['#4f7a4a','#3d6039','#f3e3b0'],rims:6,
 L:4.6,W:1.94,H:1.88,wb:2.75,fo:.78,R:.43,tw:.28,gc:.34,nf:.05,nr:.04,rkF:.02,rkR:0,flF:.03,flR:.03,rr:.07,tuck:.02,tum:.02,
 deck:[[0,1.2],[.1,1.22],[.66,1.22],[.94,1.18],[1,1.12]],sh:[[0,1.16],[.5,1.18],[.94,1.13],[1,1.08]],
 gh:{z:[.01,.035,.6,.67],gb:.95,gt:.92,win:[[.07,.24],[.26,.43],[.445,.625]],sl:0,black:1,rd:.01},door:[[-.75,.02],[.04,.85]],clad:2,rack:1,spare:1,
 nb:.0, front:[['c','slot',.52,1.05,.52,.82],['b','body',.03,[-.52,1.0],[.52,1.0]],['b','body',.03,[-.52,.935],[.52,.935]],['b','body',.03,[-.52,.87],[.52,.87]],['q','black',[.56,1.06],[.84,1.06],[.84,.8],[.56,.8]],['q','head',[.59,1.03],[.69,1.03],[.69,.95],[.59,.95]],['q','head',[.71,1.03],[.81,1.03],[.81,.95],[.71,.95]],['q','drl',[.59,.93],[.81,.93],[.81,.91],[.59,.91]],['q','amber',[.59,.89],[.81,.89],[.81,.83],[.59,.83]],['c','dark',.8,.7,.74,.46],['q','chrome',[.3,.52],[.4,.52],[.4,.44],[.3,.44]]],
 rear:[['q','tail',[.72,1.08],[.88,1.08],[.88,.84],[.72,.84]],['q','amber',[.75,.94],[.85,.94],[.85,.88],[.75,.88]],['c','dark',.8,.68,.76,.48]],plate:[.76,.34,-.5]},

{id:'konsul',lvl:5,snd:{lo:27,hi:98,g:8,rough:.35,bright:.26},brand:'Kessren',name:'Konsul L',kind:'Luxury saloon',ev:0,price:65000,bonus:0.14,spec:'4.4 litre V8 hybrid, 560 hp',stats:{top:54,acc:52,han:46,brk:58,nos:50},
 paint:'#23262d',bg:['#8a6f9e','#6e5780','#f6dfd0'],rims:1,
 L:5.3,W:1.94,H:1.48,wb:3.2,fo:.88,R:.37,tw:.24,gc:.14,nf:.24,nr:.2,rkF:.06,rkR:.1,
 deck:[[0,.96],[.06,1.05],[.18,1.08],[.7,1.04],[.92,.95],[1,.8]],sh:[[0,.94],[.3,1.0],[.7,.97],[.92,.89],[1,.76]],
 gh:{z:[.1,.3,.58,.73],gb:.92,gt:.77,win:[[.205,.25],[.26,.45],[.465,.685]],sl:.2,chrome:1},door:[[-1.25,-.12],[-.1,.98]],
 nb:.04, front:[['c','black',.44,.77,.38,.42],['b','chrome',.022,[-.44,.77],[.44,.77]],['b','chrome',.02,[-.43,.7],[.43,.7]],['b','chrome',.02,[-.42,.63],[.42,.63]],['b','chrome',.02,[-.405,.56],[.405,.56]],['b','chrome',.02,[-.39,.49],[.39,.49]],['q','black',[.56,.75],[.9,.76],[.9,.62],[.58,.6]],['q','head',[.6,.735],[.635,.735],[.65,.63],[.615,.63]],['q','head',[.7,.74],[.735,.74],[.75,.635],[.715,.635]],['q','head',[.8,.745],[.835,.745],[.85,.64],[.815,.64]],['c','mesh',.7,.33,.64,.22]],
 rear:[['q','black',[.6,.93],[.98,.92],[.98,.68],[.64,.7]],['q','tail',[.64,.905],[.68,.905],[.7,.72],[.66,.72]],['q','tail',[.74,.905],[.78,.905],[.8,.715],[.76,.715]],['q','tail',[.84,.9],[.88,.9],[.9,.71],[.86,.71]],['b','chrome',.02,[-.6,.83],[.6,.83]],['c','black',.7,.38,.62,.22],['b','chrome',.014,[-.72,.39],[.72,.39]]],plate:[.7,.55],ex:[[.56,.28,.055,1]]},

{id:'arc',lvl:6,snd:{lo:200,hi:980},brand:'Lumen',name:'Arc',kind:'Electric fastback',ev:1,price:90000,bonus:0.15,spec:'Dual motor, 610 hp',stats:{top:52,acc:78,han:54,brk:62,nos:62},
 paint:'#eef1f3',cfg:{rimC:'#33363d'},bg:['#1f6f94','#175672','#ffcf9e'],rims:5,
 L:4.95,W:1.95,H:1.41,wb:2.95,fo:.84,R:.37,tw:.25,gc:.13,nf:.3,nr:.28,rkF:.16,rkR:.16,flR:.03,
 deck:[[0,.92],[.05,.99],[.2,1.02],[.76,.94],[.9,.8],[1,.6]],sh:[[0,.9],[.3,.95],[.7,.9],[.9,.75],[1,.56]],
 gh:{z:[.035,.38,.58,.83],gb:.91,gt:.74,win:[[.24,.46],[.475,.77]],sl:.34,roof:'glass'},door:[[-.95,.0],[.02,1.05]],wing:'lip',flush:1,
 nb:.055, lamps:[{deep:.048,out:[[.06,-.09],[.07,.02],[.3,.08],[.6,.07],[.5,-.02],[.3,-.09],[.16,-.12]],p:[[.2,-.03,.042],[.34,.005,.036]],d:[[[.08,.005],[.3,.06],[.57,.058]]]}], front:[['b','drl',.02,[-.6,.585],[-.3,.6],[0,.605],[.3,.6],[.6,.585]],['c','dark',.6,.33,.5,.2],['q','black',[.7,.36],[.9,.38],[.87,.22],[.7,.21]]],
 rear:[['b','black',.09,[-.98,.84],[-.6,.87],[0,.89],[.6,.87],[.98,.84]],['b','tail',.03,[-1.12,.82],[-.7,.86],[-.35,.885],[0,.895],[.35,.885],[.7,.86],[1.12,.82]],['c','black',.72,.42,.6,.2],['q','black',[.2,.3],[.24,.3],[.24,.18],[.2,.18]]],plate:[.62,.48]},

{id:'regent',lvl:7,snd:{lo:48,hi:192,g:7,rough:.12,bright:.6},brand:'Hale & Thorne',name:'Regent',kind:'Grand tourer',ev:0,price:120000,bonus:0.18,spec:'5.2 litre V12, 640 hp',stats:{top:66,acc:62,han:58,brk:62,nos:54},
 paint:'#0c5240',bg:['#b5503c','#933d2c','#f8dcb0'],rims:3,
 L:4.78,W:1.98,H:1.27,wb:2.8,fo:.82,R:.37,rf:.358,tw:.27,gc:.12,nf:.28,nr:.3,rkF:.12,rkR:.18,flF:.04,flR:.07,fbF:.03,fbR:.04,
 deck:[[0,.86],[.06,.95],[.2,.96],[.56,.94],[.82,.88],[1,.64]],sh:[[0,.82],[.25,.9],[.5,.84],[.82,.84],[1,.6]],
 gh:{z:[.045,.3,.42,.575],gb:.84,gt:.72,win:[[.17,.24],[.255,.53]],sl:.3,chrome:1},door:[[-.78,.5]],
 nb:.05, lamps:[{deep:.048,out:[[.08,-.06],[.09,.05],[.24,.12],[.46,.11],[.56,.05],[.42,-.03],[.24,-.09]],p:[[.23,.012,.052],[.38,.045,.042]],d:[[[.11,-.045],[.23,-.07],[.4,-.012],[.52,.045]]]}], front:[['c','cross',.5,.58,.36,.24],['b','chrome',.02,[-.37,.24],[-.51,.58],[.51,.58],[.37,.24],[-.37,.24]],['q','black',[.62,.4],[.86,.42],[.82,.24],[.6,.22]]],
 rear:[['b','black',.075,[-.92,.76],[-.5,.8],[.5,.8],[.92,.76]],['r','tail',.04,[.42,.8],[.7,.79],[1.05,.75]],['b','chrome',.012,[-.92,.72],[-.5,.76],[.5,.76],[.92,.72]],['c','dark',.66,.38,.54,.18]],plate:[.56,.43],ex:[[.56,.3,.055],[.42,.3,.055]],
 side:[['q','black',[.8,.72],[1.05,.7],[1.03,.6],[.83,.6]],['r','chrome',.016,[.79,.66],[1.07,.65]]],top:[['q','black',[.22,1.35],[.36,1.3],[.34,.95],[.24,.95]]]},

{id:'fjell',lvl:8,snd:{lo:140,hi:700},brand:'Norrvik',name:'Fjell E',kind:'Electric SUV',ev:1,price:155000,bonus:0.21,spec:'Tri motor, 820 hp',stats:{top:58,acc:84,han:52,brk:66,nos:70},
 paint:'#58808f',bg:['#d8dfe4','#b9c4cb','#ff9d6b'],ink:1,rims:4,
 L:4.9,W:2.0,H:1.62,wb:3.0,fo:.82,R:.41,tw:.28,gc:.19,nf:.24,nr:.2,rkF:.08,rkR:.14,flF:.03,flR:.05,
 deck:[[0,1.0],[.06,1.1],[.2,1.12],[.76,1.08],[.92,.98],[1,.82]],sh:[[0,.98],[.3,1.05],[.7,1.02],[.92,.92],[1,.78]],
 gh:{z:[.03,.22,.6,.79],gb:.92,gt:.76,win:[[.15,.24],[.255,.47],[.485,.74]],sl:.3,black:1},door:[[-1.0,.0],[.02,1.05]],wing:'lip',clad:1,flush:1,
 nb:.045, front:[['q','black',[.5,.79],[.99,.77],[.96,.62],[.55,.62]],['r','drl',.024,[.54,.765],[.95,.745]],['o','head',.67,.685,.043],['o','head',.82,.685,.043],['b','black',.03,[-.48,.76],[.48,.76]],['c','dark',.62,.36,.52,.24],['q','black',[.7,.42],[.9,.44],[.88,.28],[.72,.26]]],
 rear:[['c','black',.86,.97,.84,.83],['b','tail',.032,[-.8,.915],[.8,.915]],['r','tail',.022,[.66,.875],[.8,.875]],['c','dark',.76,.46,.66,.26]],plate:[.7,.55]},

{id:'brezza',lvl:9,snd:{lo:44,hi:190,g:7,rough:.35,bright:.75,turbo:.5},brand:'Aurelio',name:'Brezza',kind:'Open roadster',ev:0,price:200000,bonus:0.24,spec:'3.9 litre V8 turbo, 610 hp',stats:{top:68,acc:72,han:78,brk:68,nos:58},
 paint:'#d81f36',bg:['#4aa3c7','#3787a8','#fff1cf'],rims:0,
 L:4.35,W:1.92,H:1.17,wb:2.6,fo:.84,R:.355,rf:.335,tw:.27,gc:.11,nf:.32,nr:.28,rkF:.14,rkR:.2,flF:.05,flR:.08,fbF:.03,fbR:.06,
 deck:[[0,.84],[.06,.91],[.2,.92],[.55,.88],[.8,.78],[1,.55]],sh:[[0,.8],[.22,.87],[.5,.81],[.8,.77],[1,.5]],
 gh:{z:[.2,.42,.5,.66],gb:.84,gt:.74,win:[],open:1},door:[[-.55,.55]],
 nb:.07, lamps:[{deep:0.055,out:[[.08,-.07],[.1,.07],[.26,.16],[.5,.17],[.44,.06],[.28,-.07]],p:[[.22,.0,.046],[.35,.08,.036]],d:[[[.11,-.05],[.26,-.045],[.41,.06],[.47,.155]]]}], front:[['c','mesh',.52,.42,.42,.18],['b','chrome',.014,[-.5,.3],[.0,.3],[.5,.3]],['q','black',[.62,.42],[.86,.44],[.82,.22],[.6,.2]]],
 rear:[['r','black',.1,[.46,.58],[.56,.7],[.72,.755],[.98,.74]],['r','tail',.045,[.47,.59],[.565,.7],[.72,.755],[.98,.742]],['r','tail',.018,[.58,.6],[.66,.665],[.8,.68],[.95,.665]],['c','dark',.62,.42,.5,.16]],plate:[.5,.34],ex:[[.12,.3,.06],[.3,.28,.05]],
 top:[],side:[['q','black',[-.62,.66],[-.38,.7],[-.42,.42],[-.6,.45]]]},

{id:'blitz',lvl:10,snd:{lo:32,hi:134,g:7,rough:.75,bright:.65,turbo:.6},brand:'Kessren',name:'Blitz GT',kind:'Track coupe',ev:0,price:270000,bonus:0.28,spec:'4.0 litre twin-turbo V8, 730 hp',stats:{top:74,acc:76,han:84,brk:82,nos:62},
 paint:'#c3ccd2',cfg:{rimC:'#33363d'},bg:['#333d47','#262e36','#f2c94c'],rims:1,
 L:4.65,W:2.0,H:1.26,wb:2.68,fo:.86,R:.37,rf:.352,tw:.3,gc:.1,nf:.26,nr:.24,rkF:.1,rkR:.14,flF:.06,flR:.08,fbF:.04,fbR:.05,
 deck:[[0,.88],[.07,.97],[.2,.97],[.6,.92],[.86,.84],[1,.62]],sh:[[0,.86],[.22,.92],[.5,.86],[.82,.8],[1,.57]],
 gh:{z:[.06,.3,.45,.61],gb:.84,gt:.71,win:[[.18,.25],[.265,.565]],sl:.26},door:[[-.72,.58]],wing:'swan',aero:2,
 nb:.045, front:[['c','black',.46,.58,.4,.24],['b','chrome',.018,[-.45,.55],[.45,.55]],['b','chrome',.018,[-.44,.48],[.44,.48]],['b','chrome',.018,[-.43,.41],[.43,.41]],['b','chrome',.018,[-.42,.34],[.42,.34]],['q','black',[.56,.62],[.9,.65],[.9,.52],[.58,.5]],['q','drl',[.6,.61],[.63,.61],[.645,.52],[.615,.52]],['q','drl',[.7,.62],[.73,.62],[.745,.525],[.715,.525]],['q','drl',[.8,.63],[.83,.63],[.845,.535],[.815,.535]],['q','mesh',[.56,.42],[.88,.44],[.84,.22],[.56,.2]]],
 rear:[['q','black',[.52,.84],[.96,.84],[.96,.64],[.56,.66]],['q','tail',[.58,.82],[.62,.82],[.64,.68],[.6,.68]],['q','tail',[.7,.82],[.74,.82],[.76,.68],[.72,.68]],['q','tail',[.82,.82],[.86,.82],[.88,.68],[.84,.68]],['c','dark',.78,.44,.62,.14]],plate:[.6,.48],ex:[[.12,.3,.055]],
 top:[['q','black',[.12,1.35],[.42,1.25],[.4,.95],[.14,.95]]],side:[['q','black',[.68,.72],[.96,.7],[.92,.55],[.7,.5]]]},

{id:'tempesta',lvl:12,snd:{lo:46,hi:206,g:8,rough:.3,bright:.8,turbo:.6},brand:'Aurelio',name:'Tempesta',kind:'Mid-engine supercar',ev:0,price:380000,bonus:0.35,spec:'3.9 litre V8 hybrid, 860 hp',stats:{top:82,acc:86,han:88,brk:84,nos:70},
 paint:'#ff9100',cfg:{rimC:'#33363d'},bg:['#7a2f5d','#5f2347','#ffc58a'],rims:2,
 L:4.6,W:2.02,H:1.17,wb:2.65,fo:.98,R:.37,rf:.338,tw:.3,gc:.1,nf:.32,nr:.3,rkF:.14,rkR:.1,flF:.05,flR:.09,fbF:.05,fbR:.09,scoop:.05,
 deck:[[0,.9],[.05,.97],[.2,.97],[.58,.87],[.8,.72],[1,.52]],sh:[[0,.84],[.22,.9],[.5,.79],[.78,.7],[1,.47]],
 gh:{z:[.12,.4,.54,.79],gb:.8,gt:.7,win:[[.32,.7]],sl:.34,louver:1,taper:.72},door:[[-.42,.72]],
 nb:.07, lamps:[{deep:0.055,out:[[0.083,-0.069],[0.106,0.083],[0.317,0.212],[0.621,0.271],[0.551,0.130],[0.317,-0.057]],p:[[0.259,0.025,0.049],[0.411,0.118,0.040]],d:[[[0.118,-0.045],[0.294,-0.034],[0.504,0.118],[0.586,0.235]]]}], front:[['q','black',[.44,.37],[.9,.4],[.86,.17],[.5,.16]],['r','body',.03,[.62,.4],[.58,.15]],['c','mesh',.33,.27,.3,.155]],
 rear:[['c','mesh',.84,.8,.76,.52],['r','tail',.05,[.53,.6],[.62,.72],[.76,.76]],['r','tail',.022,[.62,.6],[.68,.68],[.77,.705]],['r','tail',.026,[.88,.8],[1.06,.785]],['c','dark',.72,.42,.6,.12]],plate:[.4,.3],ex:[[.14,.62,.07],[.32,.6,.055]],
 top:[['q','black',[.12,1.72],[.4,1.62],[.36,1.36],[.14,1.4]]],side:[['q','black',[-.72,.74],[-.36,.66],[-.5,.34],[-.74,.36]]]},

{id:'stiletto',lvl:14,snd:{lo:56,hi:248,g:7,rough:.14,bright:1},brand:'Falcata',name:'Stiletto',kind:'V12 supercar',ev:0,price:520000,bonus:0.42,spec:'6.5 litre V12, 890 hp',stats:{top:90,acc:88,han:82,brk:86,nos:78},
 paint:'#6a35e0',cfg:{rimC:'#33363d'},bg:['#8fc2b0','#6fa592','#fff3cf'],rims:4,
 L:4.75,W:2.06,H:1.13,wb:2.7,fo:1.0,R:.375,rf:.342,tw:.32,gc:.1,nf:.3,nr:.16,rkF:.2,rkR:-.08,flF:.03,flR:.06,rr:.08,crease:1,scoop:.07,tuck:.12,
 deck:[[0,.9],[.12,.96],[.3,.97],[.6,.86],[.8,.68],[1,.46]],sh:[[0,.84],[.24,.88],[.5,.76],[.78,.66],[1,.42]],
 gh:{z:[.14,.42,.52,.8],gb:.8,gt:.62,win:[[.34,.7]],sl:.42,louver:1,taper:.7},door:[[-.4,.75]],wing:'lip',aero:1,
 nb:.02, lamps:[{deep:0.048,out:[[0.083,-0.045],[0.118,0.154],[0.411,0.282],[0.668,0.306],[0.504,0.107],[0.294,-0.057]],p:[[0.247,0.048,0.033],[0.352,0.118,0.033],[0.457,0.195,0.030]],d:[[[0.118,-0.022],[0.270,-0.028],[0.481,0.113],[0.610,0.259]],[[0.270,-0.028],[0.188,0.118]]]}], front:[['q','black',[.4,.33],[.92,.38],[.88,.15],[.52,.14]],['r','drl',.018,[.56,.33],[.63,.24],[.6,.17]],['r','drl',.018,[.66,.34],[.73,.25],[.7,.17]],['q','black',[.06,.27],[.32,.3],[.42,.15],[.1,.14]]],
 rear:[['c','mesh',.86,.82,.76,.5],['r','tail',.034,[.4,.78],[.5,.62]],['r','tail',.034,[.54,.78],[.64,.62]],['r','tail',.034,[.68,.78],[.76,.62]],['c','dark',.8,.4,.68,.1]],plate:[.36,.26],ex:[[.12,.5,.07,1]],
 top:[['q','black',[.1,1.66],[.34,1.56],[.28,1.24],[.12,1.28]]],side:[['q','black',[-.8,.74],[-.3,.6],[-.62,.3],[-.82,.34]],['q','black',[.68,.44],[.88,.38],[.74,.24],[.6,.26]]]},

{id:'halo',lvl:16,snd:{lo:240,hi:1240},brand:'Zephyrine',name:'Halo',kind:'Electric hypercar',ev:1,price:740000,bonus:0.52,spec:'Quad motor, 1,900 hp',stats:{top:94,acc:100,han:90,brk:94,nos:96},
 paint:'#19c3d6',bg:['#f28c5a','#d06f3f','#fff3d8'],rims:5,
 L:4.6,W:2.04,H:1.16,wb:2.72,fo:.94,R:.38,rf:.35,tw:.31,gc:.1,nf:.34,nr:.36,rkF:.16,rkR:.26,flF:.06,flR:.09,fbF:.06,fbR:.09,scoop:.06,
 deck:[[0,.82],[.05,.89],[.2,.92],[.58,.86],[.8,.71],[1,.5]],sh:[[0,.78],[.22,.86],[.5,.74],[.78,.69],[1,.46]],
 gh:{z:[.06,.42,.54,.82],gb:.76,gt:.68,win:[[.3,.72]],sl:.4,taper:.55,roof:'glass'},door:[[-.42,.8]],flush:1,
 nb:.07, lamps:[{deep:0.045,out:[[0.083,-0.034],[0.095,0.072],[0.317,0.177],[0.610,0.224],[0.551,0.142],[0.317,-0.010]],p:[[0.200,0.025,0.030],[0.317,0.083,0.030],[0.434,0.142,0.028]],d:[[[0.106,0.060],[0.317,0.159],[0.586,0.212]]]}], front:[['b','drl',.02,[-.62,.38],[-.3,.36],[0,.325],[.3,.36],[.62,.38]],['c','dark',.5,.25,.42,.14],['q','black',[.64,.33],[.92,.36],[.88,.17],[.62,.16]]],
 rear:[['d','black',.6,.21],['d','tail',.6,.2,.165],['d','tail',.6,.035],['b','tail',.02,[-.92,.72],[-.6,.66],[-.21,.61]],['b','tail',.02,[.21,.61],[.6,.66],[.92,.72]],['c','dark',.8,.34,.64,.1]],plate:[.27,.2],
 top:[['q','black',[.14,1.56],[.46,1.48],[.42,1.2],[.16,1.2]]],side:[['q','black',[-.86,.66],[-.4,.52],[-.5,.32],[-.84,.36]]]},

{id:'jotunn',lvl:18,snd:{lo:36,hi:172,g:7,rough:.6,bright:.85,turbo:1},brand:'Norrvik',name:'Jotunn',kind:'Hypercar',ev:0,price:1050000,bonus:0.63,spec:'5.1 litre twin-turbo V8, 1,680 hp',stats:{top:106,acc:98,han:94,brk:96,nos:92},
 paint:'#dfe3e4',bg:['#2d5f6e','#214853','#ffb38a'],rims:3,
 L:4.65,W:2.08,H:1.12,wb:2.7,fo:.98,R:.38,rf:.345,tw:.33,gc:.09,nf:.32,nr:.22,rkF:.16,rkR:.06,flF:.05,flR:.1,fbF:.06,fbR:.08,scoop:.08,
 deck:[[0,.88],[.05,.94],[.2,.95],[.58,.86],[.8,.7],[1,.48]],sh:[[0,.82],[.22,.88],[.5,.76],[.78,.68],[1,.43]],
 gh:{z:[.08,.4,.54,.8],gb:.82,gt:.72,win:[[.28,.77]],sl:.46,taper:.6},door:[[-.42,.7]],wing:'swan',aero:2,cfg:{rimC:'#33363d',stripe:'center',stripeC:'#e2362b'},
 nb:.05, lamps:[{deep:0.048,out:[[0.071,-0.127],[0.083,0.060],[0.270,0.189],[0.551,0.224],[0.457,0.060],[0.270,-0.115]],p:[[0.223,-0.010,0.051],[0.364,0.095,0.040]],d:[[[0.106,-0.092],[0.247,-0.080],[0.422,0.072],[0.516,0.200]]]}], front:[['c','dark',.36,.27,.3,.13],['q','black',[.44,.36],[.94,.4],[.9,.16],[.4,.14]],['r','drl',.02,[.54,.34],[.7,.25],[.56,.17]]],
 rear:[['c','mesh',.86,.78,.76,.46],['r','tail',.042,[.52,.74],[.74,.62],[.52,.5]],['r','tail',.02,[.42,.7],[.57,.62],[.42,.54]],['c','dark',.82,.38,.7,.09]],plate:[.34,.24],ex:[[0,.58,.1,1]],
 top:[['q','black',[.12,1.72],[.46,1.62],[.42,1.26],[.14,1.3]]],side:[['q','black',[-.84,.72],[-.3,.56],[-.46,.24],[-.82,.28]],['q','black',[.64,.56],[.84,.5],[.7,.24],[.58,.26]]]},

{id:'lm1',lvl:20,snd:{lo:48,hi:214,g:6,rough:.5,bright:.95,turbo:.9},brand:'Falcata',name:'LM-1',kind:'Endurance racer',ev:0,price:1500000,bonus:0.77,spec:'3.5 litre V6 hybrid, 1,000 hp',stats:{top:102,acc:102,han:108,brk:108,nos:98},
 paint:'#d5142a',bg:['#f4f1ea','#d8d3c6','#0b56a6'],ink:1,rims:5,
 L:4.7,W:2.06,H:1.06,wb:2.9,fo:.96,R:.37,rf:.335,tw:.34,gc:.08,nf:.3,nr:.1,rkF:.1,rkR:-.05,flF:.02,flR:.02,fbF:.17,fbR:.16,rr:.1,pw:[[0,.98],[.2,1],[.5,.96],[.8,1],[1,.97]],scoop:.07,
 deck:[[0,.64],[.1,.72],[.3,.74],[.6,.62],[.8,.5],[1,.32]],sh:[[0,.68],[.2,.72],[.5,.56],[.8,.56],[1,.3]],
 gh:{z:[.14,.44,.56,.76],gb:.52,gt:.7,win:[[.4,.7]],sl:.3,taper:.35,visor:1},door:[[-.1,.7]],wing:'race',fin:1,aero:3,cfg:{stripe:'number',stripeC:'#ffffff'},
 nb:.05, lamps:[{deep:0.036,out:[[.22,0],[.26,.2],[.46,.28],[.58,.24],[.54,.08],[.4,0]],p:[[.34,.08,.045],[.44,.15,.045]],d:[[[.25,.02],[.28,.19],[.46,.26]]]}], front:[['c','dark',.84,.24,.78,.12]],
 rear:[['c','dark',.88,.6,.82,.12],['r','tail',.036,[.62,.56],[.66,.4]],['r','tail',.036,[.7,.56],[.74,.4]],['r','tail',.036,[.78,.56],[.81,.4]],['d','tail',.5,.04]],plate:[.3,.22],ex:[[.3,.42,.06]],
 top:[['q','black',[.62,-1.0],[.9,-1.0],[.88,-1.2],[.64,-1.2]]]},

{id:'aphelion',lvl:1,prize:1,snd:{lo:58,hi:256,g:7,rough:.3,bright:1,turbo:.8},brand:'Rival Works',name:'Aphelion',kind:'One-off prize car',ev:0,price:0,bonus:0.98,spec:'7.0 litre V10 hybrid, 2,020 hp',stats:{top:112,acc:108,han:106,brk:106,nos:108},
 paint:'#17181c',bg:['#d08a4e','#b06f37','#ffe9c4'],rims:4,
 L:4.85,W:2.08,H:1.08,wb:2.8,fo:.96,R:.385,rf:.35,tw:.34,gc:.085,nf:.36,nr:.4,rkF:.18,rkR:.3,flF:.05,flR:.12,fbF:.09,fbR:.13,scoop:.1,
 deck:[[0,.76],[.06,.85],[.24,.91],[.58,.82],[.8,.65],[1,.44]],sh:[[0,.74],[.2,.84],[.5,.71],[.78,.63],[1,.39]],
 gh:{z:[.05,.46,.57,.83],gb:.7,gt:.66,win:[[.34,.74]],sl:.46,taper:.42,visor:1},door:[[-.36,.82]],wing:'swan',fin:1,aero:3,cfg:{stripe:'center',stripeC:'#d98a4a',rimC:'#c98046',cal:'#f2c230'},
 nb:.06, lamps:[{deep:0.045,out:[[0.083,-0.034],[0.083,0.048],[0.317,0.200],[0.691,0.282],[0.621,0.177],[0.340,-0.010]],p:[[0.212,0.025,0.032],[0.329,0.089,0.032],[0.446,0.154,0.029]],d:[[[0.118,-0.010],[0.317,0.007],[0.610,0.183],[0.668,0.271]]]}], front:[['q','black',[.36,.35],[.94,.39],[.88,.15],[.5,.13]],['r','drl',.018,[.6,.36],[.56,.16]],['r','drl',.018,[.74,.37],[.7,.17]],['c','dark',.3,.24,.36,.13]],
 rear:[['c','black',.88,.72,.8,.42],['b','tail',.03,[-.8,.68],[-.4,.695],[0,.7],[.4,.695],[.8,.68]],['r','tail',.026,[.48,.65],[.54,.46]],['r','tail',.026,[.6,.65],[.66,.46]],['r','tail',.026,[.72,.645],[.77,.46]],['c','dark',.84,.36,.72,.08]],plate:[.3,.24],ex:[[.16,.5,.075]],
 top:[['q','black',[.12,1.74],[.44,1.62],[.4,1.26],[.14,1.3]]],side:[['q','black',[-.84,.66],[-.3,.5],[-.46,.22],[-.8,.26]],['q','black',[.72,.5],[.94,.44],[.78,.2],[.64,.22]]]}
];
/* cars that share the body of another one: the patrol cars of the police chiefs, and the limited editions of the weekly event */
{const twin=(body,o)=>{const b=CARS.find(c=>c.id==body);CARS.push({...b,body,price:0,lvl:1,...o,cfg:{...b.cfg,...o.cfg}})};
 twin('mesa',{id:'monster',body:'',prize:'chest',brand:'Ironridge',name:'Mega Monster',kind:'Monster truck',spec:'9.0 litre supercharged V8, 1,500 hp',bonus:.6,paint:'#7a2bd6',cfg:{rimC:'#f2c230'},bg:['#3b1a6b','#2b1250','#ffd35c'],snd:{lo:20,hi:74,g:5,rough:1,bright:.4},L:4.9,W:2.6,H:2.55,wb:2.95,fo:.98,R:.78,tw:.62,stats:{top:78,acc:92,han:62,brk:76,nos:96}});
 twin('mesa',{id:'van',body:'',prize:'vinnie',brand:'Gelato',name:'Scoop Van',kind:'Ice cream van',spec:'Someone put a race engine under the freezer, 640 hp',bonus:.3,paint:'#7fd6cf',cfg:{rimC:'#fff1dc'},rims:5,bg:['#ff9ec4','#e87aa8','#fff1dc'],snd:{lo:34,hi:96,g:5,rough:.5,bright:.35},L:4.5,W:1.9,H:2.32,wb:2.65,fo:.88,R:.35,tw:.23,stats:{top:64,acc:66,han:50,brk:60,nos:70}});
 twin('mesa',{id:'titan',body:'',prize:'diesel',brand:'Ironridge',name:'Titan Hauler',kind:'Racing truck',spec:'16 litre turbo diesel, 2,200 hp',bonus:.6,paint:'#23262d',cfg:{rimC:'#ff6a1f'},rims:5,bg:['#3a3f49','#262a32','#ffb27a'],snd:{lo:18,hi:62,g:7,rough:1,bright:.3,turbo:1},L:5.6,W:2.3,H:2.66,wb:3.55,fo:.92,R:.5,tw:.36,stats:{top:90,acc:94,han:60,brk:80,nos:102}});
 twin('dart',{id:'moto',body:'',bike:1,prize:'story',brand:'Volanti',name:'Viper RR',kind:'Racing motorbike',spec:'1.0 litre four, 230 hp, 180 kg',bonus:.7,paint:'#e2231a',cfg:{stripe:'none',rimC:'#e2231a'},rims:5,bg:['#8f1d1d','#5e1016','#ffd3b0'],snd:{lo:62,hi:300,g:6,rough:.35,bright:1.1},L:2.16,W:.8,H:1.5,wb:1.44,fo:.36,R:.325,rf:.325,tw:.19,stats:{top:102,acc:112,han:108,brk:100,nos:88}});
 twin('meister',{id:'patrol',cop:1,prize:'spike',name:'Patrol 30',kind:'Police car',spec:'3.2 litre straight six, 380 hp',bonus:.12,paint:'#20252e',cfg:{stripe:'none',rimC:'#c9ced5'},stats:{top:50,acc:54,han:58,brk:58,nos:48}});
 twin('halo',{id:'volt',cop:1,prize:'volt',name:'Volt Patrol',kind:'Electric police car',spec:'Three motors, 1,450 hp',bonus:.42,paint:'#20252e',cfg:{stripe:'none'},stats:{top:88,acc:98,han:82,brk:88,nos:92}});
 twin('fjell',{id:'swat',cop:1,prize:'iron',name:'Iron Patrol',kind:'Armoured police car',spec:'Two motors, 1,100 hp',bonus:.55,paint:'#20252e',cfg:{stripe:'none'},stats:{top:90,acc:100,han:80,brk:96,nos:98}});
 twin('tempesta',{id:'sole',prize:'stars',name:'Tempesta Sole',kind:'Golden island car',spec:'6.5 litre V12, 1,020 hp, painted in real gold',bonus:.6,paint:'#ffb524',cfg:{fin:'chrome',stripe:'none',rimC:'#fff1b8',cal:'#14171c'},stats:{top:92,acc:90,han:88,brk:88,nos:86}});
 twin('nami',{id:'sakura',prize:'week',name:'Nami Sakura',kind:'Limited edition',spec:'1.6 litre turbo, 340 hp',bonus:.2,paint:'#ffb7cf',cfg:{stripe:'twin',stripeC:'#ffffff',rimC:'#fff4f8'},stats:{top:60,acc:72,han:70,brk:66,nos:62}});
 twin('bison',{id:'inferno',prize:'week',name:'Bison Inferno',kind:'Limited edition',spec:'6.8 litre V8, 760 hp',bonus:.22,paint:'#15171c',cfg:{stripe:'twin',stripeC:'#ff5a1f',rimC:'#ff5a1f'},stats:{top:70,acc:78,han:56,brk:62,nos:72}});
 twin('yoru',{id:'midnight',prize:'week',name:'Yoru Midnight',kind:'Limited edition',spec:'2.6 litre straight six, 620 hp',bonus:.22,paint:'#1b1440',cfg:{stripe:'side',stripeC:'#ff5fd2',rimC:'#c9a9ff'},stats:{top:66,acc:70,han:80,brk:68,nos:64}});
 twin('blitz',{id:'heritage',prize:'week',name:'Blitz Heritage',kind:'Limited edition',spec:'4.0 litre flat six, 600 hp',bonus:.25,paint:'#8fd0f0',cfg:{stripe:'number',stripeC:'#f2643d',rimC:'#f2643d'},stats:{top:72,acc:72,han:80,brk:78,nos:58}})}
const CAR=Object.fromEntries(CARS.map(c=>[c.id,c]));
/* what only drives in traffic. Their models are in cars.bin too. tail: where the lamps at the back are */
const LORRY={bus:{id:'bus',W:2.5,L:11.2,H:3.25,tail:[1.02,1.45]},truck:{id:'truck',W:2.45,L:9.4,H:3.45,tail:[.95,.82]},van:{id:'boxvan',W:2.04,L:5.5,H:2.42,tail:[.885,1.5]}};

/* ---------- Small maths helpers ---------- */
const lim=(v,a,b)=>v<a?a:v>b?b:v;
/* a smooth line through a few points that never overshoots them */
function curveOf(pts){
  const n=pts.length,d=[],m=[];
  for(let i=0;i<n-1;i++)d[i]=(pts[i+1][1]-pts[i][1])/(pts[i+1][0]-pts[i][0]);
  m[0]=d[0];m[n-1]=d[n-2];
  for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2/(1/d[i-1]+1/d[i]);
  return t=>{
    if(t<=pts[0][0])return pts[0][1];if(t>=pts[n-1][0])return pts[n-1][1];
    let i=0;while(t>pts[i+1][0])i++;
    const h=pts[i+1][0]-pts[i][0],u=(t-pts[i][0])/h,a=u*u,b=a*u;
    return pts[i][1]*(2*b-3*a+1)+m[i]*h*(b-2*a+u)+pts[i+1][1]*(3*a-2*b)+m[i+1]*h*(b-a);
  };
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]};

const WINGS=[['stock','Factory',0],['none','Removed',0],['lip','Lip',1000],['duck','Ducktail',2000],['wing','GT wing',4500],['swan','Swan-neck wing',9000],['race','Race wing',15000]];

/* ---------- Turns a car description into surfaces ----------
   Every surface is a grid of points handed to add(material, grid). lod 1 is the showroom model, lod 0 the light one for traffic. */
function buildCar(c,cfg,add,lod=1){
  const {L,W,H,R}=c,RF=c.rf||R,hL=L/2,zF=hL-c.fo,zR=zF-c.wb,gapOf=r=>r*1.055+.021,AF=gapOf(RF),AR=gapOf(R),rr=c.rr||.2,fine=lod>0;
  const AXLES=[[zF,RF,AF],[zR,R,AR]];                          /* for each axle: where it is, wheel radius, arch radius */
  /* the nose and tail may only sweep back so far, or their corners would end up behind the front of the wheel */
  const nf=Math.min(c.nf,Math.max(.03,(c.fo-AF-.1-c.rkF*.25)/1.05)),nr=Math.min(c.nr,Math.max(.03,(L-c.fo-c.wb-AR-.08-Math.abs(c.rkR)*.25)/1.05));
  const nb=c.nb??.035,ymF=(c.gc+c.sh.at(-1)[1])/2,ymR=(c.gc+c.sh[0][1])/2+.05;        /* bumpers are rounded in profile too */
  const deck0=curveOf(c.deck),sh0=curveOf(c.sh),pw=curveOf(c.pw||[[0,.97],[.2,1],[.8,1],[1,.95]]),T=z=>lim((z+hL)/L,0,1);
  const bump=(z,a,w)=>Math.exp(-(((z-a)/w)**2)),aero=Math.max(c.aero||0,cfg.up?.aer||0);
  const end=z=>{const e=Math.min(hL-z,z+hL);return e>=rr?1:Math.sqrt(Math.max(0,1-(1-e/rr)**2))};
  const hw=z=>(W/2*pw(T(z))+((c.flF||0)*bump(z,zF,.55)+(c.flR||0)*bump(z,zR,.62)))*(.9+.1*end(z));
  const yb=z=>c.gc+.05*lim((z-hL+.5)/.5,0,1)**2+.1*lim((-z-hL+.7)/.7,0,1)**2;
  const squash=(z,y)=>{const b=yb(z);return b+(y-b)*(.93+.07*end(z))};
  /* bend(x,y,z): where a point on the straight body ends up once the nose and tail are swept and leaned */
  const bent=(x,y,z)=>{const f=lim((z-hL+1.2)/1.2,0,1)**2,b=lim((-z-hL+1.1)/1.1,0,1)**2,k=Math.min(1.1,Math.abs(x)/(W/2))**2.6;return z-f*(nf*k+c.rkF*(y-.3)+nb*Math.min(1.3,((y-ymF)/.24)**2))+b*(nr*k+c.rkR*(y-.3)+(c.tb??.03)*Math.min(1.3,((y-ymR)/.28)**2))};
  /* the wheel arch is a true circle round the wheel in the finished shape, whatever the sweep of the nose does */
  const remember=fn=>{const m=new Map();return z=>{let v=m.get(z);if(v===undefined)m.set(z,v=fn(z));return v}},smax=(a,b,k)=>(a+b+Math.sqrt((a-b)**2+k*k))/2;
  const arch=remember(z=>{let top=0;const x=hw(z);for(const [a,r,q] of AXLES){if(Math.abs(bent(x,r,z)-a)>q)continue;let y=r;for(let i=0;i<8;i++){const d=bent(x,y,z)-a;y=r+Math.sqrt(Math.max(0,q*q-d*d))}top=Math.max(top,y)}return top});
  /* the same circle anywhere across the car, falling away smoothly in front of and behind the wheel: bodywork is kept above it */
  const dome=(x,z)=>{let top=-9;for(const [a,r,q] of AXLES){let y=r,d=bent(x,y,z)-a;if(Math.abs(d)>q+.3)continue;for(let i=0;i<7;i++){d=bent(x,y,z)-a;y=r+Math.sqrt(Math.max(0,q*q-d*d))}d=Math.abs(bent(x,y,z)-a);top=Math.max(top,d<=q?y:r-(d-q)*3)}return top};
  const unbend=(t,y=R)=>{let a=t-1.2,b=t+1.2;for(let i=0;i<30;i++){const m=(a+b)/2;bent(hw(m),y,m)<t?a=m:b=m}return (a+b)/2};
  const sh=remember(z=>smax(squash(z,sh0(T(z))+(c.fbF||0)*bump(z,zF,.42)+(c.fbR||0)*bump(z,zR,.5)),dome(hw(z),z)+.035,.04));
  const deck=z=>squash(z,deck0(T(z)));
  const tuck=c.tuck??.075,tum=c.tum??.075,vm=c.crease?.62:.5;
  const sideX=(z,y)=>{
    const b=yb(z),v=lim((y-b)/(sh(z)-b),0,1),mid=lim(Math.min(z-(zR+AR),(zF-AF)-z)/.45,0,1);
    const k=v<vm?1-tuck*(1-v/vm)**(c.crease?1.1:1.8):1-tum*((v-vm)/(1-vm))**(c.crease?1.1:1.7);
    const ln=c.line??.8,ridge=v<ln?(v/ln)**7:Math.max(0,1-(v-ln)/.09),sill=v<.2?(v/.2)**3:Math.max(0,1-(v-.2)/.12);
    return hw(z)*k-(c.scoop??.034)*mid*Math.exp(-(((v-.42)/.19)**2))+(c.crease?.02:.014)*ridge*end(z)+.012*sill*mid;
  };
  /* wheels sit just inside the narrowest part of the arch; the housing reaches a little further in than the tyre */
  const flush=(a,r,q)=>{let x=9;for(let k=2;k<=10;k++){const z=unbend(a+q*Math.cos(k*Math.PI/12),r);x=Math.min(x,sideX(z,arch(z)))}return x-.022},wheelX=Object.fromEntries(AXLES.map(([a,r,q])=>[a,flush(a,r,q)])),
    house=z=>wheelX[z>(zF+zR)/2?zF:zR]-c.tw-.05;
  const topAt=(z,x)=>{
    const s0=sh(z),xs=sideX(z,s0),ax=Math.abs(x),s=lim(1-ax/xs,0,1),base=s0+(deck(z)-s0)*(1-(1-s)**(c.crease?1.4:2.4)),x0=house(z)-.01,q=lim((ax-x0+.34)/.34,0,1);
    if(!q||ax>=xs)return base;const h=dome(ax,z)+.032;if(h<base-.25)return base;
    return base+(smax(base,h,.045*Math.min(1,s*9))-base)*q*q*(3-2*q);
  };
  /* nose and tail are bent into plan-view curves and leaned back; z is flipped so the nose points away from the viewer */
  const warp=(x,y,z)=>[x,y,-bent(x,y,z)];
  const line=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
  const S={
    front:(x,y)=>{y=Math.min(y,sh(hL)+.02);const e=sideX(hL,y),a=Math.abs(x);return a<=e?warp(x,y,hL):warp(Math.sign(x)*sideX(hL-(a-e),y),y,hL-(a-e))},
    rear:(x,y)=>{const e=sideX(-hL,Math.min(y,sh(-hL))),a=Math.abs(x);return a<=e?warp(x,y,-hL):warp(Math.sign(x)*sideX(-hL+(a-e),y),y,-hL+(a-e))},
    side:m=>(z,y)=>warp(m*sideX(z,y),y,z),
    top:(x,z)=>warp(x,topAt(z,x),z)
  };
  /* runs over the shoulder of the car: s below zero is down the side, above zero is in across the top */
  S.wrap=m=>(z,s)=>{const y=sh(z);if(s<=0)return warp(m*sideX(z,y+s),y+s,z);const x=Math.max(0,sideX(z,y)-s);return warp(m*x,topAt(z,x),z)};
  S.front.edge=y=>sideX(hL,Math.min(y,sh(hL)+.02));S.rear.edge=y=>sideX(-hL,Math.min(y,sh(-hL)));
  /* lays a small panel on a surface, lifted slightly so it never sinks in */
  let layer=0;
  const lift=(fn,u,v,o)=>{const e=.004,p=fn(u,v),n=unit(cross(sub(fn(u+e,v),p),sub(fn(u,v+e),p))),s=n[0]*p[0]+n[1]*(p[1]-.2)+n[2]*p[2]*.4<0?-o:o;return [p[0]+n[0]*s,p[1]+n[1]*s,p[2]+n[2]*s]};
  const patch=(mat,fn,f2,nu,nv,o)=>{const g=[],us=Array.isArray(nu)?nu:Array.from({length:nu+1},(_,i)=>i/nu);for(const i of us){const r=[];for(let j=0;j<=nv;j++){const [u,v]=f2(i,j/nv);r.push(lift(fn,u,v,o))}g.push(r)}add(mat,g,1+layer)};
  /* where to cut a strip running from a to b: evenly, plus right at the car's corners */
  const cuts=(fn,a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.min(24,Math.ceil(d/.045))),t=Array.from({length:n+1},(_,i)=>i/n);
    if(fn.edge&&b[0]!=a[0]){const e=fn.edge((a[1]+b[1])/2);for(const x of[-e-.1,-e-.06,-e-.032,-e-.014,-e-.004,-e,-e+.004,e-.004,e,e+.004,e+.014,e+.032,e+.06,e+.1]){const k=(x-a[0])/(b[0]-a[0]);if(k>.002&&k<.998)t.push(k)}}return t.sort((p,q)=>p-q)};
  const quad=(mat,fn,p,o)=>patch(mat,fn,(i,j)=>[(p[0][0]*(1-i)+p[1][0]*i)*(1-j)+(p[3][0]*(1-i)+p[2][0]*i)*j,(p[0][1]*(1-i)+p[1][1]*i)*(1-j)+(p[3][1]*(1-i)+p[2][1]*i)*j],fine?cuts(fn,p[0],p[1]):1,fine?Math.max(2,Math.min(10,Math.ceil(Math.hypot(p[3][0]-p[0][0],p[3][1]-p[0][1])/.05))):1,o);
  const ribbon=(mat,fn,w,pts,o)=>{
    const N=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/d,(b[0]-a[0])/d]});
    const g=[];
    for(let i=0;i<pts.length-1;i++)for(const t of (fine?cuts(fn,pts[i],pts[i+1]):[0,1]).slice(i?1:0)){const x=pts[i][0]*(1-t)+pts[i+1][0]*t,y=pts[i][1]*(1-t)+pts[i+1][1]*t,a=N[i][0]*(1-t)+N[i+1][0]*t,b=N[i][1]*(1-t)+N[i+1][1]*t;
      g.push([lift(fn,x-a*w/2,y-b*w/2,o),lift(fn,x,y,o+(fine?.004:0)),lift(fn,x+a*w/2,y+b*w/2,o)])}
    add(mat,g,1+layer);
  };
  /* the outline of an opening, with extra points so that it follows the curve of the body */
  const outline=(fn,p)=>{const o=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length];for(const t of cuts(fn,a,b).slice(0,-1))o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])});o.push(o[0]);return o};
  const centre2=p=>[p.reduce((a,q)=>a+q[0],0)/p.length,p.reduce((a,q)=>a+q[1],0)/p.length];
  const walls=(mat,fn,p,o0,o1,k=.95)=>{const [cx,cy]=centre2(p);add(mat,outline(fn,p).map(([u,v])=>[lift(fn,u,v,o0),lift(fn,cx+(u-cx)*k,cy+(v-cy)*k,o1)]),1+layer)};
  const fan=(mat,fn,p,o,k=1)=>{const [cx,cy]=centre2(p),e=outline(fn,p),g=[];for(const t of[0,.3,.6,.85,1])g.push(e.map(([u,v])=>lift(fn,cx+(u-cx)*k*t,cy+(v-cy)*k*t,o)));add(mat,g,1+layer)};
  /* a round light tube that follows the body */
  const rod=(mat,fn,r,pts,o)=>{const P=[],O=typeof o=='function'?o:()=>o;pts.forEach((a,i)=>{if(i==pts.length-1){P.push(lift(fn,a[0],a[1],O(a[0],a[1])));return}const b=pts[i+1];for(const t of cuts(fn,a,b).slice(0,-1)){const u=a[0]+(b[0]-a[0])*t,v=a[1]+(b[1]-a[1])*t;P.push(lift(fn,u,v,O(u,v)))}});
    add(mat,P.map((p,i)=>{const d=unit(sub(P[Math.min(P.length-1,i+1)],P[Math.max(0,i-1)])),a=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),b=cross(d,a),q=i&&i<P.length-1||Math.hypot(...sub(P[0],P.at(-1)))<.02?r:r*.5;return line(0,Math.PI*2,8).map(t=>p.map((v,x)=>v+(a[x]*Math.cos(t)+b[x]*Math.sin(t))*q))}),1+layer)};
  /* rounds the corners of an outline (shut) or a line */
  const soft=(p,shut,n=2)=>{for(let k=0;k<n;k++){const o=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length];if(!shut&&i==p.length-1)return;const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];o.push(at(.2),at(.8))});p=shut?o:[p[0],...o.slice(1,-1),p.at(-1)]}return p};
  /* a projector lamp: a chrome cup facing the road ahead, with a glass ball in it */
  const projector=(p,r,back=0)=>{const f=back?1:-1,ringAt=(q,d)=>line(0,Math.PI*2,20).map(a=>[p[0]+Math.cos(a)*q,p[1]+Math.sin(a)*q,p[2]+f*d]);
    add(back?'black':'chrome',[ringAt(r*1.16,r*.5),ringAt(r*1.02,r*.55),ringAt(r*.92,r*.1),ringAt(r*.5,-r*.3),ringAt(.001,-r*.3)],1+layer);
    add(back?'tail':'beam',line(0,Math.PI/2,6).map(t=>line(0,Math.PI*2,18).map(a=>[p[0]+Math.cos(a)*r*.74*Math.sin(t),p[1]+Math.sin(a)*r*.74*Math.sin(t),p[2]+f*r*.62*Math.cos(t)])),1+layer)};
  const disc=(mat,fn,x,y,r,r0=0,o)=>{const n=fine?28:8;patch(mat,fn,(i,j)=>{const a=i*Math.PI*2,q=r0+(r-r0)*j;return [x+Math.cos(a)*q,y+Math.sin(a)*q]},n,r0||!fine?1:3,o)};
  const box=(mat,x0,x1,y0,y1,z0,z1)=>{const v=(x,y,z)=>[x,y,-z];
    add(mat,[[v(x0,y0,z0),v(x1,y0,z0)],[v(x0,y1,z0),v(x1,y1,z0)]],1);add(mat,[[v(x0,y0,z1),v(x1,y0,z1)],[v(x0,y1,z1),v(x1,y1,z1)]],1);
    add(mat,[[v(x0,y0,z0),v(x0,y0,z1)],[v(x0,y1,z0),v(x0,y1,z1)]],1);add(mat,[[v(x1,y0,z0),v(x1,y0,z1)],[v(x1,y1,z0),v(x1,y1,z1)]],1);
    add(mat,[[v(x0,y1,z0),v(x1,y1,z0)],[v(x0,y1,z1),v(x1,y1,z1)]],1);if(fine)add(mat,[[v(x0,y0,z0),v(x1,y0,z0)],[v(x0,y0,z1),v(x1,y0,z1)]],1)};

  /* ---- body shell ---- */
  let zs=[];
  if(fine){const n=Math.ceil(L/.075);for(let i=0;i<=n;i++)zs.push(-hL+L*i/n);
    for(const [a,r,q] of AXLES){const e0=unbend(a-q,r),e1=unbend(a+q,r);zs=zs.filter(z=>z<e0-.02||z>e1+.02);for(let k=1;k<24;k++)zs.push(unbend(a+q*Math.cos(k*Math.PI/24),r));zs.push(e0+.0004,e1-.0004,e0-.0012,e1+.0012)}
    for(const k of[0,.02,.07,.16,.3,.5,.75,1])zs.push(hL-rr*k,-hL+rr*k)}
  else{zs=[-hL,-hL+rr*.5,(zR+zF)/2,hL-rr*.5,hL];for(const [a,r,q] of AXLES){const e0=unbend(a-q,r),e1=unbend(a+q,r);zs.push(e0-.002,e0+.001,unbend(a-q*.7,r),unbend(a,r),unbend(a+q*.7,r),e1-.001,e1+.002)}}
  zs.sort((a,b)=>a-b);zs=zs.filter((z,i)=>!i||z-zs[i-1]>.0005);
  const ln=c.line??.8,rowsV=fine?[0,.06,.13,.2,.27,.34,.42,.5,.58,.66,.72,.77,ln-.012,ln+.012,ln+.045,ln+.09,.95,1]:[0,.5,1],nx=fine?32:4;
  const sideRow=(z,m)=>{const b=yb(z),hi=sh(z),lo=Math.max(b,arch(z));return rowsV.map(v=>{const y=Math.max(lo,b+(hi-b)*v);return {p:warp(m*sideX(z,y),y,z),c:'S',m,u:z,v:y}})};
  const topRow=z=>{const xs=sideX(z,sh(z)),o=[];for(let k=0;k<=nx;k++){const u=k/nx*2-1,x=xs*Math.sign(u)*Math.abs(u)**.8;o.push({p:warp(x,topAt(z,x),z),c:'T',m:x<0?-1:1,u:x,v:z})}return o};
  const capGrid=z=>{const o=[],s=sh(z),b=yb(z),n=fine?14:1,at=(x,y)=>({p:warp(x,y,z),c:z>0?'F':'R',m:0,u:x,v:y});for(let k=0;k<=n;k++){const y=b+(s-b)*k/n,x=sideX(z,y);o.push(Array.from({length:nx+1},(_,j)=>at(x*(j/nx*2-1),y)))}const xs=sideX(z,s);o.push(Array.from({length:nx+1},(_,j)=>{const x=xs*(j/nx*2-1);return at(x,topAt(z,x))}));return o};
  if(!fine){for(const m of[-1,1])add('paint',zs.map(z=>sideRow(z,m).map(q=>q.p)),0);add('paint',zs.map(z=>topRow(z).map(q=>q.p)),0);for(const z of[-hL,hL])add('paint',capGrid(z).map(w=>w.map(q=>q.p)),0)}
  /* where a point of the skin lies in the flat coordinates that an opening is drawn in; null if it cannot be there */
  const chart=(q,o)=>{
    if(o.ch=='front')return q.c=='F'?[q.u,q.v]:q.c=='S'&&hL-q.u<.75?[q.m*(S.front.edge(q.v)+hL-q.u),q.v]:null;
    if(o.ch=='rear')return q.c=='R'?[q.u,q.v]:q.c=='S'&&q.u+hL<.75?[q.m*(S.rear.edge(q.v)+q.u+hL),q.v]:null;
    if(o.ch=='top')return q.c=='T'?[q.u,q.v]:null;
    if(o.ch=='side')return q.c=='S'&&q.m==o.m?[q.u,q.v]:null;
    if(q.c=='S'&&q.m==o.m)return [q.u,q.v-sh(q.u)];if(q.c=='T'&&q.m==o.m)return [q.v,sideX(q.v,sh(q.v))-Math.abs(q.u)];return null;
  };
  const area=p=>p.reduce((a,q,i)=>{const n=p[(i+1)%p.length];return a+q[0]*n[1]-n[0]*q[1]},0)/2,ccw=p=>area(p)<0?p.slice().reverse():p;
  const inPoly=(p,x,y)=>{let k=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!=(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])k=!k;return k};
  /* splits any outline into triangles */
  const ears=p0=>{const p=ccw(p0).slice(),o=[],X=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(p.every((q,i)=>X(q,p[(i+1)%p.length],p[(i+2)%p.length])>-1e-9))return [p];
    for(let g=0;p.length>3&&g<99;g++){let hit=false;for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],b=p[i],d=p[(i+1)%p.length];if(X(a,b,d)<=1e-9)continue;if(p.some(q=>q!==a&&q!==b&&q!==d&&X(a,b,q)>-1e-9&&X(b,d,q)>-1e-9&&X(d,a,q)>-1e-9))continue;o.push([a,b,d]);p.splice(i,1);hit=true;break}if(!hit)break}o.push(p);return o};
  const openings=[];
  function skin(){
    const soup=[];
    const lay=g=>{const Rn=g.length,C=g[0].length;for(const row of g)for(const q of row)q.n=[0,0,0];const T3=[];
      for(let i=0;i<Rn-1;i++)for(let j=0;j<C-1;j++){const a=g[i][j],b=g[i][j+1],d=g[i+1][j],e=g[i+1][j+1];for(const t of[[a,d,b],[b,d,e]]){const n=cross(sub(t[1].p,t[0].p),sub(t[2].p,t[0].p));if(Math.hypot(...n)<1e-10)continue;for(const q of t)for(let x=0;x<3;x++)q.n[x]+=n[x];T3.push(t)}}
      for(const row of g)for(const q of row)q.n=unit(q.n);soup.push(...T3)};
    /* the sides roll over the shoulder into the top without a seam */
    lay(zs.map(z=>{const l=sideRow(z,-1),t=topRow(z),rr2=sideRow(z,1).reverse();return [...l,...t.slice(1),...rr2.slice(1)]}));for(const z of[-hL,hL])lay(capGrid(z));
    let tris=soup.map(t=>t.map(q=>({p:q.p,n:q.n,q})));const mid=(a,b,k)=>({p:a.p.map((v,i)=>v+(b.p[i]-v)*k),n:a.n.map((v,i)=>v+(b.n[i]-v)*k),w:[a.w[0]+(b.w[0]-a.w[0])*k,a.w[1]+(b.w[1]-a.w[1])*k],q:null});
    for(const o of openings){
      const u0=Math.min(...o.poly.map(p=>p[0])),u1=Math.max(...o.poly.map(p=>p[0])),v0=Math.min(...o.poly.map(p=>p[1])),v1=Math.max(...o.poly.map(p=>p[1])),parts=ears(o.poly),keep=[];
      for(const t of tris){
        /* the shoulder row belongs to the side and to the top at once */
        const tag=t.map(k=>k.q||k.tag),ok=o.ch=='wrap'?t.every(k=>k.cw!==undefined||k.q):true;let w=null;
        if(tag.every(Boolean)){const side=tag.find(k=>k.c=='S'),top=tag.find(k=>k.c=='T');w=tag.map(k=>{if(o.ch=='side'&&k.c=='T'||o.ch!='side'&&o.ch!='wrap'&&o.ch!='top'&&k.c=='T')return null;if(o.ch=='top'&&k.c=='S'){const xs=k.m*sideX(k.u,sh(k.u));return Math.abs(k.v-sh(k.u))<1e-6?[xs,k.u]:null}return chart(k,o)});if(o.ch=='wrap'&&w.some(k=>!k))w=null;if(w&&w.some(k=>!k))w=null}
        if(!w||Math.min(w[0][0],w[1][0],w[2][0])>u1||Math.max(w[0][0],w[1][0],w[2][0])<u0||Math.min(w[0][1],w[1][1],w[2][1])>v1||Math.max(w[0][1],w[1][1],w[2][1])<v0){keep.push(t);continue}
        let inside=[t.map((k,i)=>({...k,w:w[i]}))];const out=[];
        for(const conv of parts){const next=[];
          for(let piece of inside){let pc=piece;for(let e=0;e<conv.length&&pc.length>2;e++){const a=conv[e],b=conv[(e+1)%conv.length],D=k=>(b[0]-a[0])*(k.w[1]-a[1])-(b[1]-a[1])*(k.w[0]-a[0]),I=[],O=[];
              pc.forEach((k,i)=>{const n=pc[(i+1)%pc.length],d0=D(k),d1=D(n);(d0>=0?I:O).push(k);if(d0>=0!=d1>=0){const m2=mid(k,n,d0/(d0-d1));I.push(m2);O.push(m2)}});if(O.length>2)next.push(O);pc=I}}
          inside=next}
        for(const pc of inside)for(let i=1;i<pc.length-1;i++)out.push([pc[0],pc[i],pc[i+1]].map(k=>{const tg=retag(k,o,tag);return {p:k.p,n:k.n,tag:tg}}));
        keep.push(...out)}
      tris=keep}
    if(add.mesh)add.mesh('paint',tris);else for(const t of tris)add('paint',[[t[0].p,t[1].p],[t[2].p,t[2].p]],0);
  }
  /* a cut piece keeps its place on the skin, so a second opening can cut it again */
  function retag(k,o,tag){if(k.q)return k.q;const [u,v]=k.w,c0=tag[0].c;
    if(o.ch=='front'||o.ch=='rear'){const e=S[o.ch].edge(v);if(c0=='F'||c0=='R')return {c:c0,m:0,u,v};const d=Math.abs(u)-e;return {c:'S',m:Math.sign(u)||1,u:o.ch=='front'?hL-d:-hL+d,v}}
    if(o.ch=='top')return {c:'T',m:u<0?-1:1,u,v};if(o.ch=='side')return {c:'S',m:o.m,u,v};
    return v<=0?{c:'S',m:o.m,u,v:sh(u)+v}:{c:'T',m:o.m,u:o.m*(sideX(u,sh(u))-v),v:u}}
  /* a rolled lip round each arch, and the housing behind it */
  if(fine)for(const [a,r,q] of AXLES)for(const m of[-1,1]){
    const inner=house(a),rim=[],liner=[],e0=unbend(a-q,r)+.0006,e1=unbend(a+q,r)-.0006;
    for(let k=0;k<=34;k++){const low=k==0||k==34,z=k<=1?e1:k>=33?e0:unbend(a+q*Math.cos((k-1)*Math.PI/32),r),y=low?yb(z):Math.max(r,arch(z)),x=sideX(z,y),p=warp(m*x,y,z),n=low?0:.004,b=[m*(x-.045),p[1],p[2]];
      rim.push([[p[0]+m*.008,p[1]+n,p[2]],[p[0]+m*.004,p[1]-n,p[2]],b]);liner.push([b,[m*inner,p[1],p[2]]])}
    add('paint',rim,3);add('dark',liner,3);
  }
  if(fine){add('dark',zs.map(z=>[-1,1].map(m=>warp(m*(arch(z)>0?house(z):sideX(z,yb(z))),yb(z)+.005,z))),0);
    for(const m of[-1,1])for(const [a,r,q] of AXLES)add('dark',line(unbend(a-q,r)-.02,unbend(a+q,r)+.02,10).map(z=>{const x=m*(house(a)-.002);return [c.gc,Math.min(r*2+.06,topAt(z,x)-.03)].map(y=>warp(x,y,z))}),0);}

  /* ---- glasshouse ---- */
  const q=c.gh,[za,zb,zc,zd]=q.z.map(t=>t*L-hL),zm=(zb+zc)/2;
  const wb=z=>sideX(z,sh(z))*q.gb*(z<zm&&q.taper?1-(1-q.taper)*lim((zm-z)/(zm-za),0,1)**1.4:1);
  const y0=z=>topAt(z,wb(z))-.035,roof=curveOf([[za,deck(za)-.01],[zb,H-(q.rd??.03)],[zm,H],[zc,H-.03],[zd,deck(zd)-.015]]),hm=H-y0(zm);
  const G=(z,s)=>{ /* s: 0 left sill .. 1 roof centre .. 2 right sill */
    const m=s<1?-1:1;s=s>1?2-s:s;
    const w=wb(z),b=y0(z),h=Math.max(.002,roof(z)-b),k=lim(h/hm,0,1),wt=w*(1-(1-q.gt)*k),rc=Math.min(.12,wt*.3)*k;let x,y;
    if(s<=.5){const u=s*2;x=w+(wt-w)*u+.02*Math.sin(Math.PI*u)*k;y=b+h*.9*u}
    else if(s<=.64){const a=(s-.5)/.14*Math.PI/2;x=wt-rc*(1-Math.cos(a));y=b+h*(.9+.075*Math.sin(a))}
    else{const u=(s-.64)/.36;x=(wt-rc)*(1-u);y=b+h*(.975+.025*(1-(1-u)**2))}
    const bow=(x/w)**2;
    return warp(m*x,y,z-bow*.2*lim((z-zc)/(zd-zc),0,1)+bow*.12*lim((zb-z)/(zb-za),0,1));
  };
  const ss=fine?[0,.12,.25,.38,.5,.535,.57,.605,.64,.76,.88,1]:[0,.5,.64,1],SS=[...ss,...ss.slice(0,-1).reverse().map(s=>2-s)];
  const shell=(mat,a,b,n)=>add(mat,line(a,b,n).map(z=>SS.map(s=>G(z,s))),2);
  const glassAt=(mat,a,b,s0,s1,o,nu=fine?12:1,nv2=fine?6:1)=>patch(mat,(z,s)=>G(z,s),(i,j)=>[a+(b-a)*i,s0+(s1-s0)*j],nu,nv2,o);
  layer=2;
  if(q.open){
    glassAt('glass',zc,zd-.04,.66,1.34,.004);for(const s of[[.44,.66],[1.34,1.56]])glassAt('black',zc,zd,s[0],s[1],.008);
    glassAt('black',zc-.03,zc+.03,.5,1.5,.012);
    quad('dark',S.top,[[-.62,zc+.05],[.62,zc+.05],[.6,za+.28],[-.6,za+.28]],.006);
    for(const m of[-1,1]){const x=m*.34;
      if(fine){const hump=(mat,x0,w,y,h,z0,l)=>add(mat,line(0,1,10).map(t=>line(0,Math.PI,10).map(a=>[x0+Math.cos(a)*w*Math.sin(Math.PI*(.12+.76*t))**.5,y+Math.sin(a)*h*Math.sin(Math.PI*(.12+.7*t))**.6,-(z0+l*t)])),2);
        hump('seat',x,.24,.6,.42,zb-.34,.3);hump('seat',x,.13,.92,.2,zb-.32,.16);hump('paint',x,.24,.74,.34,za-.2,.75)}
      else box('dark',x-.22,x+.22,.7,1.08,zb-.3,zb-.1)}
    if(fine){box('dark',-.06,.06,.6,.86,zb-.2,zc);box('chrome',-.56,-.14,1.02,1.05,zb-.42,zb-.38);box('chrome',.14,.56,1.02,1.05,zb-.42,zb-.38)}
  }else{
    shell(q.visor?'black':'paint',za,zd,fine?30:5);
    if(q.black||q.roof=='glass')glassAt(q.roof=='glass'?'glass':'black',zb+.02,zc-.02,.52,1.48,.006,fine?10:1,fine?14:2);
    if(q.visor){glassAt('paint',za,zc-.02,.74,1.26,.006,fine?16:2,fine?8:1)}
    const wA=zc+(zd-zc)*.07,wB=zc+(zd-zc)*.95,rA=za+(zb-za)*.1,rB=za+(zb-za)*.92;
    glassAt(fine?'glassF':'glass',wA,wB,.665,1.335,.007,12,12);
    if(q.louver){glassAt('black',rA,rB,.67,1.33,.006,fine?14:1,fine?8:1);if(fine)for(let k=0;k<6;k++){const z=rA+(rB-rA)*(k+.4)/6.2;glassAt('slot',z,z+(rB-rA)*.075,.7,1.3,.03)}}
    else glassAt(fine?'glassR':'glass',rA,rB,.67,1.33,.007,fine?12:1,fine?12:2);
    for(const m of[0,1]){
      const bot=z=>Math.min(.46,.5*.05/(.9*Math.max(.01,roof(z)-y0(z)))),f=(z,s)=>G(z,m?2-s:s);
      const pane=(mat,a,b,o,x=0)=>patch(mat,f,(i,j)=>{const z1=a+(b-a)*i,z=z1+(1-i)*(q.sl||0)*j*.5,s=bot(z)-x+(.455+x-bot(z)+x)*j;return [z,s]},fine?14:2,fine?5:1,o);
      if(q.win.length){const a=q.win[0][0]*L-hL,b=q.win[q.win.length-1][1]*L-hL;pane(q.chrome?'chrome':'trim',a-.03,b+.04,.006,.022);pane('trim',a-.01,b+.02,.008,.006);
        q.win.forEach(([t0,t1])=>pane(fine&&t1-t0>.09?'glassS':'glass',t0*L-hL,t1*L-hL,.011))}
    }
  }

  /* ---- lights, grilles, vents, badges ---- */
  layer=3;
  const HOLLOW={front:.055,rear:.05,side:.075,top:.035},flip=a=>a.map(([x,y])=>[-x,y]);
  const run=(list,ch,mirror,m)=>{const fn=ch=='side'?S.side(m):S[ch],holes=[];(list||[]).forEach((p,i)=>{
    const o=.006+i*.0026,mat=p[1]=='body'?'paint':p[1],pts=p[0]=='q'?p.slice(2).map(q=>q.slice()):p[0]=='c'?[[-p[2],p[3]],[p[2],p[3]],[p[4],p[5]],[-p[4],p[5]]]:p[0]=='o'&&mat=='black'&&!p[5]&&p[4]>.07?line(0,Math.PI*2,20).slice(1).map(a=>[p[2]+Math.cos(a)*p[4],p[3]+Math.sin(a)*p[4]]):null;
    if(pts&&fine&&(ch=='front'||ch=='rear')){const lo=yb(ch=='front'?hL:-hL)+.022;for(const q of pts)if(q[1]<lo&&Array.isArray(q))q[1]=lo}
    const mid=p[0]=='o'?[p[2],p[3]]:p[0]=='d'?[0,p[2]]:pts?centre2(pts):centre2(p.slice(3)),home=fine&&holes.find(k=>inPoly(k.poly,mid[0],mid[1])),both=mirror&&p[0]!='c'&&p[0]!='b'&&p[0]!='d'?[0,1]:[0];
    /* a dark panel becomes a real opening */
    if(fine&&pts&&!home&&/^(black|mesh|dark|slat|cross|slot)$/.test(mat)&&Math.abs(area(pts))>.009){
      const d=(p[0]=='o'?.045:HOLLOW[ch])*(c.hollow||1),lit=list.some(k=>k!==p&&/head|drl|tail/.test(k[1])&&inPoly(pts,...(k[0]=='o'?[k[2],k[3]]:k[0]=='d'?[0,k[2]]:k[0]=='c'?[0,(k[3]+k[5])/2]:centre2(k.slice(k[0]=='q'?2:3)))));holes.push({poly:pts,d,mat,lit});
      for(const f of both){const q=f?flip(pts):pts;openings.push({ch,m,poly:q});walls(ch=='side'||ch=='top'?'paint':'dark',fn,q,.001,-d,.94);const [cx,cy]=centre2(q),in2=q.map(([x,y])=>[cx+(x-cx)*.94,cy+(y-cy)*.94]);if(q.length==4)quad(mat,fn,in2,-d);else fan(mat,fn,in2,-d);if(lit&&mat=='black')fan('cover',fn,q,.002)}return}
    const d=home?home.d:0,base=home?-d+.004+i*.0015:o;
    for(const f of both){const F=f?flip:a=>a;
      if(pts&&p[0]!='o'){const q=F(pts);if(home&&/head|drl|tail|amber|body|chrome/.test(p[1])){const top=-d*(p[1]=='body'?.12:.4);quad(mat,fn,q,top);walls(mat,fn,q,top,-d,1)}else quad(mat,fn,q,base)}
      else if(p[0]=='r'||p[0]=='b'){const q=F(p.slice(3));if(fine&&/head|drl|tail|chrome/.test(mat))rod(mat,fn,p[2]*(mat=='chrome'?.5:.42),q,home?(u,v)=>inPoly(home.poly,mirror?Math.abs(u):u,v)||inPoly(home.poly,-Math.abs(u),v)?-d*.45:p[2]*.12:p[2]*.12);else if(home&&p[1]=='body')rod(mat,fn,p[2]*.55,q,-d*.3);else ribbon(mat,fn,p[2],q,home&&p[2]>.06?o:base)}
      else if(p[0]=='o'){const x=f?-p[2]:p[2];if(fine&&/head|tail/.test(mat)&&!p[5]&&p[4]>.02)projector(lift(fn,x,p[3],home?-d*.7:.004),p[4]*(home?.95:1),mat=='tail');else if(fine&&p[5]&&/head|drl|tail/.test(mat))rod(mat,fn,(p[4]-p[5])*.45,line(0,Math.PI*2,26).map(a=>[x+Math.cos(a)*(p[4]+p[5])/2,p[3]+Math.sin(a)*(p[4]+p[5])/2]),home?-d*.3:.004);else disc(mat,fn,x,p[3],p[4],p[5],base)}
      else if(p[0]=='d'){if(fine&&mat=='tail'&&p[4])rod(mat,fn,(p[3]-p[4])*.45,line(0,Math.PI*2,34).map(a=>[Math.cos(a)*(p[3]+p[4])/2,p[2]+Math.sin(a)*(p[3]+p[4])/2]),.008);else disc(mat,fn,0,p[2],p[3],p[4],base)}
    }})};
  /* headlights sunk into the front wings. out: outline as [distance back from the nose, distance in across the shoulder], p: projectors, d: light tubes */
  if(lod)for(const l of c.lamps||[])for(const m of[-1,1]){
    const fn=S.wrap(m),Z=a=>a.map(([z,s])=>[hL-z,s]),out=soft(Z(l.out),1),d=l.deep||.06;
    if(!fine){quad('head',fn,[out[0],out[Math.round(out.length/3)],out[Math.round(out.length*.6)],out.at(-1)],.01);continue}
    openings.push({ch:'wrap',m,poly:out});walls('dark',fn,out,.001,-d,.93);fan('black',fn,out,-d,.93);fan('cover',fn,out,.0015);
    for(const [z,s,r] of l.p||[])projector(lift(fn,hL-z,s,-d*.62),r);for(const t of l.d||[])rod('drl',fn,l.w||.0085,soft(Z(t)),-d*(l.at||.3));
    for(const t of l.fin||[])rod('chrome',fn,.004,Z(t),-d*.5)}
  if(lod>=0)run(c.rear,'rear',1);run(c.top,'top',1);if(lod)run(c.front,'front',1);
  for(const m of[-1,1])run(c.side,'side',0,m);
  if(fine)skin();
  if(lod>=0){const [y,w2,x=0]=c.plate;quad('plate',S.rear,[[x-w2*.52-(w2>.4?0:.05),y+.055],[x+w2*.52+(w2>.4?0:.05),y+.055],[x+w2*.52+(w2>.4?0:.05),y-.055],[x-w2*.52-(w2>.4?0:.05),y-.055]].map(p=>[lim(p[0],x-.26,x+.26),p[1]]),.03)}
  if(!fine)return {R,RF,zF,zR,wheelX,wx:wheelX[zR]};

  /* ---- panel gaps, handles, mirrors, cladding ---- */
  for(const m of[-1,1]){const f=S.side(m);
    /* a dark sill, and joints where the bumpers meet the wings */
    if(!c.clad)quad('trim',f,[[zF-AF-.004,yb(0)+.055],[zR+AR+.004,yb(0)+.055],[zR+AR+.004,yb(0)+.002],[zF-AF-.004,yb(0)+.002]],.006);
    {const y1=RF+AF*.62,z1=unbend(zF+AF*.785,y1)+.012; if(hL-.16>z1+.1&&sh(hL-.1)>y1+.09)ribbon('gap',f,.007,[[z1,y1],[hL-.1,y1+.035]],.004);
     const y3=R+AR*.62,z3=unbend(zR-AR*.785,y3)-.012;if(z3>-hL+.26&&sh(-hL+.12)>y3+.08)ribbon('gap',f,.007,[[z3,y3],[-hL+.12,y3+.03]],.004)}
    if(m>0&&!c.ev&&!c.louver){const z=zR-.04,y=sh(z)-.075-(sh(z)-arch(z)<.16?.2:0);if(sh(z)-arch(z)>.17)disc('gap',f,z,y,.062,.056,.004)}
    for(const [a0,b] of c.door){const lo=z=>yb(z)+.07,hi=z=>sh(z)-.004,a=a0,al=Math.max(a0,zR+AR+.05);
      ribbon('gap',f,.011,[[a+.02,hi(a)],[al>a+.01?a+.04:a,hi(a)*.62+lo(a)*.38],[al+.06,lo(al)]],.003);ribbon('gap',f,.011,[[b-.04,hi(b)],[b,hi(b)*.5+lo(b)*.5],[b-.05,lo(b)]],.003);ribbon('gap',f,.009,[[al+.06,lo(al)],[b-.05,lo(b)]],.003);
      const y=sh(a)-.09;if(c.flush)quad('gap',f,[[a+.1,y+.014],[a+.3,y+.012],[a+.3,y-.014],[a+.1,y-.012]],.004);else quad('paint',f,[[a+.1,y+.016],[a+.29,y+.014],[a+.29,y-.012],[a+.1,y-.01]],.03)}
    if(c.clad)for(const [a,r,q] of AXLES){const pts=[];for(let k=0;k<=18;k++){const t=k/18*Math.PI,y=r+Math.sin(t)*(q+.035);pts.push([unbend(a+Math.cos(t)*(q+.035),y),y])}ribbon('dark',f,.07,pts,c.clad>1?.045:.014)}
    if(c.clad)quad('dark',f,[[zR+AR,yb(0)+.12],[zF-AF,yb(0)+.12],[zF-AF,yb(0)+.01],[zR+AR,yb(0)+.01]],.012);
    {const z=q.open?zc+.18:zd-(zd-zc)*.62,x=sideX(z,sh(z))-.02,y=sh(z)+.1,w=.2;   /* door mirror */
      const X=x+.075,ov=(a,k)=>{const C=Math.cos(a),D=Math.sin(a),e=.62;return [Math.sign(C)*Math.abs(C)**e*.105*k,Math.sign(D)*Math.abs(D)**e*.062*k]},ringM=(k,dz,s=0)=>line(0,Math.PI*2,20).map(a=>{const [u,v]=ov(a,k);return [m*(X+.1+u+s),y-.005+v,-(z+dz)]});
      add('paint',[ringM(.93,-.045),ringM(1,-.03),ringM(1,.02,-.003),ringM(.86,.07,-.01),ringM(.5,.105,-.02),ringM(.01,.115,-.025)],2);add('chrome',[ringM(.88,-.038),ringM(.01,-.038)],2);add('black',[ringM(.93,-.045),ringM(.88,-.038)],2);
      add('black',[[x-.02,-.06,.03],[X+.03,-.05,.02]].map(([a,b,h2])=>line(0,Math.PI*2,8).map(t=>[m*a,y+b+Math.sin(t)*h2*.5,-(z+.015+Math.cos(t)*h2*1.2)])),2)}
  }
  /* boot or engine-lid seam, badge */
  if(q.z[0]>.08)ribbon('gap',S.top,.01,[[-sideX(-hL+.1,sh(-hL+.1))*.8,-hL+.12],[-wb(za)*.96,za+.02]],.003),ribbon('gap',S.top,.01,[[sideX(-hL+.1,sh(-hL+.1))*.8,-hL+.12],[wb(za)*.96,za+.02]],.003);
  {const [x,z]=c.lamps?[.5,.34]:[hw(hL-.3)*.78,.24];for(const m of[-1,1])ribbon('gap',S.top,.008,soft([[m*x,hL-z],[m*(x+(wb(zd)*.98-x)*.5+.03),(hL-z+zd+.03)/2],[m*wb(zd)*.98,zd+.03]]),.003)}
  disc('chrome',S.top,0,hL-.2,.045,.02,.006);
  /* wipers at rest, roof aerial, and a dark lip under both bumpers */
  if(!q.open&&!q.visor){const z=t=>zc+(zd-zc)*t;for(const [a,b] of[[.7,.97],[1.0,1.27]])patch('trim',(u,v)=>G(u,v),(i,j)=>[z(.925+.03*i)+.018*j,a+(b-a)*i],8,1,.016)}
  if(q.win.length>1&&!q.black&&!q.louver&&H>1.35)add('black',line(0,1,6).map(t=>[[.02*(1-t),H-.02,-(zb+.16+t*.13)],[0,H-.004+.055*Math.sin(Math.PI*Math.min(1,t*1.25+.05))*(1-t*.25),-(zb+.16+t*.13)],[-.02*(1-t),H-.02,-(zb+.16+t*.13)]]),2);
  for(const [fn,z] of[[S.front,hL],[S.rear,-hL]]){const e=fn.edge(yb(z)+.03)+.16,y=yb(z);quad('trim',fn,[[-e,y+.05],[e,y+.05],[e,y+.004],[-e,y+.004]],.004)}

  /* ---- exhausts, diffuser, splitter, skirts ---- */
  const tube=(mat,x,y,z,r,l,r0)=>{add(mat,[0,l].map(d=>line(0,Math.PI*2,18).map(a=>[x+Math.cos(a)*r,y+Math.sin(a)*r,-(z+d)])),3);add(mat,[r,r0].map(k=>line(0,Math.PI*2,18).map(a=>[x+Math.cos(a)*k,y+Math.sin(a)*k,-z])),3);add('hole',[r0,.001].map(k=>line(0,Math.PI*2,18).map(a=>[x+Math.cos(a)*k,y+Math.sin(a)*k,-(z+.03)])),3)};
  for(const [x,y,r,solo] of c.ex||[])for(const m of solo&&!x?[1]:[-1,1]){const p=S.rear(m*x,y);tube('pipe',p[0],y,-p[2]-.05,r,.16,r*.8)}
  if(aero>0){const n=2+aero*2,w=Math.min(W*.32,.62);for(let i=0;i<=n;i++){const x=-w+2*w*i/n,b=yb(-hL),p=S.rear(x,b+.08),z=-p[2],d=.012+aero*.008;if(Math.abs(x-(c.plate[2]||0))<.3&&c.plate[0]<b+.26)continue;for(const e of[-.007,.007])add('black',[[[x+e,b+.19,-(z+.09)],[x+e,b+.13,-(z-d)]],[[x+e,b+.004,-(z+.09)],[x+e,b+.01,-(z-d)]]],2)}}
  if(aero>0){
    const f=x=>S.front(x,yb(hL)+.03),d=.05+.035*aero,e=sideX(hL,yb(hL)+.03)+Math.min(.32,Math.max(.02,hL-unbend(zF+AF,RF)-.05)),rows=line(-e,e,30).map(x=>{const p=f(x),k=1-(Math.abs(x)/e)**4*.6;return [[p[0]*.98,p[1]-.03,p[2]+.06],[p[0]*1.02,p[1]-.035,p[2]-d*k],[p[0]*1.02,p[1]-.055,p[2]-d*k],[p[0]*.98,p[1]-.055,p[2]+.06]]});add('carbon',rows,1);
    for(const m of[-1,1])add('carbon',line(zR+AR+.03,zF-AF-.03,14).map(z=>{const x=sideX(z,yb(z)+.03),o=.02+.028*aero,y=yb(z)+.035;return [[m*(x-.02),y+.03,-z],[m*(x+o),y,-z],[m*(x+o),y-.025,-z],[m*(x-.02),y-.03,-z]]}),1);
    const back=unbend(zF+AF,RF)+.05,free=hL-.12-back;if(aero>2&&free>.12)for(const m of[-1,1])for(const k of[0,1]){const y=yb(hL)+.16+k*.1,z=back+Math.min(.3,free),x=sideX(z,y),a=warp(m*x,y,z),b=warp(m*sideX(back,y+.05),y+.05,back);add('carbon',[[a,b],[[a[0]+m*.09,a[1]+.02,a[2]+.03],[b[0]+m*.09,b[1]+.03,b[2]]]],2)}
  }

  /* ---- rear wing ---- */
  const kind=cfg.wing&&cfg.wing!='stock'?cfg.wing:c.wing||'none',hatch=q.z[0]<.06&&q.z[1]<.26;
  if(kind!='none'){
    const zt=-hL+(hatch?q.z[1]*L-.03:.1),yt=hatch?H-.03:topAt(zt,0),span=hatch?wb(zb)*q.gt*.98:sideX(zt,sh(zt))*.9;
    if(kind=='lip'||kind=='duck'){const r=kind=='duck'?.12:.055,b=kind=='duck'?.15:.1;
      add(kind=='lip'?'black':'paint',line(-1,1,24).map(u=>{const x=u*span,y=hatch?yt-Math.abs(u)**4*.05:topAt(zt,x),k=1-Math.abs(u)**6*.6,p=hatch?[x,0,-zt]:warp(x,y,zt),z=p[2];return [[x,y-.02,z-.12],[x,y+r*.35*k,z],[x,y+r*k,z+b*.8],[x,y+r*k-.018,z+b*.8+.005],[x,y-.02,z+b*.3]]}),2);
    }else{
      const h={wing:.26,swan:.34,race:.42}[kind],ch={wing:.26,swan:.34,race:.4}[kind],sp=(hatch?span:W/2)*({wing:.9,swan:.94,race:.97}[kind]),zw=zt-.02+(kind=='race'?-.12:0),yw=yt+h;
      const foil=(y,z,c2,tilt)=>add('carbon',line(-sp,sp,14).map(x=>{const d=kind=='swan'?.03*(x/sp)**2:0;return [[0,0],[.3,.03],[1,.0],[.3,-.018],[0,0]].map(([u,v])=>[x,y+v*1.2-d+u*tilt*-1+.0,-(z+u*c2)])}),2);
      foil(yw,zw-.04,ch,.05);if(kind=='race')foil(yw+.07,zw-.16,.15,.06);
      for(const m of[-1,1]){{const lo=kind=='race'?.13:.075,hi=kind=='race'?.1:.045,n=line(0,1,8);for(const e of[-.007,.007])add('black',n.map(t=>{const z=zw-.05+t*(ch+.05);return [[m*sp+e,yw-lo*(1-.45*t*t),-z],[m*sp+e,yw+hi*(1-.5*t),-z]]}),2)}
        const x=m*sp*.5,ys=hatch?yt:topAt(zt+.12,x)-.02;
        if(kind=='wing')add('carbon',[[[x-.01,ys,-(zt+.2)],[x-.01,ys,-(zt+.02)]],[[x-.01,yw,-(zw+.2)],[x-.01,yw,-(zw+.06)]]],2);
        else add('carbon',line(0,1,8).map(t=>{const y=ys+(yw+.05-ys)*Math.sin(t*Math.PI*.62)/Math.sin(.62*Math.PI)*(t<1?1:1),z=zt+.3-t*.34;return [[x,Math.min(y,yw+.05),-(z+.08)],[x,Math.min(y,yw+.05)-.0,-(z-.03)]]}),2)}
    }
  }
  /* a shark fin running from the roof to the tail, level with the roof */
  if(c.fin)for(const e of[-.011,.011])add('paint',line(0,1,14).map(t=>{const z=(zb+.12)*(1-t)+(-hL+.1)*t,low=Math.max(roof(z),deck(z))-.03,top=H-.02+.05*Math.sin(Math.PI*Math.min(1,t*1.6))-.1*t*t;return [[e,Math.min(low,top),-z],[e*.4,Math.max(low,top),-z]]}),2);
  if(c.rack){for(const m of[-1,1])box('dark',m*.62-.025,m*.62+.025,H+.03,H+.075,za+.2,zc-.05);for(let k=0;k<5;k++)box('dark',-.62,.62,H+.035,H+.06,za+.3+k*.55,za+.34+k*.55);box('black',-.5,.5,H+.06,H+.14,zc-.16,zc-.08);for(let k=0;k<4;k++)box('head',-.44+k*.23,-.25+k*.23,H+.075,H+.13,zc-.079,zc-.074)}
  if(c.spare){const y=.98,z=-hL;add('tyre',line(0,Math.PI*2,28).map(a=>[[.15,.0],[.37,.0],[.4,.05],[.4,.2],[.36,.24],[.24,.24]].map(([r,d])=>[Math.cos(a)*r,y+Math.sin(a)*r,-(z-d)])),2);add('rim',line(0,Math.PI*2,28).map(a=>[[.24,.235],[.2,.2],[.001,.21]].map(([r,d])=>[Math.cos(a)*r,y+Math.sin(a)*r,-(z-d)])),2)}

  /* ---- stripes and race number ---- */
  const st=cfg.stripe||'none';
  if(st=='twin'||st=='center'){
    for(const [x,w] of st=='twin'?[[-.17,.2],[.17,.2]]:[[0,.42]]){
      const strip=(a,b,o)=>patch('stripe',S.top,(i,j)=>[x-w/2+w*j,a+(b-a)*i],26,4,o);
      strip(zd+.02,hL-.03,.0045);if(za>-hL+.15)strip(-hL+.03,za+.03,.0045);
      if(!q.open){const k=wb(zm)*q.gt;patch('stripe',(z,s)=>G(z,s),(i,j)=>[zb+(zc-zb)*i,1+(x-w/2+w*j)/k*.36],12,4,.013)}
      if(!c.prize&&!openings.some(o=>o.ch=='rear'&&inPoly(o.poly,x,sh(-hL)-.12)))patch('stripe',S.rear,(i,j)=>[x-w/2+w*i,yb(-hL)+.3+(sh(-hL)-yb(-hL)-.3)*j],4,8,.004);
    }
  }
  if(st=='side')for(const m of[-1,1]){const f=S.side(m);ribbon('stripe',f,.1,[[zR+AR+.02,yb(0)+.17],[zF-AF-.02,yb(0)+.17]],.0045);ribbon('stripe',f,.022,[[zR+AR+.02,yb(0)+.26],[zF-AF-.02,yb(0)+.26]],.0045)}
  if(st=='number'){for(const m of[-1,1]){const f=S.side(m),z=(c.door[0][0]+c.door[c.door.length-1][1])/2-.05,y=(yb(z)+sh(z))/2+.05,r=Math.min(.23,(sh(z)-yb(z))*.42);
      patch('number',f,(i,j)=>[z+(m>0?-1:1)*(i*2-1)*-r,y+r-2*r*j],8,8,.007)}
    patch('number',S.top,(i,j)=>[(1-i*2)*.26,zd+.3+j*.52],8,8,.007)}

  /* ---- wheels ---- */
  for(const [z,r] of AXLES)for(const m of[-1,1])buildWheel(add,c,cfg,m,m*(wheelX[z]-c.tw/2),z,r);
  return {R,RF,zF,zR,wheelX,wx:wheelX[zR]};
}

const RIMS=[['Five spoke',0],['Ten spoke',1200],['Twin five',2000],['Split mesh',3500],['Turbine',5000],['Aero disc',6500],['Steel six',1000]];
function buildWheel(add,c,cfg,m,x0,z0,R){
  const {tw}=c,style=cfg.rim??c.rims,r=R*(c.clad>1?.62:.77),out=tw/2,P2=Math.PI*2,N=36;
  const at=(x,rad,a)=>[x0+m*x,R+Math.sin(a)*rad,-(z0)+Math.cos(a)*rad];
  const ring=(mat,prof,n=N)=>add(mat,Array.from({length:n+1},(_,i)=>prof.map(([x,q])=>at(x,q,i/n*P2))),9);
  ring('tyre',[[-out,r],[-out,R-.04],[-out+.035,R],[-out*.36,R],[-out*.33,R-.012],[-out*.27,R-.012],[-out*.24,R],[out*.24,R],[out*.27,R-.012],[out*.33,R-.012],[out*.36,R],[out-.035,R],[out,R-.045],[out-.004,r]]);
  ring('wall',[[out+.0015,R-.05],[out+.0025,R-.056],[out+.001,R-.066]]);
  if(c.clad>1)for(let i=0;i<22;i++){const a=i/22*P2;add('tyre',[[at(-out+.02,R+.012,a),at(out-.02,R+.012,a)],[at(-out+.02,R+.012,a+.14),at(out-.02,R+.012,a+.14)]],9)}
  ring('dark',[[out-.012,r*.98],[-out+.02,r*.95],[-out+.02,.02]]);
  ring('rim',[[out-.004,r],[out+.004,r*.975],[out-.004,r*.93],[out-.03,r*.91]]);
  ring('disc',[[out-.1,r*.72],[out-.1,r*.3]],28);
  {const g=[];for(let i=0;i<=8;i++){const a=(m>0?.25:.25)+i/8*.85;g.push([[out-.06,r*.5],[out-.055,r*.62],[out-.06,r*.8]].map(([x,q])=>at(x,q,a)))}add('cal',g,9)}
  const spoke=(a0,a1,r0,r1,w0,w1,d0=out-.045,d1=out-.006,mat='rim')=>{const n=4,top=[],l=[],q=[];
    for(let i=0;i<=n;i++){const t=i/n,a=a0+(a1-a0)*t,rad=r0+(r1-r0)*t,w=(w0+(w1-w0)*t)/2,x=d0+(d1-d0)*t**1.5,da=Math.atan(w/rad);
      const A=at(x,rad,a-da),B=at(x+.006,rad,a),C=at(x,rad,a+da),D=at(x-.035,rad,a-da),E=at(x-.035,rad,a+da);top.push([A,B,C]);l.push([D,A]);q.push([C,E])}
    add(mat,top,9);add(mat,l,9);add(mat,q,9)};
  const a0=r*.16,a1=r*.94,k=r/.27;
  if(style==0)for(let i=0;i<5;i++)spoke(i/5*P2,i/5*P2,a0,a1,.085*k,.065*k);
  if(style==1)for(let i=0;i<10;i++)spoke(i/10*P2,i/10*P2,a0,a1,.03*k,.028*k);
  if(style==2)for(let i=0;i<5;i++)for(const s of[-1,1])spoke(i/5*P2+s*.12,i/5*P2+s*.24,a0,a1,.034*k,.03*k);
  if(style==3)for(let i=0;i<10;i++){const a=i/10*P2;spoke(a,a,a0,r*.55,.026*k,.03*k,out-.045,out-.03);for(const s of[-1,1])spoke(a,a+s*.27,r*.53,a1,.024*k,.022*k,out-.03,out-.006)}
  if(style==4)for(let i=0;i<9;i++)spoke(i/9*P2,i/9*P2+m*.42,a0,a1,.03*k,.085*k);
  if(style==5){ring('rim',[[out-.012,r*.93],[out-.004,r*.74],[out-.014,r*.62]]);for(let i=0;i<6;i++)spoke(i/6*P2,i/6*P2+m*.12,a0,r*.66,.09*k,.13*k,out-.03,out-.012);for(let i=0;i<12;i++)spoke(i/12*P2,i/12*P2,r*.76,r*.9,.012*k,.012*k,out+.004,out+.004,'dark')}
  if(style==6)for(let i=0;i<6;i++)spoke(i/6*P2,i/6*P2,a0,a1,.1*k,.05*k,out-.07,out-.03);
  ring('rim',[[out-.03,r*.24],[out-.018,r*.2],[out-.016,r*.1]],18);ring('black',[[out-.012,r*.1],[out-.011,.002]],14);
  for(let i=0;i<5;i++){const a=(i+.5)/5*P2,q=r*.165;add('nut',Array.from({length:7},(_,k)=>[at(out-.0135,q+Math.cos(k/6*P2)*r*.026,a+Math.sin(k/6*P2)*.15),at(out-.012,q,a)]),9)}
}

/* ---------- Light version for traffic: a short list of flat panels, ready to be drawn in 2D ----------
   turn 0: seen from behind, 180: coming towards you, 90: parked across the road */
const lowCache={};
function lowCar(id,turn=0){
  const key=id+turn;if(lowCache[key])return lowCache[key];
  const c={...CAR[id],...CAR[id].was},faces=[],L=c.L,deep=turn==90?c.W:L,sun=unit([-.45,.8,.35]),spin=turn==180?p=>[-p[0],p[1],-p[2]]:turn==90?p=>[p[2],p[1],-p[0]]:p=>p;
  const add=(mat,g0,layer)=>{const g=turn?g0.map(r=>r.map(spin)):g0;for(let i=0;i<g.length-1;i++)for(let j=0;j<g[0].length-1;j++){
    let v=[g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]];const m=[0,1,2].map(k=>(v[0][k]+v[1][k]+v[2][k]+v[3][k])/4),along=L/2-(turn==180?-m[2]:turn==90?m[0]:m[2]);
    let n=cross(sub(v[2],v[0]),sub(v[3],v[1]));const len=Math.hypot(...n);if(len<1e-5)continue;n=n.map(q=>q/len);
    if(n[0]*m[0]*(turn==90?.4:1)+n[1]*(m[1]-.2)+n[2]*m[2]*(turn==90?1:.4)<0){n=n.map(q=>-q);v.reverse()}
    if(n[2]<-.72||n[1]<-.5)continue;                       /* never seen from this side and above */
    faces.push({mat,a:len/2,k:.62+.5*Math.max(0,n[0]*sun[0]+n[1]*sun[1]+n[2]*sun[2]),v:v.map(p=>[p[0],p[1],deep/2-p[2]]),d:deep/2-m[2]-layer*.35,mid:along>L*.3&&along<L*.7});
  }};
  const info=buildCar(c,{},add,turn==180?-1:0),a=info.zR+L/2,b=info.zF+L/2;
  faces.sort((p,q)=>q.d-p.d);
  return lowCache[key]={faces,wx:info.wx,L:deep,W:turn==90?L:c.W,H:c.H,tw:c.tw,turn,zr:turn==180?L-b:a,zf:turn==180?L-a:b,rr:turn==180?info.RF:c.R,rf:turn==180?c.R:info.RF};
}
