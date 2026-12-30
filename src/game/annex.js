// What stands on the small extra islet beside the first village: the way into something that isn't a village. The map keeps
// its place, the camera and the taps. While this is null there is no islet.
//
// { build(group, map)  puts the islet's land and whatever stands on it into a group whose origin is the middle of the ground;
//                      land up to 2.6 m around it and 2.2 m above it is always in the picture. May be async.
//   tap(app, map)      the islet was tapped
//   update(dt) }       every frame, if there is anything to move
export const annex = null;
