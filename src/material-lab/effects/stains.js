// What damp does to whatever soaks it up and does not rust or rot: paper, cloth, carpet, concrete. Water came through and
// dried: it leaves a brown tint, and a dark rim where it stopped. Where it stays wet, mould grows in crowds of specks.
// What a file like this consists of: dirt.js
export const STAINS = {
  name: 'stains',
  by: 'damp',
  code: /* wgsl */ `
  fn stains(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    let soaked = (place.wide.y - .5) * 1.2 + (place.broad.x - .5) * .5 + (place.runs.x - .5) * .5 + (place.small.y - .5) * .16 +
      amount * hold - .42;
    let crowd = smoothstep(.1, .5, soaked + (place.broad.z - .5) * .9) * smoothstep(.25, .7, amount);
    if (soaked < -.08 && crowd <= 0.) { return was; }
    let stain = smoothstep(.0, .03, soaked);
    // twice, one within the other: it came back
    let rim = exp(-abs(soaked - .01) / .014) + .6 * exp(-abs(soaked - .16) / .02);
    // Separate dots that stand closer towards the middle, with a grey breath between them. As one black patch it looked burnt
    let mould = smoothstep(.6, .67, place.fine.z * .42 + place.grit.x * .38 + place.small.w * .2 + crowd * .11) * smoothstep(.0, .35, crowd);
    // black on what is light. On what is dark it shows as a pale bloom
    let light = lightOf(was.colour);
    let specks = mix(vec3f(.115, .125, .095), vec3f(.026, .029, .021), smoothstep(.03, .13, light));
    // dark things hardly show a tint, and so get more of it
    let much = clamp(stain * .55 + rim * .5, 0., 1.);
    var now = was;
    now.colour = was.colour * mix(vec3f(1.), mix(vec3f(.5, .44, .36), vec3f(.84, .71, .5), smoothstep(.05, .3, light)), much);
    now.colour = mix(now.colour, specks + was.colour * .25, crowd * .38);
    now.colour = mix(now.colour, specks, mould * mix(.5, .88, smoothstep(.03, .13, light)));
    now.dull = mix(was.dull, .95, mould);
    now.catches = max(was.catches, max(mould * .4, stain * .25));
    return now;
  }
`
}
