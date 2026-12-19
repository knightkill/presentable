// Traits read off the presenter's own bench footage with his OK (17 Dec): shaved head, short trimmed dark beard,
// no glasses, medium-brown skin, broad sturdy build, beige kurta-style top with a coloured border, blue jeans,
// thin gold chain. Frames were deleted after; no image of him is stored or used.
// ===== CHARACTER LOOK: every look parameter of the walking figure lives here. Edit and reload. =====
export const CHARACTER = {
  skinTone: '#A9714B',
  hairColor: '#2A2420',      // near-black
  hairStyle: 'none',        // 'short' | 'long' | 'none'
  beard: 'stubble',         // false | true (full) | 'stubble' (moustache + light stubble)
  stubbleColor: '#2E221C',
  beardDensity: .8,          // 0..1: .35 light stubble, .8 short trimmed beard
  glasses: false,
  shirtColor: '#D6BC8A',
  shirtPrint: '',            // e.g. '#E8957E' for coral block-print motifs (the teal shirt); '' = plain
  shirtTrim: '#B5483B',      // kurta-style coloured border at sleeves and hem; '' = none
  necklace: '#D9B25B',       // thin gold chain; '' = none
  trousersColor: '#46648A',
  shoeColor: '#2B3140',
  height: 4.2,               // world units (landmarks are sized against this)
  build: 1.2,                // 0.85 slim … 1.2 broad (shoulder / torso width)
  headScale: 1.12,           // >1 = slightly stylised bigger head
};
