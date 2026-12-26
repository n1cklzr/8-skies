/* THE STORY: twenty-four short chapters through all eight skies. Somebody wants to close the road, and only a torn old paper can stop him.
   Every chapter begins and ends with a few words from the people you meet on the way. */
'use strict';
const PEOPLE={
  mira:['Mira','Mechanic','#e2574c'],gus:['Uncle Gus','Courier','#d9962b'],rico:['Rico','Racer','#2f6fb5'],baron:['Baron Nox','Owner of far too much','#5a3d86'],
  olga:['Granny Olga','Ice driver','#1f4f7d'],dune:['Lady Dune','Queen of the sand','#e3b062'],volt:['Police radio','','#1f5fbf'],boss:['','','#3a3f47']
};
/* k: what kind of drive. f: how much of your car's own speed you need, so a better car never makes a chapter impossible or empty */
const TALES=[
  {w:COAST,lvl:1,name:'A quick delivery',k:'km',ic:'goal',dist:1500,f:.735,goal:'Bring the letter in time',
   talk:[['gus','You there, with the fast car! I have a letter for the bridge, and my knees are older than the road.'],['mira','Say yes. Gus pays in coins and in sandwiches.']],end:[['gus','On time! The last driver came a week late. And wet.'],['mira','I am Mira. I fix cars. The way you brake, we will see a lot of each other.']]},
  {w:COAST,lvl:1,name:'Scare the mechanic',k:'stunt',ic:'close',ev:['close','razor','truck','needle'],n:4,time:55,what:'close passes',goal:'4 close passes in 55 seconds',
   talk:[['mira','Before I tune your car I want to see how you drive.'],['mira','Pass them close. So close that I have to look away.']],end:[['mira','I looked away twice. Good.'],['mira','That letter is for whoever drives best around here. So open it.']]},
  {w:COAST,lvl:2,name:'The boy with the hair',k:'race',ic:'rival',dist:2200,foe:{name:'Rico',car:'nami',paint:'#f0a51e',speed:49,style:'start',lg:0},goal:'Beat Rico to the finish',
   talk:[['rico','So you are the new one. Nice car. Did it come free with a pizza?'],['mira','Rico, be nice.'],['rico','I will be nice at the finish line. When you get there.']],end:[['rico','My tyres were cold. And the sun. And… fine. You won.'],['mira','Listen, the letter: "The Baron wants my road. I tore the deed into eight pieces, one for every sky. Find them before he does."']],piece:1},
  {w:BRIDGE,lvl:3,name:'A toll on the sunrise',k:'follow',ic:'eye',dist:2000,foe:{name:'Black car',car:'konsul',paint:'#17181d'},goal:'Follow the black car. Not too close, not too far',
   talk:[['baron','Good evening. I am Baron Nox, and this is my road now. From tomorrow you pay for every sunrise.'],['mira','It is not his while nobody finds the deed. That black car works for him. Follow it, and do not get seen.']],end:[['mira','It stopped at the toll house. And look what fell out of its boot: an old piece of paper.']],piece:2},
  {w:BRIDGE,lvl:4,name:'Storm warning',k:'wild',ic:'wind',wild:['gale'],dist:1900,f:.70,goal:'Cross the bridge in the storm, in time',
   talk:[['gus','They are closing the bridge. Wind! If you do not cross now, you swim.'],['mira','Lean against it. And stay away from the trucks.']],end:[['gus','You still have both mirrors! I had a bet on that. I lost.']]},
  {w:BRIDGE,lvl:5,name:'Blue lights',k:'escape',ic:'cop',star:2,goal:'Get away from the police',
   talk:[['baron','Officer? That car over there has stolen my paper.'],['rico','He has the police in his pocket! Drive! I will explain later why I am on your side now.']],end:[['rico','You lost them. All right, I am with you. Because of the road. Not because you are cool.'],['rico','A bit because you are cool.']]},
  {w:HARBOUR,lvl:6,name:'Rain and boxes',k:'collect',ic:'pack',n:8,time:62,goal:'Pick up 8 boxes in 62 seconds',
   talk:[['gus','My boxes! They fell off the truck, all over the harbour road.'],['mira','One of them has an eight painted on it. Get them all, just to be sure.']],end:[['gus','Socks, socks, soup, socks… and a piece of paper. Who posts a piece of paper?']],piece:3},
  {w:HARBOUR,lvl:7,name:'Do not brake',k:'bomb',ic:'bomb',dist:2500,goal:'Stay above the speed until you are through',
   talk:[['mira','Do. Not. Brake. Something is ticking under your car, and it does not like slow drivers.'],['baron','A small present. Enjoy the traffic.']],end:[['mira','Got it. It was an alarm clock and a firework.'],['mira','The Baron is mean. He is not clever.']]},
  {w:HARBOUR,lvl:8,name:'Big Berta',k:'truck',ic:'barrel',boss:'berta',goal:'Burst 4 of her tyres',
   talk:[['boss','Honey, the Baron pays me by the barrel. Better move over.','Big Berta'],['mira','Wait until her tyres glow. Then lean on them.']],end:[['boss','Four tyres! Do you know what those cost?','Big Berta'],['boss','Forget him. He never paid for the last ones either. Good luck, honey.','Big Berta']]},
  {w:CITY,lvl:9,name:'Night shift',k:'stunt',ic:'razor',ev:['razor','needle','gap'],n:4,time:60,what:'razor passes or gaps',goal:'4 razor passes or gaps in 60 seconds',
   talk:[['rico','My friends in the city know where the next piece is. But they only talk to people who drive like they have no insurance.'],['mira','I do not like your friends.']],end:[['rico','They clapped! They never clap. The piece is with a courier. On a motorbike. A very fast one.']]},
  {w:CITY,lvl:10,name:'The courier',k:'catch',ic:'head',foe:{name:'Courier',car:'moto',paint:'#17181d'},n:3,time:80,goal:'Catch the courier: touch the bike 3 times',
   talk:[['mira','That bike… it is a Viper RR. There are only two of them in the world.'],['rico','Stop dreaming and catch it! Three little taps, and he hands over the paper.']],end:[['mira','Half of the pieces. And he left the bike where it was and ran.'],['rico','Is she… is she talking to the bike?']],piece:4},
  {w:CITY,lvl:11,name:'Lights out',k:'wild',ic:'dark',wild:['dark'],dist:2300,star:2,f:.66,goal:'Leave the dark city in time, with the police behind you',
   talk:[['baron','If I cannot have the road, nobody will see it. Turn off the city.'],['mira','No street lamps, no signs. Follow the lights of the others. And that siren behind you is not for somebody else.']],end:[['rico','I drove the whole way with a torch on my helmet. Nobody saw it. Because it was dark.']]},
  {w:DESERT,lvl:12,name:'Sand in the soup',k:'wild',ic:'wind',wild:['sand'],dist:2400,f:.715,goal:'Through the sandstorm in time',
   talk:[['gus','I have a customer in the desert. She lives behind the storm. She always lives behind the storm.'],['mira','You will not see the cars before they see you. Eyes open.']],end:[['dune','You came through my storm. For soup. I like you.'],['dune','I have what you are looking for. But nothing is free in the sand.']]},
  {w:DESERT,lvl:13,name:'The glass lamp',k:'km',ic:'daily',dist:2200,lives:1,goal:'2.2 km without a single crash',
   talk:[['dune','Bring this lamp to my sister. It is glass, and older than your country.'],['gus','I have packed it in socks.']],end:[['dune','Not one scratch. My sister says you may race me now. It is an honour. Try to look honoured.']]},
  {w:DESERT,lvl:14,name:'Queen of the sand',k:'race',ic:'rival',dist:3000,foe:{name:'Lady Dune',car:'mesa',paint:'#c9782c',speed:75,style:'end',lg:2},goal:'Beat Lady Dune to the finish',
   talk:[['dune','I start slowly. I always start slowly. People relax, and that is their mistake.']],end:[['dune','Well. The sand will talk about this for a week.'],['dune','Here is your piece. The Baron offered me a palace for it. I already have three.']],piece:5},
  {w:SNOW,lvl:15,name:'Eighty-two',k:'race',ic:'rival',dist:3000,foe:{name:'Granny Olga',car:'fjell',paint:'#4a8fd0',speed:80,style:'nos',lg:2},goal:'Beat Granny Olga to the finish',
   talk:[['olga','I am eighty-two.'],['rico','You look much younger!'],['olga','I meant metres per second. That is how fast I drive. Move.']],end:[['olga','Hah! Nobody has beaten me since the lake froze. Come in, there is cake.'],['olga','Your paper is up in the hut on the mountain. Mind the snow. It has been very… sleepy lately.']]},
  {w:SNOW,lvl:16,name:'The sleepy snow',k:'wild',ic:'slide',wild:['slide'],dist:2300,f:.70,goal:'Outrun the avalanche and reach the hut in time',
   talk:[['mira','Whatever you do, do not use the horn.'],['rico','What does this button do?'],['mira','RICO!']],end:[['rico','I said sorry.'],['mira','You said it on the radio. Very loudly. In the mountains.']],piece:6},
  {w:SNOW,lvl:17,name:'Frostbite',k:'truck',ic:'snow',boss:'frost',goal:'Burst 5 of its tyres',
   talk:[['boss','The Baron says stop you. So I bring ice. Much ice.','Frostbite'],['olga','I taught that boy to drive. Badly, it seems. Off you go.']],end:[['boss','Granny is watching? Oh no. Tell her I said hello. Tell her I am sorry.','Frostbite']]},
  {w:JUNGLE,lvl:18,name:'Something in the trees',k:'wild',ic:'tree',wild:['trees'],dist:2500,f:.73,goal:'Get past the falling trees in time',
   talk:[['gus','There is a post office in the jungle. Nobody has seen it, but the letters come back answered.'],['mira','And somebody is cutting down trees along the road. Right now. While we talk.']],end:[['gus','There it is! Closed on Fridays. What is today?'],['mira','Friday.']]},
  {w:JUNGLE,lvl:19,name:'Timber Tom',k:'truck',ic:'log',boss:'timber',goal:'Burst 5 of his tyres',
   talk:[['boss','The post office? I am going to build a toll gate out of it.','Timber Tom'],['gus','That is a historic letter box! Stop him!']],end:[['boss','All right, all right! It is a nice letter box.','Timber Tom'],['gus','And inside: piece number seven. It had a stamp on it. The wrong stamp, but still.']],piece:7},
  {w:JUNGLE,lvl:20,name:'Everybody at once',k:'escape',ic:'cop',star:3,goal:'Get away from wanted level 3',
   talk:[['baron','Seven pieces? Send everyone. The dogs too.'],['rico','He does not have dogs.'],['baron','Then buy some!']],end:[['volt','All units, go home. We have looked at the papers. The Baron never bought anything.'],['rico','Did we just win against the police by reading?']]},
  {w:CANYON,lvl:21,name:'The last piece',k:'wild',ic:'rock',wild:['rocks'],dist:2600,f:.745,goal:'Through the falling rocks in time',
   talk:[['mira','The last piece is where the road was first built, at the end of the canyon.'],['baron','I know. I have brought explosives.']],end:[['mira','Eight. We have eight. Wait, there is something written across all of them…'],['rico','There is a very big truck behind you.']],piece:8},
  {w:CANYON,lvl:22,name:'Doctor Diesel',k:'truck',ic:'fire',boss:'diesel',goal:'Burst 6 of his tyres',
   talk:[['boss','The doctor will see you now. This will hurt.','Doctor Diesel'],['mira','Burning tyres. He throws burning tyres. Who does that?']],end:[['boss','I… need a doctor.','Doctor Diesel'],['mira','Only one left now.']]},
  {w:CANYON,lvl:24,name:'For the road',k:'race',ic:'rival',dist:5000,foe:{name:'Baron Nox',car:'lm1',paint:'#1b1426',speed:100,style:'nos',lg:3},goal:'Beat the Baron over 5 km',
   talk:[['baron','Enough. One race. If I win, you give me the paper, and I close the road for good.'],['mira','And if you lose?'],['baron','I never lose. I own the finish line.']],
   end:[['baron','Impossible. I paid for that finish line!'],['mira','Now listen. Eight pieces, eight skies, and this is what it says: "This road belongs to everybody who drives it."'],['gus','That is worth a sandwich.'],['rico','So… who gets the bike?'],['mira','The other Viper RR was my father\'s. It has waited long enough. Take it. And brake a little earlier.']]}
];
TALES.forEach((t,i)=>{t.i=i;t.coins=round(300*1.16**i/50)*50;t.act=floor(i/3)});
const Story=(()=>{
  let at=null,box=null,shownT=-1,news=null,base=null;
  const done=()=>Math.min(TALES.length,Save.st.story||0),stars=i=>Save.rec['s'+i]||0,lock=t=>t.i>done()?'Finish the chapter before':level()<t.lvl?`Level ${t.lvl}`:'',now=()=>TALES[Math.min(done(),TALES.length-1)],shown=()=>at??now();
  const pieces=()=>TALES.filter(t=>t.piece&&t.i<done()).length;

  /* ================= FACES ================= */
  function face(id,name){
    const c=PEOPLE[id][2],skin={mira:'#c98a62',gus:'#e8b896',rico:'#f0c39c',baron:'#e9d3c4',olga:'#f0cbb2',dune:'#a8693f'}[id],eyes=(x1,x2,y,r=3.4)=>`<g fill="#1a1c22"><circle cx="${x1}" cy="${y}" r="${r}"/><circle cx="${x2}" cy="${y}" r="${r}"/></g><g fill="#fff"><circle cx="${x1+1.2}" cy="${y-1.2}" r="1.1"/><circle cx="${x2+1.2}" cy="${y-1.2}" r="1.1"/></g>`;
    const head=(d='M36 52C36 30 46 22 60 22S84 30 84 52C84 74 74 88 60 88S36 74 36 52z')=>`<path d="M49 78H71V104H49z" fill="${skin}"/><path d="M49 84Q60 97 71 84V94Q60 101 49 94z" fill="#0002"/><path d="${d}" fill="${skin}"/>`,ears=`<circle cx="36" cy="57" r="6.500" fill="${skin}"/><circle cx="84" cy="57" r="6.500" fill="${skin}"/>`,nose=`<path d="M60 56Q65 64 59 66" fill="none" stroke="#0003" stroke-width="2.600" stroke-linecap="round"/>`,smile=(d,w=3)=>`<path d="${d}" fill="none" stroke="#7a2f2a" stroke-width="${w}" stroke-linecap="round"/>`,brow=(a,col,w=3.6)=>`<path d="${a}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
    const art={
      mira:()=>`<path d="M30 60C22 40 30 12 60 12S98 40 90 60C98 74 92 88 84 92H36C28 88 22 74 30 60z" fill="#2b1c1a"/><path d="M12 130C14 106 32 99 49 97L60 106L71 97C88 99 106 106 108 130z" fill="#f3ead8"/><path d="M36 99H45V130H36zM75 99H84V130H75zM36 116H84V130H36z" fill="#2f6fb5"/><circle cx="40.500" cy="118" r="2.600" fill="#ffcb05"/><circle cx="79.500" cy="118" r="2.600" fill="#ffcb05"/>${head()}${ears}<path d="M33 46C33 24 46 15 60 15S87 24 87 46Q60 34 33 46z" fill="#e2574c"/><path d="M86 38L101 30L98 42L104 50L88 46z" fill="#c8443a"/><g fill="#fff"><circle cx="46" cy="32" r="2.300"/><circle cx="60" cy="27" r="2.300"/><circle cx="74" cy="32" r="2.300"/><circle cx="53" cy="37" r="1.800"/><circle cx="67" cy="37" r="1.800"/></g><path d="M36 48Q34 62 39 70Q30 66 30 54zM84 48Q86 62 81 70Q90 66 90 54z" fill="#2b1c1a"/>${eyes(50,70,55)}${brow('M44 48Q50 45 55 48M65 48Q70 45 76 48','#2b1c1a',3)}${nose}${smile('M51 73Q61 81 71 71')}<path d="M73 62l8-3M74 66l6 0" stroke="#3a2a28" stroke-width="2.600" stroke-linecap="round" opacity=".55"/>`,
      gus:()=>`<path d="M10 130C12 104 32 98 49 96L60 104L71 96C88 98 108 104 110 130z" fill="#2f7d8f"/><path d="M49 96L60 110L71 96L74 104L60 120L46 104z" fill="#f3ead8"/><path d="M28 104L74 130H60L22 108z" fill="#8a5a34"/>${head('M34 52C34 30 46 22 60 22S86 30 86 52C86 78 76 90 60 90S34 78 34 52z')}${ears}<path d="M34 60C30 52 32 44 36 42L38 60zM86 60C90 52 88 44 84 42L82 60z" fill="#d9dcdf"/><path d="M30 40C30 18 44 10 60 10S90 18 90 40z" fill="#245f6e"/><path d="M26 40Q60 28 94 40Q92 47 84 46Q60 38 36 46Q28 47 26 40z" fill="#17434e"/><circle cx="60" cy="24" r="7" fill="#ffcb05"/><path d="M57 21h6v2h-4v1h4v5h-6v-2h4v-1h-4z" fill="#17434e"/>${eyes(50,70,56,3)}${brow('M43 50Q50 46 56 50M64 50Q70 46 77 50','#d9dcdf',4.4)}<path d="M53 60Q60 56 67 60Q69 68 60 69Q51 68 53 60z" fill="#d99a78"/><path d="M60 69C52 66 42 68 38 78C46 80 54 79 60 75C66 79 74 80 82 78C78 68 68 66 60 69z" fill="#eceff1"/><path d="M54 82Q60 85 66 82" stroke="#7a2f2a" stroke-width="2.600" fill="none" stroke-linecap="round"/>`,
      rico:()=>`<path d="M12 130C14 106 32 99 49 97L60 104L71 97C88 99 106 106 108 130z" fill="#22252c"/><path d="M12 130C14 106 32 99 40 98L52 130zM108 130C106 106 88 99 80 98L68 130z" fill="#f0a51e"/><path d="M46 97L60 112L74 97L70 93H50z" fill="#fff"/>${head()}${ears}<path d="M34 48L28 34L38 36L34 20L47 27L50 10L60 22L70 8L74 25L88 18L83 34L93 36L86 48Q78 36 60 37T34 48z" fill="#ffd23c"/><path d="M34 48L31 40L41 42L44 33L54 38L60 31L66 38L77 32L79 41L89 41L86 48Q78 38 60 39T34 48z" fill="#e3a51c"/>${eyes(50,70,56)}${brow('M43 49L55 47M65 45Q71 42 77 47','#a8741a')}${nose}${smile('M52 74Q64 80 72 69')}<path d="M37 65h9v5h-9z" fill="#f6e3c8" transform="rotate(-14 41 67)"/>`,
      baron:()=>`<path d="M8 130C10 104 32 97 49 95L60 108L71 95C88 97 110 104 112 130z" fill="#241b33"/><path d="M49 95L60 126L71 95L66 92H54z" fill="#f5f1ea"/><path d="M57 103h6l3 20l-6 6l-6-6z" fill="#8f1d3a"/><path d="M46 95L36 104L54 130H60zM74 95L84 104L66 130H60z" fill="#3a2c52"/>${head('M37 50C37 30 47 22 60 22S83 30 83 50C83 70 73 92 60 92S37 70 37 50z')}${ears}<path d="M34 54C28 30 42 14 62 14S92 30 86 54L82 44Q80 34 62 33Q44 33 38 44z" fill="#cfd3da"/><path d="M40 30Q58 18 82 30" stroke="#a9afb9" stroke-width="2.600" fill="none"/><path d="M39 50H57V56Q57 65 48 65T39 56zM63 50H81V56Q81 65 72 65T63 56z" fill="#15161b"/><path d="M56 52H64" stroke="#15161b" stroke-width="3"/><path d="M42 52L48 52L44 60zM66 52L72 52L68 60z" fill="#fff4"/>${brow('M40 46L55 48M65 48L80 44','#aeb4be',3.600)}<path d="M60 58Q66 68 58 69" fill="none" stroke="#0003" stroke-width="2.600" stroke-linecap="round"/><path d="M60 74Q52 70 46 75Q53 78 60 76Q67 78 74 75Q68 70 60 74z" fill="#cfd3da"/><path d="M53 81Q62 83 69 79" stroke="#7a2f2a" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M60 92L56 86H64z" fill="#cfd3da"/>`,
      olga:()=>`<path d="M10 130C12 104 32 98 49 96H71C88 98 108 104 110 130z" fill="#4a8fd0"/><path d="M38 96Q60 112 82 96L86 106Q60 124 34 106z" fill="#fff"/><path d="M40 101l4 6M50 105l3 6M60 107v6M70 105l-3 6M80 101l-4 6" stroke="#d7e3ee" stroke-width="2.600"/>${head('M35 54C35 32 46 24 60 24S85 32 85 54C85 76 75 89 60 89S35 76 35 54z')}<path d="M33 60C26 34 40 16 60 16S94 34 87 60C84 48 80 42 72 40Q56 46 44 40C38 44 35 50 33 60z" fill="#eef1f4"/><circle cx="60" cy="12" r="10" fill="#eef1f4"/><path d="M52 12a8 8 0 0 1 16 0" fill="none" stroke="#cdd5dc" stroke-width="2.400"/><path d="M30 38Q60 24 90 38L89 46Q60 32 31 46z" fill="#5b3a28"/><rect x="37" y="28" width="21" height="15" rx="7" fill="#ffcb05" stroke="#5b3a28" stroke-width="3"/><rect x="62" y="28" width="21" height="15" rx="7" fill="#ffcb05" stroke="#5b3a28" stroke-width="3"/><path d="M42 32l6 0M67 32l6 0" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>${eyes(50,70,58,3)}${brow('M44 52Q50 49 55 52M65 52Q70 49 76 52','#cdd5dc',3)}${nose}<circle cx="44" cy="68" r="5" fill="#f0a08c" opacity=".7"/><circle cx="76" cy="68" r="5" fill="#f0a08c" opacity=".7"/>${smile('M51 74Q60 82 69 74')}<path d="M40 62l-4 2M41 65l-4 3M80 62l4 2M79 65l4 3" stroke="#0002" stroke-width="1.800" stroke-linecap="round"/>`,
      dune:()=>`<path d="M8 130C8 96 20 20 60 14C100 20 112 96 112 130z" fill="#c9782c"/><path d="M24 130C22 92 34 40 60 34C86 40 98 92 96 130z" fill="#9c5519"/><path d="M34 130C34 110 44 100 60 100S86 110 86 130z" fill="#f2d7a6"/>${head('M38 54C38 36 47 30 60 30S82 36 82 54C82 74 73 88 60 88S38 74 38 54z')}<path d="M34 62C30 40 42 26 60 24S90 40 86 62C84 46 76 38 60 37S36 46 34 62z" fill="#e39a45"/><path d="M36 49Q60 36 84 49L83 43Q60 30 37 43z" fill="#ffcb05"/><path d="M60 34l5 6l-5 7l-5-7z" fill="#2fb7a5"/><g fill="#1a1c22"><path d="M42 56Q50 50 57 57Q50 61 42 56z"/><path d="M78 56Q70 50 63 57Q70 61 78 56z"/></g><circle cx="51" cy="55.500" r="1.300" fill="#fff"/><circle cx="71" cy="55.500" r="1.300" fill="#fff"/>${brow('M42 50Q49 46 56 50M64 50Q71 46 78 50','#3a2214',3)}${nose}<path d="M53 75Q57 72 60 74Q63 72 67 75Q60 81 53 75z" fill="#9c3a34"/><circle cx="37" cy="72" r="3.600" fill="#ffcb05"/><circle cx="83" cy="72" r="3.600" fill="#ffcb05"/>`,
      volt:()=>`<rect x="18" y="30" width="84" height="74" rx="12" fill="#14171c"/><rect x="24" y="36" width="72" height="62" rx="8" fill="#22262e"/><circle cx="46" cy="66" r="17" fill="#14171c"/><g stroke="#8d949c" stroke-width="3">${[-10,-3,4,11].map(y=>`<path d="M${46-Math.sqrt(196-y*y)} ${66+y}H${46+Math.sqrt(196-y*y)}"/>`).join('')}</g><path d="M92 32V10" stroke="#8d949c" stroke-width="4" stroke-linecap="round"/><circle cx="82" cy="50" r="5" fill="#ff3b30"/><circle cx="82" cy="66" r="5" fill="#3d7bff"/><rect x="72" y="78" width="20" height="8" rx="4" fill="#8d949c"/>`,
      boss:()=>{const q=RIGS.find(r=>r.name==name)||RIGS[0];return `<path d="M14 118V40Q14 26 28 26H92Q106 26 106 40V118z" fill="${q.c}"/><path d="M24 36H96V66H24z" fill="#1b2430"/><path d="M58 36h4v30h-4z" fill="${q.c}"/><path d="M28 40L44 40L32 62H28zM66 40H78L68 58z" fill="#fff2"/><rect x="34" y="74" width="52" height="34" rx="4" fill="#d3d8dd"/><g fill="#22262e">${[0,1,2,3,4,5].map(i=>`<rect x="${39+i*7.4}" y="78" width="4" height="26"/>`).join('')}</g><circle cx="24" cy="92" r="7" fill="#fff6d6" stroke="#d3d8dd" stroke-width="3"/><circle cx="96" cy="92" r="7" fill="#fff6d6" stroke="#d3d8dd" stroke-width="3"/><path d="M8 110H112V122H8z" fill="#d3d8dd"/><path d="M6 30V66M114 30V66" stroke="#d3d8dd" stroke-width="7" stroke-linecap="round"/><g fill="#ffb428"><circle cx="36" cy="22" r="4"/><circle cx="60" cy="20" r="4"/><circle cx="84" cy="22" r="4"/></g>`}
    }[id]();
    return svg(`<rect width="120" height="130" fill="${c}"/><path d="M0 0H120V130H0z" fill="url(#none)"/><g stroke="#ffffff1c" stroke-width="9">${[0,1,2,3,4].map(i=>`<path d="M${-20+i*36} 140L${40+i*36} -10"/>`).join('')}</g>${art}`,'0 0 120 130');
  }
  /* people talk one after the other; a tap goes on */
  function speak(lines,then){
    let i=-1;const root=h('div',{id:'tale',role:'dialog','aria-label':'Story'}),end=()=>{root.remove();document.removeEventListener('keydown',key,true);then()},key=e=>{if(['Enter',' ','ArrowRight','Escape'].includes(e.key)){e.preventDefault();e.stopPropagation();e.key=='Escape'?end():next()}};
    const next=()=>{Sound.tap();if(++i>=lines.length)return end();const [who,text,name]=lines[i],p=PEOPLE[who],right=who!='mira'&&who!='gus'&&who!='rico';
      root.replaceChildren(h('div',{class:'say'+(right?' right':''),style:`--c:${p[2]}`},h('div',{class:'who'},face(who,name)),h('div',{class:'words'},h('b',{},name||p[0],h('small',{},name?'Boss truck':p[1])),h('p',{},text),h('span',{class:'dots','aria-hidden':'true'},lines.map((_,k)=>h('i',{class:k<=i?'on':''}))))),
        h('div',{class:'talkrow'},i<lines.length-1?h('button',{class:'cta quiet',onclick:e=>{e.stopPropagation();Sound.tap();end()}},'Skip'):null,h('button',{class:'cta',onclick:e=>{e.stopPropagation();next()}},i<lines.length-1?'Next':'Go on')))};
    root.addEventListener('click',next);document.addEventListener('keydown',key,true);document.body.append(root);next();
  }

  /* ================= A CHAPTER ================= */
  const open=t=>speak(t.talk,()=>go2(t)),go2=t=>start(t.k=='truck'?{mode:'truck',boss:t.boss,world:t.w,ch:t.i}:{mode:'story',ch:t.i,world:t.w});
  /* the rules of the chapter that is being driven */
  const rules=()=>{const t=TALES[RUN.ch]||TALES[0];if(base?.t!==t)base={t,...MODES.story,lives:t.lives??(t.k=='race'?0:3),cops:t.star?1:0};return base};
  function begin(){
    const t=TALES[RUN.ch],q=G.tale={t,n:0,clock:t.time||0,sus:0,lost:0,k:t.k,warn:0};RUN.dist=t.dist||0;G.chill=1e9;shownT=-1;
    if(t.f)q.clock=t.dist/(D.top*t.f);
    if(t.dist)overhead(G.z0+line(),'Finish',1);
    if(t.k=='race'){const f=RUN.foe=t.foe,c=CAR[f.car];G.riv={model:f.car,c:f.paint,tag:f.name,x:4.3,tx:4.3,z:G.z,w:c.W,l:c.L,now:0,top:f.speed,think:0,lane:0,style:f.style,gas:0,rest:5};G.x=0;G.nextPow=1e9}
    if(t.k=='follow'||t.k=='catch'){const f=t.foe,c=CAR[f.car];q.car={model:f.car,c:f.paint,tag:f.name,x:0,tx:0,z:G.z+(t.k=='follow'?42:55),w:c.W,l:c.L,now:0,think:0,gas:0,lane:1,draw:c=>drawLow(c,c.model,c.c)}}
    if(t.k=='collect')q.next=G.z+150;if(t.k=='bomb'){q.min=round(D.top*.8*.74*KMH/10)*10;q.arm=5}
    if(t.wild)q.wild=[...t.wild];G.nextWild=1e9;
  }
  const slowDown=(q,dt)=>{const s=Math.ceil(q.clock);q.clock-=dt;if(s!=shownT){shownT=s;if(s<=5&&s>0)Sound.count(false)}if(q.clock<=0){finish('time');return true}};
  function tick(dt){
    const q=G.tale,t=q?.t;if(!q||mode!='play'||G.count>0)return;const c=q.car;
    if(t.star&&!q.hunted&&G.time>1.2){q.hunted=1;G.chill=0;wanted();G.star=t.star;G.heat=t.star+.05;G.copT=.1}
    if(q.wild?.length&&G.time>(q.wait||4.5)&&!Wild.now){const k=q.wild.shift();Wild.begin(k,{done:()=>{q.wait=G.time+3}})}
    if(q.ends){if(G.time>q.ends)win(q);return}
    if((t.time||t.f)&&slowDown(q,dt))return;
    if(t.k=='escape'&&q.hunted&&!G.star){win(q);return}
    if(t.k=='bomb'){
      const v=G.v*KMH;q.arm-=dt;if(q.arm<0){if(v<q.min){q.sus+=dt/3.6;if((q.warn-=dt)<0){q.warn=.45;Sound.count(false)}if(q.sus>=1){burst(G.x,.8,G.z+3,40,'#ff7a2a');Sound.crash();finish('boom');return}}else q.sus=max(0,q.sus-dt*.35)}
    }
    if(t.k=='collect'&&q.next<G.z+310){const l=pick(LANES.filter(x=>x!=q.lane));q.lane=l;things.push({kind:'power',k:'pack',z:q.next,x:l,draw:drawPower});q.next+=clamp(G.v*2.6,95,210)}
    if(c)drive(q,t,c,dt);if(mode!='play')return;
    if(t.dist&&t.k!='race'&&G.z+D.l>=G.z0+line()){if(q.wild&&(q.wild.length||Wild.now))return;finish('won')}
  }
  const win=q=>{if(q.won)return;q.won=1;finish('won')};
  /* the car you follow or chase */
  function drive(q,t,c,dt){
    c.think-=dt;c.gas-=dt;const gap=c.z-G.z-D.l,cruise=D.top*(t.k=='follow'?.62+.09*sin(CLOCK*.55)+.05*sin(CLOCK*1.3):gap>75?.70:gap>30?.86:.93);let cap=G.time<1?G.v+6:cruise+(c.gas>0?16:0);
    if(t.k=='follow'&&gap>120)cap*=.8;
    if(c.think<=0){c.think=.25;let best=c.x,top=-1e9;for(const x of[-4.3,-2.15,0,2.15,4.3]){let room=70;for(const o of cars)if(abs(o.x-x)<(o.w+c.w)/2+.25){const d=o.z-c.z-c.l;if(d>-o.l-c.l&&d<70)room=min(room,max(-20,d))}const s=room-abs(x-c.x)*4-(t.k=='catch'&&gap<14?-abs(x-G.x)*2.4:0);if(s>top){top=s;best=x}}c.tx=best}
    for(const o of cars)if(o.z>c.z&&o.z-c.z-c.l<9&&abs(o.x-c.x)<(o.w+c.w)/2)cap=min(cap,o.now??o.v);
    c.now+=clamp(cap-c.now,-26*dt,24*dt);c.z+=c.now*dt;const was=c.x;c.x+=clamp(c.tx-c.x,-6*dt,6*dt);c.skew=clamp((c.x-was)/max(dt,.004)*.02,-.12,.12);
    q.gap=gap;
    if(t.k=='follow'){
      const near=gap<16,far2=gap>95;if(near)q.sus=min(1,q.sus+dt/2.4);else q.sus=max(0,q.sus-dt*.22);if(far2)q.lost=min(1,q.lost+dt/4);else q.lost=max(0,q.lost-dt*.4);
      if((q.warn-=dt)<0&&(near||far2)){q.warn=2.4;feed(near?'Too close! Brake':'You are losing it!',0,1,1,near?'eye':'head')}
      if(q.sus>=1)finish('seen');else if(q.lost>=1)finish('lost2');
    }else{
      if(gap<.6&&c.z+c.l>G.z&&abs(c.x-G.x)<(c.w+D.w)/2+.25&&c.gas<=0){
        q.n++;c.gas=2.4;c.now+=9;c.x+=sign(c.x-G.x||1)*.5;Sound.thud();jolt(.5);buzz(50);burst((c.x+G.x)/2,.8,G.z+D.l,16);if(q.n>=t.n){c.dead=true;win(q);return}feed(`${q.n} of ${t.n}`,0,1,0,'head')}
      if(gap<-22){c.z=G.z+30;c.now=G.v+6}
    }
  }
  /* race.js tells about stunts and boxes */
  const did=k=>{const q=G?.tale;if(q?.t.k=='stunt'&&q.t.ev.includes(k)&&q.n<q.t.n&&++q.n>=q.t.n){q.ends=G.time+.4;G.safe=max(G.safe,1)}};
  const got=()=>{const q=G.tale;if(!q)return;q.n++;feed(`Box ${q.n} of ${q.t.n}`,0,1,0,'pack');if(q.n>=q.t.n)win(q)};
  const text=()=>{const q=G.tale,t=q?.t;if(!t)return '';const s=q.clock>0?String(max(0,Math.ceil(q.clock))):'';return t.k=='race'?'':t.k=='follow'?`${max(0,round(q.gap||0))} m`:t.k=='bomb'?`${pace(G.v)} / ${pace(q.min/KMH)}`:t.n?`${s} s  ${q.n}/${t.n}`:t.k=='escape'?'':s?`${s} s`:`${max(0,(line()-far())/1000).toFixed(1)} km`};
  const hot=()=>{const q=G.tale;return !!q&&(q.sus>.05||q.lost>.05||q.clock>0&&q.clock<8)};

  /* ================= THE END OF A CHAPTER ================= */
  const WHY={wrecked:['Wrecked','The road goes on, but not today.'],busted:['Busted','The police took you home. Without your car.'],time:['Too late','A few seconds more. You know the way now.'],lost:['So close','Tune your car, save the nitro for the end and try again.'],seen:['They saw you','Stay further back. Use the brake.'],lost2:['It got away','Stay a little closer.'],boom:['Boom','Keep the speed up. Swerve instead of braking.']};
  function result(why){
    const t=TALES[RUN.ch],hits=G.smash||0,first=t.i>=done();news=null;G.taleWon=why=='won';if(why!='won'){const w=WHY[why]||WHY.time;return {title:w[0],line:w[1],prize:0,xp:0,good:false}}
    const s=hits?hits==1?2:1:3,was=stars(t.i);if(s>was)Save.rec['s'+t.i]=s;if(first){Save.st.story=t.i+1;news=t.end}
    let prize=first?t.coins:0;prize+=round((s-was>0?s-was:0)*t.coins*.12);if(!prize)prize=round(t.coins*.03);
    if(t.piece&&first)G.levels.push([0,[`Piece ${t.piece} of 8 found!`],0]);
    if(first&&t.i==TALES.length-1&&!Save.own.moto){Save.own.moto=newCfg(CAR.moto);G.levels.push([0,[`The ${CAR.moto.name} is yours!`],0])}
    G.levels.push([0,[s==3?'3 stars: not a scratch!':`${s} of 3 stars. ${s==2?'No crash gives you three.':'Fewer crashes, more stars.'}`],0]);at=null;
    return {title:'Chapter done!',line:`${t.i+1}. ${t.name}`,prize,xp:first?t.coins*.5:40,good:true};
  }
  const again=()=>{const t=TALES[RUN.ch];if(!G.taleWon)return go2(t);const lines=news;news=null;const on=()=>{at=null;toMenu('story')};lines?speak(lines,on):on()};

  /* ================= THE PAGE ================= */
  const starRow=n=>h('span',{class:'stars3','aria-label':`${n} of 3 stars`},[0,1,2].map(i=>h('i',{class:i<n?'on':''},picto('star'))));
  function page(){
    const t=shown(),d=done(),k=lock(t),act=t.act,who=t.talk[0];
    return [h('div',{class:'bays',role:'listbox','aria-label':'Parts of the story'},Array.from({length:8},(_,a)=>{const l=TALES.slice(a*3,a*3+3),open=l[0].i<=d,n=l.reduce((s,x)=>s+stars(x.i),0);return h('button',{class:'bay face'+(a==act?' on':''),role:'option','aria-selected':String(a==act),disabled:!open,onclick:press(()=>{at=l.find(x=>x.i==Math.min(d,TALES.length-1))||l[0];paint()})},h('span',{class:'chiefpic ghostpic',style:n==9?'--g:#ffcb05':''},picto(open?'w'+l[0].w:'lock')),h('b',{},`Part ${a+1}`),h('small',{},open?`${n}/9`:'Locked'))})),
      h('div',{class:'body tales'},h('div',{class:'deed','aria-label':`${pieces()} of 8 pieces`},Array.from({length:8},(_,i)=>h('i',{class:i<pieces()?'on':''})),h('span',{},d>=TALES.length?'The road belongs to everybody.':`${pieces()} of 8 pieces of the deed`)),
        h('ol',{class:'ghosts'},TALES.slice(act*3,act*3+3).map(x=>{const l=lock(x);return h('li',{},h('button',{class:x==t?'on':'',disabled:x.i>d,onclick:press(()=>{at=x;paint()})},h('i',{},x.i>d?picto('lock'):String(x.i+1)),h('span',{},h('b',{},x.name),h('small',{},x.i>d?'Not yet':l||x.goal)),x.i<d?starRow(stars(x.i)):h('em',{class:'num'},coin(),' '+num(x.coins))))})),
        h('div',{class:'teller',style:`--c:${PEOPLE[who[0]][2]}`},face(who[0],who[2]),h('p',{},h('b',{},who[2]||PEOPLE[who[0]][0]),who[1])),
        h('ul',{class:'facts'},[[t.ic,t.goal],['w'+t.w,WORLDS[t.w].name],['star','No crash: three stars']].map(([i,s])=>h('li',{},picto(i),s))),
        Save.own.moto?null:h('button',{class:'trophy',onclick:press(()=>{U.look='moto';go('market')})},picture(CAR.moto,newCfg(CAR.moto)),h('div',{},h('b',{},`The last prize: ${CAR.moto.name}`),h('span',{},`Finish all ${TALES.length} chapters and this bike is yours.`)))),
      h('div',{class:'foot'},h('button',{class:'cta',disabled:!!k,onclick:press(()=>open2(t))},k?[picto('lock'),k.startsWith('Level')?`Opens at level ${t.lvl}`:k]:t.i<d?'Drive this chapter again':`Start chapter ${t.i+1}`))];
  }
  const open2=t=>open(t);
  return {begin,tick,did,got,result,again,page,face,speak,lock,done,now,pieces,get rules(){return rules()},get text(){return text()},get hot(){return hot()},get world(){return shown().w},get stars(){return TALES.reduce((n,t)=>n+stars(t.i),0)},test:{open:go2,set at(i){at=TALES[i]}}};
})();
