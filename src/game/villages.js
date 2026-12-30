// Every village as data: how strong it plays, how it looks, how its people walk, idle and fight.
// Adding a village: six characters and an island in tools/blender, an entry here, a tune in audio.js.
//
// levels   the opponent's strength for the first, second and third star
// fights   what each piece does when it captures: [attack, ways the victim goes] (see battle.js)
export const VILLAGES = [
  {
    id: 'humans', levels: [100, 175, 260],
    tiles: ['#f6e7c8', '#8fb865'], frame: '#9a6640', sky: ['#5fb4ee', '#d9f2ff'], light: ['#ffffff', '#8f9a7c', '#fff0d2'], step: 'grass',
    walk: 'Walking_A', idle: ['Idle_A', 'Idle_B'], fidgets: ['Waving', 'Push_Ups', 'Cheering'], cheer: ['dance', 'Cheering'],
    fights: {
      pawn: ['Melee_1H_Attack_Chop', ['fall', 'launch', 'spin']], knight: ['joust', ['launch', 'spin']], bishop: ['holy', ['chicken']],
      rook: ['slam', ['pancake']], queen: ['Melee_Unarmed_Attack_Punch_A', ['spin', 'launch']], king: ['Melee_1H_Attack_Jump_Chop', ['pancake', 'fall']],
    },
  },
  {
    id: 'orcs', levels: [250, 340, 440],
    tiles: ['#f0cf93', '#b5713c'], frame: '#6e3d26', sky: ['#f0a95c', '#ffe6b8'], light: ['#fff3dd', '#a0785a', '#ffdca8'], step: 'grass',
    walk: 'Walking_B', idle: ['Idle_B', 'Idle_A'], fidgets: ['Melee_Unarmed_Attack_Kick', 'Cheering', 'laugh'], cheer: ['dance2', 'laugh'],
    fights: {
      pawn: ['Melee_1H_Attack_Jump_Chop', ['pancake']], knight: ['joust', ['launch']], bishop: ['rock', ['pancake', 'fall']],
      rook: ['slam', ['launch', 'pancake']], queen: ['Melee_2H_Attack_Spin', ['spin', 'launch']], king: ['Melee_2H_Attack_Chop', ['pancake', 'launch']],
    },
  },
  {
    id: 'undead', levels: [450, 540, 640],
    tiles: ['#cfc6d8', '#6a5a80'], frame: '#40364f', sky: ['#4b3f7a', '#b48bb0'], light: ['#d9d2ff', '#5a5070', '#ffd9c0'], step: 'grass',
    walk: 'Skeletons_Walking', idle: ['Skeletons_Idle', 'Idle_A'], fidgets: ['Skeletons_Taunt', 'Waving', 'dance2'], cheer: ['dance2', 'Skeletons_Taunt'],
    fights: {
      pawn: ['bone', ['fall', 'spin']], knight: ['joust', ['spin', 'launch']], bishop: ['boo', ['runaway']],
      rook: ['slam', ['tomb']], queen: ['spell', ['balloon']], king: ['Melee_1H_Attack_Slice_Diagonal', ['spin', 'tomb']],
    },
  },
  {
    id: 'frost', levels: [650, 760, 880],
    tiles: ['#f2fbff', '#79b6dc'], frame: '#4f7fa6', sky: ['#6aa9e0', '#eaf7ff'], light: ['#ffffff', '#93abc4', '#fff4e6'], step: 'snow',
    walk: 'waddle', idle: ['Idle_A', 'Idle_B'], fidgets: ['shiver', 'Waving', 'dance'], cheer: ['dance', 'ready'],
    fights: {
      pawn: ['snowball', ['fall', 'snowed']], knight: ['joust', ['slide', 'spin']], bishop: ['freeze', ['frozen']],
      rook: ['slam', ['pancake', 'snowed']], queen: ['freeze', ['frozen']], king: ['Melee_1H_Attack_Stab', ['launch', 'slide']],
    },
  },
  {
    id: 'dragons', levels: [900, 1100, 1350],
    tiles: ['#e9c9a6', '#8c4a42'], frame: '#3a2a30', sky: ['#5a2f45', '#f08a4a'], light: ['#ffe2cf', '#6a4650', '#ffc08a'], step: 'stone',
    walk: 'Walking_C', idle: ['Idle_A', 'Idle_B'], fidgets: ['burp', 'Cheering', 'laugh'], cheer: ['dance', 'laugh'],
    fights: {
      pawn: ['fire', ['burnt']], knight: ['joust', ['launch', 'burnt']], bishop: ['fireball', ['burnt', 'launch']],
      rook: ['slam', ['pancake', 'burnt']], queen: ['gust', ['spin', 'launch']], king: ['fire', ['burnt']],
    },
  },
];

export const village = (id) => VILLAGES.find((v) => v.id === id);
