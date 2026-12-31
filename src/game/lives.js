import { luckOf } from '../lib/chance.js'

const luck = luckOf('lives')

// People, one at a time. Each left five pages in one section of the ship: cabin, work, meals, and wherever they went to
// be alone.
// Which person a section gets is decided when its first page is found, so nobody turns up twice (save.lives).
// Only ordinary lives in here. Nothing about why he was left asleep.
const LIVES = [
  { who: 'Maren Achterberg', job: 'lamp technician', pages: [
    [9,
      'Forty thousand lamps on this ship and I am one of six people who change them. Nobody looks at a lamp until it goes out. I have decided to take that as a compliment.'],
    [14,
      'Yuki in the laundry says the light over the third machine makes everyone look ill. I changed it for a warm one. Not on any work order. She did not say anything, but the next day there was a biscuit on my ladder.'],
    [15,
      'I have now replaced every lamp in the laundry. None of them were broken. There are no biscuits left on this deck.'],
    [41,
      'Our girl asked what I did before she was born. I said I kept the dark out. She thought about it and said: all of it? I said no. Only where your mother was standing.'],
    [68,
      'My hands shake too much for the ladder. So I walk the corridor in the evening and Yuki tells me which ones are out, and I tell her what they looked like when they were new.']
  ] },
  { who: 'Eskil Tanaka', job: 'cook', pages: [
    [22,
      'Barley again. I have cooked barley eleven hundred times. I have started giving the dishes names of cities. Tonight was Lisbon. People asked for more Lisbon.'],
    [23,
      'An old man stood by the counter for a long time and then said that Lisbon was not like that. I asked what it was like. He talked until the pots went cold. Tomorrow I will put lemon in it.'],
    [23,
      'There is no lemon on this ship. I found a leaf in the gardens that nearly remembers one. He tasted it, and put down his spoon, and looked at the wall for a while.'],
    [31,
      'He left me a list. Forty cities, and next to each one a single word. Oslo: smoke. Tangier: mint. Kyoto: rain, and I have no idea how to cook that.'],
    [52,
      'Thirty-nine cities done. My apprentice asked about the last one on the list. It only says: home. I told her to salt it a little less and let people sit as long as they like.']
  ] },
  { who: 'Leila Kowal', job: 'teacher', pages: [
    [33,
      'Taught the word horizon today. Twenty children, none of whom has seen one. In the end I had them lie on the floor of the long corridor and look along it. One said: oh. It is where the floor gives up.'],
    [34, 'Homework was to draw the sea. I got nineteen blue rectangles, and one page that was completely wet.'],
    [40,
      'They ask why we learn the names of rivers. I used to say: so that you know where you come from. Now I say: because somebody has to remember them, and you have such good memories.'],
    [47,
      'The wet page is grown up and works in the water plant. She came by with a bottle. Inside was a wave. She had built a little machine to keep it going. It broke on my desk, over and over, all through mathematics.'],
    [71,
      'Last lesson. I asked if they had any questions about the Earth. A boy asked if it misses us. I have been a teacher for forty years, and I let the class go early.']
  ] },
  { who: 'Corvin Reyes', job: 'pipe fitter', pages: [
    [27,
      'My father signed his welds. You can find him all over this deck if you know where to put your fingers. Two dots and a line. I talk to him when I am under the floor.'],
    [29,
      'Found one of his behind the wash rooms that he got wrong. Crooked, and too thick. He never told me he got things wrong. I sat there for most of the shift, very happy.'],
    [38,
      'The boy wants to be a musician. I told him pipes are music, and he hit one with a spanner, listened, and said it was flat. He was right. There was a leak nine metres along.'],
    [44,
      'He plays the ship now. Goes from valve to valve with two spoons, and people come and sit on the stairs. Tonight he played the crooked weld. It has its own note. No other joint on board can make it.'],
    [66,
      'I sign mine with two dots and a line and another line. If you are reading this under a floor somewhere: go on, put your fingers on it. That is us.']
  ] },
  { who: 'Sunniva Marsh', job: 'night nurse', pages: [
    [18,
      'People think the night shift is quiet. The night shift is when they tell you things. I have eleven secrets from tonight, and one recipe.'],
    [21,
      'Bed four does not sleep. He was a pilot, and there is nothing to fly for two hundred years. I asked him to show me how one lands. We did it with a dinner tray. We crashed a great deal.'],
    [21,
      'Bed four and I landed safely at 04:10. He called out the heights. When we were down he shut off the engines one at a time, very gently, and then he slept.'],
    [35,
      'I have been landing people for fourteen years now. That is what I call it, but only in here. You say the numbers slowly. You do not let go of the tray.'],
    [59,
      'I am in bed four myself this week, nothing serious. The new night nurse is so young. She came and asked if I needed anything, and I said: do you know how to land one of these?']
  ] },
  { who: 'Bram Ilves', job: 'cartographer', pages: [
    [30,
      'They hired me to map the ship. I said: there are plans. They said: the plans are of the ship they meant to build.'],
    [32,
      'Found a room today that is on no plan. Three metres by four, a chair, a very good lamp. I sat down for a moment and it was dinner time. I have not reported it.'],
    [36,
      'Every map leaves something out. That is what makes it a map and not a ship. I have started choosing carefully what I leave out.'],
    [49,
      'Somebody else uses the room. The chair is always turned a little. I leave a pencil, and the next week it is sharp. We have never met. It is the best friendship I have.'],
    [77,
      'The map is finished, and it is correct except for one room. If you find a chair and a very good lamp, please leave the chair turned a little.']
  ] },
  { who: 'Priya Aurdal', job: 'seed keeper', pages: [
    [12,
      'One hundred and six thousand kinds of seed in cold drawers, and I am not allowed to plant any of them. It is like working in a library where the books must stay shut.'],
    [16, 'Drawer 88 warmed up in the night and was written off. I was told to burn it. I burned the drawer.'],
    [17,
      'Something has come up in the pot behind my bunk. No label, of course. It has two leaves, and it follows me round the room.'],
    [25,
      'It flowers for one night a year. Small, white, not much to look at. My whole corridor sat on the floor in the dark in their socks to smell it. Nobody has asked where it came from.'],
    [63,
      'I counted cuttings today. It is in every cabin on this deck and in four hundred others. The archive still lists it as lost. I update the archive every year: still lost.']
  ] },
  { who: 'Halvard Sethi', job: 'tram driver', pages: [
    [20,
      'Out and back, out and back. Half a kilometre each way. My brother says it is no life for a man. My brother works in an office the size of a cupboard.'],
    [24,
      'There is a woman who rides to the last stop and does not get off. I asked where she was going. She said: I like it when it slows down.'],
    [24,
      'I have learned to slow down very well. It takes from frame thirty to the platform if you do it right. Today she closed her eyes.'],
    [39,
      'Told the grandchildren that I have driven to the Moon and back, by distance. The small one asked what was there. I said: your grandmother, mostly.'],
    [58,
      'They let me take the last run of the day. No passengers. I slowed down from frame forty, for once with all the time in the world, and at the platform I waited a little before I opened the doors.']
  ] },
  { who: 'Noor Vahl', job: 'archivist', pages: [
    [42,
      'My task is to decide what to keep. The machine has room for one more century of us, and people will not stop doing things.'],
    [43,
      'Deleted today: nine thousand hours of an empty corridor. Kept: four minutes of the same corridor, when a girl comes through on one roller skate.'],
    [50,
      'They asked for my principles. I said that I keep what somebody would run back for. They wrote down: sentimental value.'],
    [57,
      'Someone filed a complaint because their speech was not kept. I played them what I had kept from that day: them, before the speech, practising it to a cat. They withdrew the complaint.'],
    [80,
      'There is one hour of space left, and I am leaving it empty. Whoever comes: it is for you. Do something you would run back for.']
  ] },
  { who: 'Anselm Okonjo', job: 'barber', pages: [
    [11,
      'A man sat down today and said: make me look like someone who has left. I said that is everybody on board, sir. He laughed. I took a little off the sides.'],
    [19, 'Nobody lies to a barber, because of the mirror. You see them hear themselves.'],
    [28,
      'Cut the hair of a boy whose father I used to cut, in the same chair, at the same age. Same whirl at the crown. I nearly said the wrong name. He said: people do that. He seemed to like it.'],
    [46,
      'I keep a jar. One lock from everyone who has asked me to remember them. It weighs almost nothing. It is the heaviest thing I own.'],
    [64,
      'Closed the shop. Before I left I sat in the chair myself, with the lamp on. I took my time. I asked the man in the mirror if he was going anywhere nice.']
  ] }
]

export const PAGE = 5e6 // item seeds from here up are pages, not loose notes: PAGE + part
const FULL = ['That was the last of the five. You read them again from the beginning, standing up.',
  'All five. You put them in order and square off the corners.',
  'Five pages, and a whole life. You look around the corridor as if somebody might come along it.']

export function page(save, room, part) { // null: everybody has been met already
  const sec = room.id.split(',').slice(0, 3).join()
  const lives = save.lives ||= {}
  if (!(sec in lives)) {
    const count = Object.keys(lives).length
    if (count >= LIVES.length) return null
    lives[sec] = (count + (save.lifeAt ??= luck.random() * LIVES.length | 0)) % LIVES.length
  }
  const number = lives[sec]
  const life = LIVES[number]
  const [year, text] = life.pages[part]
  const have = save.notes.filter(note => note.life === number).length + 1
  return { who: life.who, job: life.job, year, text, life: number, part, end: have === 5
    ? FULL[number % FULL.length]
    : have === 1
    ? `Torn from a diary. There should be more pages in this section.`
    : `${have} of 5 pages.` }
}
