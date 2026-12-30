// Every village as data: how strong it plays, how it looks, how its people walk, idle and fight.
// Adding a village: six characters and an island in tools/blender, an entry here, a tune in audio.js.
//
// levels   the opponent's strength for the first, second and third star
// powers   what each piece's blows shine with (see KI in fights/stage.js); who fights how is in fights/book.js
export const VILLAGES = [
  {
    id: 'humans', levels: [100, 175, 260],
    tiles: ['#f6e7c8', '#8fb865'], frame: '#9a6640', sky: ['#1f7fe6', '#bfeaff'], light: ['#ffffff', '#8f9a7c', '#fff0d2'], step: 'grass',
    walk: 'Walking_A', idle: ['stance', 'Idle_A', 'proud'], fidgets: ['Melee_1H_Attack_Slice_Diagonal', 'salute', 'Push_Ups'], cheer: ['salute', 'Cheering'],
    powers: { pawn: 'spirit', knight: 'spirit', bishop: 'holy', rook: 'spirit', queen: 'spirit', king: 'holy' },
  },
  {
    id: 'orcs', levels: [250, 340, 440],
    tiles: ['#f0cf93', '#b5713c'], frame: '#6e3d26', sky: ['#d8481f', '#ffd27a'], light: ['#fff3dd', '#a0785a', '#ffdca8'], step: 'grass',
    walk: 'Walking_B', idle: ['stance', 'Idle_B'], fidgets: ['Melee_Unarmed_Attack_Kick', 'roar', 'laugh'], cheer: ['roar', 'Cheering'],
    powers: { pawn: 'rage', knight: 'rage', bishop: 'rage', rook: 'rage', queen: 'rage', king: 'rage' },
  },
  {
    id: 'undead', levels: [450, 540, 640],
    tiles: ['#cfc6d8', '#6a5a80'], frame: '#40364f', sky: ['#241a52', '#b05aa8'], light: ['#d9d2ff', '#5a5070', '#ffd9c0'], step: 'grass',
    walk: 'Skeletons_Walking', idle: ['Skeletons_Idle', 'proud'], fidgets: ['Skeletons_Taunt', 'Melee_2H_Attack_Slice'], cheer: ['Skeletons_Taunt', 'salute'],
    powers: { pawn: 'soul', knight: 'soul', bishop: 'dark', rook: 'soul', queen: 'dark', king: 'soul' },
  },
  {
    id: 'frost', levels: [650, 760, 880],
    tiles: ['#f2fbff', '#79b6dc'], frame: '#4f7fa6', sky: ['#1d5fd0', '#c9f4ff'], light: ['#ffffff', '#93abc4', '#fff4e6'], step: 'snow',
    walk: 'Walking_A', idle: ['stance', 'proud', 'Idle_A'], fidgets: ['salute', 'Melee_1H_Attack_Slice_Horizontal'], cheer: ['salute', 'Cheering'],
    powers: { pawn: 'ice', knight: 'ice', bishop: 'ice', rook: 'ice', queen: 'ice', king: 'ice' },
  },
  {
    id: 'dragons', levels: [900, 1100, 1350],
    tiles: ['#e9c9a6', '#8c4a42'], frame: '#3a2a30', sky: ['#2a0f2e', '#ff6a2a'], light: ['#ffe2cf', '#6a4650', '#ffc08a'], step: 'stone',
    walk: 'Walking_C', idle: ['stance', 'proud'], fidgets: ['burp', 'roar'], cheer: ['roar', 'salute'],
    powers: { pawn: 'fire', knight: 'fire', bishop: 'fire', rook: 'fire', queen: 'fire', king: 'fire' },
  },
];

export const village = (id) => VILLAGES.find((v) => v.id === id);
