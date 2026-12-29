import type { AssetCredit } from '@/types/content';

const assets = [
  {
    id: 'moon-texture-2k',
    file: 'moon/moon-2k.jpg',
    source:
      'NASA Goddard Scientific Visualization Studio (CGI Moon Kit, SVS 4720)',
    sourceUrl: 'https://svs.gsfc.nasa.gov/4720/',
    originalImageUrl:
      'https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_16bit_srgb_8k.tif',
    author: 'Ernie Wright, NASA Goddard',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Moon texture: NASA Goddard / Ernie Wright, CGI Moon Kit (SVS 4720).',
    alt: 'A natural-color, equirectangular map of the Moon for 3D rendering, created from Lunar Reconnaissance Orbiter camera and laser altimeter data.',
  },
  {
    id: 'moon-texture-8k',
    file: 'moon/moon-8k.jpg',
    source:
      'NASA Goddard Scientific Visualization Studio (CGI Moon Kit, SVS 4720)',
    sourceUrl: 'https://svs.gsfc.nasa.gov/4720/',
    originalImageUrl:
      'https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_16bit_srgb_8k.tif',
    author: 'Ernie Wright, NASA Goddard',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Moon texture: NASA Goddard / Ernie Wright, CGI Moon Kit (SVS 4720).',
    alt: 'A natural-color, equirectangular map of the Moon for 3D rendering, created from Lunar Reconnaissance Orbiter camera and laser altimeter data.',
  },
  {
    id: 'ch1-giant-impact',
    file: 'ch1/giant-impact.jpg',
    source: 'NASA / JPL-Caltech (Spitzer Space Telescope findings, HD 172555)',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Artist%27s_concept_of_collision_at_HD_172555.jpg',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/4/4a/Artist%27s_concept_of_collision_at_HD_172555.jpg',
    author: 'NASA / JPL-Caltech',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      "Artist's depiction of a collision between two planetary bodies. NASA / JPL-Caltech.",
    alt: "An artist's concept shows a celestial body about the size of our moon slamming at great speed into a body the size of Mercury, spraying glowing debris into space against a black background.",
  },
  {
    id: 'eclipse-photo',
    file: 'postcards/eclipse.jpg',
    source: 'NASA Armstrong Flight Research Center',
    sourceUrl: 'https://images.nasa.gov/details/AFRC2017-0233-005',
    originalImageUrl:
      'https://images-assets.nasa.gov/image/AFRC2017-0233-005/AFRC2017-0233-005~large.jpg',
    author: 'Carla Thomas, NASA',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Total solar eclipse, Aug 21, 2017. NASA / Carla Thomas (AFRC2017-0233-005).',
    alt: "A total solar eclipse with the Sun's white corona visible around the dark Moon and red Bailey's beads shining along the lunar limb.",
  },
  {
    id: 'apollo-17-moon-disc',
    file: 'postcards/apollo-17-moon-disc.jpg',
    source: 'NASA / Flickr NASA Image and Video Library',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Full_disc_of_the_moon_was_photographed_by_the_Apollo_17_crewmen.jpg',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/07/Full_disc_of_the_moon_was_photographed_by_the_Apollo_17_crewmen.jpg',
    author: 'NASA',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Full disc of the Moon, Apollo 17, December 19, 1972. NASA (AS17-152-23311).',
    alt: 'Full disc of the Moon photographed by the Apollo 17 crew during transearth coast homeward, showing lunar maria including Serenitatis, Tranquillitatis, Nectaris, Fecunditatis, and Crisium.',
  },
  {
    id: 'ch2-aristarchus-crater',
    file: 'ch2/aristarchus.jpg',
    source: 'NASA Science, Moon Craters',
    sourceUrl: 'https://science.nasa.gov/moon/lunar-craters/',
    originalImageUrl:
      'https://science.nasa.gov/wp-content/uploads/2024/10/aristarchus-crater-lro-web-1.jpg',
    author: 'NASA / GSFC / Arizona State University',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Aristarchus crater, Lunar Reconnaissance Orbiter. NASA / GSFC / Arizona State University.',
    alt: 'A black-and-white Lunar Reconnaissance Orbiter view looking across Aristarchus, a large bowl-shaped impact crater that fills most of the image. Step-like terraces descend its collapsed inner walls, and a cluster of bright, broken peaks rises from the rubble-covered floor near the center. The crater rim is sharp, and the surrounding plain is smoother and dotted with small craters.',
  },
  {
    id: 'ch2-mare-orientale',
    file: 'ch2/orientale-lro.png',
    source: 'Wikimedia Commons file page for LRO image of Mare Orientale',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Mare_Orientale_(LRO).png',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/3/32/Mare_Orientale_%28LRO%29.png',
    author: 'NASA / Lunar Reconnaissance Orbiter',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Mare Orientale, Lunar Reconnaissance Orbiter mosaic. NASA.',
    alt: 'A black-and-white view, seen from above, of Mare Orientale, a bullseye of concentric mountain rings around a darker, smoother central plain of hardened lava. The rugged rings rise above the heavily cratered highlands that fill the rest of the image.',
  },
  {
    id: 'ch2-mare-orientale-topographic',
    file: 'ch2/orientale-topographic.jpg',
    source:
      'Wikimedia Commons file page for GLD100 topographic map of Mare Orientale',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Mare_Orientale_(GLD100).jpg',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/a/a4/Mare_Orientale_%28GLD100%29.jpg',
    author: 'NASA / Lunar Reconnaissance Orbiter',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Mare Orientale GLD100 topographic map, derived from Lunar Reconnaissance Orbiter data. NASA.',
    alt: 'The same Mare Orientale shown as a false-color elevation map. Concentric bands step down from red and orange highlands on the outside, through a green middle ring, to a deep-blue central floor that is the lowest ground; a small purple spot near the center marks the deepest point, a crater sunk into the floor. The ring pattern is much clearer here than in the black-and-white image.',
  },
  {
    id: 'ch2-hertzsprung-basin',
    file: 'ch2/hertzsprung.jpg',
    source:
      'Wikimedia Commons file page for NASA LRO WAC image of Hertzsprung basin',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Hertzsprung_(LRO).png',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/ed/Hertzsprung_%28LRO%29.png',
    author: 'NASA / Lunar Reconnaissance Orbiter',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Hertzsprung basin, Lunar Reconnaissance Orbiter WAC mosaic. NASA.',
    alt: "A black-and-white Lunar Reconnaissance Orbiter image, seen from above, of Hertzsprung, a large and very old impact basin on the Moon's far side. It appears as a wide, shallow, circular hollow with a paler, smoother floor, and its low rim is almost hidden among the many overlapping craters of every size. One sharp, bright, young crater with terraced walls stands out at the lower left.",
  },
  {
    id: 'ch2-hertzsprung-basin-topographic',
    file: 'ch2/hertzsprung-topographic.jpg',
    source:
      'Wikimedia Commons file page for GLD100 topographic map of Hertzsprung basin',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Hertzsprung_(GLD100).jpg',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/1/13/Hertzsprung_%28GLD100%29.jpg',
    author: 'NASA / Lunar Reconnaissance Orbiter',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Hertzsprung GLD100 topographic map, derived from Lunar Reconnaissance Orbiter data. NASA.',
    alt: 'The same Hertzsprung basin shown as a false-color elevation map, where red and orange mark the highest ground, yellow and green the middle elevations, and blue and teal the lowest. The basin appears as a wide yellow-and-orange ring; small craters cut into it show as deep teal-green hollows, and a band of high red ground runs down the left edge.',
  },
  {
    id: 'apollo-11-bootprint',
    file: 'postcards/bootprint.jpg',
    source: 'NASA, Apollo 11',
    sourceUrl: 'https://images.nasa.gov/details/as11-40-5878',
    originalImageUrl:
      'https://images-assets.nasa.gov/image/as11-40-5878/as11-40-5878~large.jpg',
    author: 'Buzz Aldrin, Apollo 11',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Bootprint in the lunar soil, Apollo 11, 20 July 1969. NASA / Buzz Aldrin (AS11-40-5878).',
    alt: 'A close-up of a single ridged bootprint pressed crisply into the fine gray lunar soil during the Apollo 11 moonwalk, with a fainter partial print above it.',
  },
  {
    id: 'apollo-8-launch',
    file: 'ch4/apollo-8.jpg',
    source: 'NASA',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Apollo_8_liftoff.jpg',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/5/57/Apollo_8_liftoff.jpg',
    author: 'NASA',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/multimedia/guidelines/index.html',
    attributionText:
      'Apollo 8 liftoff from Kennedy Space Center, December 21, 1968. NASA (S69-15558).',
    alt: "Apollo 8's white Saturn V rocket clears the pad beside the red service tower at Kennedy Space Center, riding a brilliant plume of flame with smoke billowing across the pad under a deep blue sky.",
  },
  {
    id: 'apollo-8-earthrise',
    file: 'postcards/earthrise.jpg',
    source: 'NASA, Apollo 8',
    sourceUrl: 'https://images.nasa.gov/details/as08-14-2383',
    originalImageUrl:
      'https://images-assets.nasa.gov/image/as08-14-2383/as08-14-2383~large.jpg',
    author: 'William Anders, Apollo 8',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Earthrise, Apollo 8, Dec 24, 1968. NASA / William Anders (AS08-14-2383).',
    alt: 'A half-lit, blue-and-white Earth hangs in the black sky above the barren, gray, cratered lunar surface, in the telephoto Earthrise view taken from Apollo 8.',
  },
  {
    id: 'erlanger-crater',
    file: 'moon/erlanger-crater.jpg',
    source:
      'Wikimedia Commons file page for NASA LROC NAC image of Erlanger crater',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Main_erlanger_crater_large.jpg',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/8/87/Main_erlanger_crater_large.jpg',
    author: 'NASA / GSFC / Arizona State University',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Erlanger crater at local sunrise, LROC NAC. NASA / GSFC / Arizona State University.',
    alt: 'An overhead view of Erlanger crater near the lunar pole, with the rim lit by low sunlight while the interior stays mostly black in permanent shadow.',
  },
  {
    id: 'tranquillitatis-pit',
    file: 'moon/tranquillitatis-pit.jpg',
    source:
      'Wikimedia Commons file page for NASA LROC NAC image of the Mare Tranquillitatis pit',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Mare_Tranquillitatis_pit_crater.jpg',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/1/17/Mare_Tranquillitatis_pit_crater.jpg',
    author: 'NASA / GSFC / Arizona State University',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Mare Tranquillitatis pit, LROC NAC. NASA / GSFC / Arizona State University.',
    alt: 'A near-vertical view of the Mare Tranquillitatis pit: a dark circular opening in the mare plain, with a smooth illuminated floor and scattered boulders inside.',
  },
  {
    id: 'moon-near-side',
    file: 'moon/lunar-near-side.jpg',
    source: 'NASA Science resource page, Lunar Near Side',
    sourceUrl: 'https://science.nasa.gov/resource/lunar-near-side-2/',
    originalImageUrl:
      'https://assets.science.nasa.gov/content/dam/science/psd/lunar-science/2023/08/133_lro_nearside.jpg/jcr:content/renditions/cq5dam.web.1280.1280.jpeg',
    author: 'NASA / Goddard Space Flight Center / Arizona State University',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Near side of the Moon. NASA / Goddard Space Flight Center / Arizona State University.',
    alt: "Near side of Earth's Moon as mapped from Lunar Reconnaissance Orbiter camera data, with broad dark maria spread across the face.",
  },
  {
    id: 'moon-far-side',
    file: 'moon/lunar-far-side.jpg',
    source: 'NASA Science resource page, Lunar Far Side',
    sourceUrl: 'https://science.nasa.gov/resource/lunar-far-side-2/',
    originalImageUrl:
      'https://assets.science.nasa.gov/content/dam/science/psd/lunar-science/2023/08/134_lro_farside.jpg/jcr:content/renditions/cq5dam.web.1280.1280.jpeg',
    author: 'NASA / Goddard Space Flight Center / Arizona State University',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Far side of the Moon. NASA / Goddard Space Flight Center / Arizona State University.',
    alt: "Far side of Earth's Moon as mapped from Lunar Reconnaissance Orbiter camera data, showing a brighter, densely cratered surface with almost no dark maria.",
  },
  {
    id: 'apollo-9-lm',
    file: 'ch4/apollo-9.jpg',
    source: 'NASA, Apollo 9',
    sourceUrl: 'https://images.nasa.gov/details/as09-20-3064',
    originalImageUrl:
      'https://images-assets.nasa.gov/image/as09-20-3064/as09-20-3064~large.jpg',
    author: 'Apollo 9 crew',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'David Scott in the Command and Service Module hatch, March 1969. NASA (AS09-20-3064).',
    alt: 'Apollo 9 astronaut David Scott leans out of the open hatch of the silver, cone-shaped command module, with the blue, cloud-streaked Earth filling the background. The shot is taken from the docked lunar module, whose hardware frames the foreground.',
  },
  {
    id: 'apollo-10-lm',
    file: 'ch4/apollo-10.jpg',
    source: 'NASA, Apollo 10',
    sourceUrl: 'https://images.nasa.gov/details/as10-27-3873',
    originalImageUrl:
      'https://images-assets.nasa.gov/image/as10-27-3873/as10-27-3873~large.jpg',
    author: 'Apollo 10 crew',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'The Command and Service Module photographed from the Lunar Module in lunar orbit, May 1969. NASA (AS10-27-3873).',
    alt: 'The Apollo 10 command and service module floats above the Moon, photographed from the lunar module after separation in lunar orbit.',
  },
  {
    id: 'apollo-11-aldrin',
    file: 'ch4/apollo-11.jpg',
    source: 'NASA, Apollo 11',
    sourceUrl: 'https://images.nasa.gov/details/as11-40-5903',
    originalImageUrl:
      'https://images-assets.nasa.gov/image/as11-40-5903/as11-40-5903~large.jpg',
    author: 'Neil Armstrong, Apollo 11',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Buzz Aldrin on the Moon, July 20, 1969. NASA / Neil Armstrong (AS11-40-5903).',
    alt: 'Buzz Aldrin walks on the lunar surface near a leg of the Apollo 11 lunar module, with Neil Armstrong reflected in his visor.',
  },
  {
    id: 'apollo-12-bean',
    file: 'ch4/apollo-12.jpg',
    source: 'NASA, Apollo 12',
    sourceUrl: 'https://images.nasa.gov/details/as12-49-7278',
    originalImageUrl:
      'https://images-assets.nasa.gov/image/as12-49-7278/as12-49-7278~large.jpg',
    author: 'Charles Conrad, Apollo 12',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Alan Bean holding a lunar soil sample container, November 1969. NASA / Charles Conrad (AS12-49-7278).',
    alt: 'Alan Bean holds a lunar soil sample container on the surface during Apollo 12, with Charles Conrad reflected in his helmet visor.',
  },
  {
    id: 'apollo-13-sm',
    file: 'ch4/apollo-13.jpg',
    source: 'NASA (AS13-59-8500), via Wikimedia Commons',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Apollo_13_Service_Module_-_AS13-59-8500.jpg',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/b/ba/Apollo_13_Service_Module_-_AS13-59-8500.jpg',
    author: 'Apollo 13 crew',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Apollo 13 service module photographed from the Lunar Module/Command Module  after jettison. The image is cropped and enlarged to show the panel blown away by the apparent oxygen tank 2 explosion, April 17, 1970. NASA (AS13-59-8500).',
    alt: "Cropped, enlarged view of Apollo 13's damaged service module after jettison, photographed from the lunar module/command module, with an outer panel blown away by the apparent oxygen tank 2 explosion.",
  },
  {
    id: 'apollo-14-shepard',
    file: 'ch4/apollo-14.jpg',
    source: 'NASA, Apollo 14',
    sourceUrl: 'https://images.nasa.gov/details/as14-66-9306',
    originalImageUrl:
      'https://images-assets.nasa.gov/image/as14-66-9306/as14-66-9306~large.jpg',
    author: 'Apollo 14 crew',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      "The Lunar Module 'Antares' on the lunar surface, February 1971. NASA (AS14-66-9306).",
    alt: "A front view of Apollo 14's lunar module Antares standing on the flat lunar plain, with a large bright circular lens flare from the Sun in the upper left and the black sky beyond.",
  },
  {
    id: 'apollo-15-rover',
    file: 'ch4/apollo-15.jpg',
    source: 'NASA, Apollo 15',
    sourceUrl: 'https://images.nasa.gov/details/as15-86-11603',
    originalImageUrl:
      'https://images-assets.nasa.gov/image/as15-86-11603/as15-86-11603~large.jpg',
    author: 'Apollo 15 crew',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'James Irwin and the lunar rover at Hadley Rille, August 1971. NASA (AS15-86-11603).',
    alt: "James Irwin works beside the lunar rover at the Hadley-Apennine site, with the lunar module's shadow in the foreground and Mount Hadley behind him.",
  },
  {
    id: 'apollo-16-young',
    file: 'ch4/apollo-16.jpg',
    source: 'NASA, Apollo 16',
    sourceUrl: 'https://images.nasa.gov/details/as16-113-18339',
    originalImageUrl:
      'https://images-assets.nasa.gov/image/as16-113-18339/as16-113-18339~large.jpg',
    author: 'Charles Duke, Apollo 16',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      "John Young's jumping salute, April 1972. NASA / Charles Duke (AS16-113-18339).",
    alt: 'John Young leaps from the lunar surface in salute beside the United States flag, with the lunar module Orion and rover nearby.',
  },
  {
    id: 'apollo-17-schmitt',
    file: 'ch4/apollo-17.jpg',
    source: 'NASA, Apollo 17',
    sourceUrl: 'https://images.nasa.gov/details/as17-140-21497',
    originalImageUrl:
      'https://images-assets.nasa.gov/image/as17-140-21497/as17-140-21497~large.jpg',
    author: 'Apollo 17 crew',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Harrison Schmitt standing next to a split lunar boulder, December 1972. NASA (AS17-140-21497).',
    alt: 'Harrison Schmitt stands beside a huge split lunar boulder at the Taurus-Littrow landing site during Apollo 17.',
  },
  {
    id: 'artemis-ii-earthset',
    file: 'ch4/artemis-ii-earthset.jpg',
    source: 'NASA, Artemis II',
    sourceUrl: 'https://www.nasa.gov/image-detail/art002e009288/',
    originalImageUrl:
      'https://www.nasa.gov/wp-content/uploads/2026/04/art002e009288orig.jpg',
    author: 'NASA',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText: 'Earthset, Artemis II, Apr 6, 2026. NASA (art002e009288).',
    alt: "Earth setting behind the Moon's horizon. Set against the blackness of space, the dark gray surface of the Moon arcs across the foreground. Beyond it, a blue-and-white crescent Earth fills the center of the image, with one tip disappearing beyond the lunar limb.",
  },
  {
    id: 'artemis-ii-eclipse',
    file: 'ch4/artemis-ii-eclipse.jpg',
    source: 'NASA, Artemis II',
    sourceUrl: 'https://images.nasa.gov/details/art002e016318',
    originalImageUrl:
      'https://images-assets.nasa.gov/image/art002e016318/art002e016318~orig.jpg',
    author: 'NASA',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Solar eclipse captured from a camera mounted on the Orion spacecraft. In the image, Venus can be spotted on the left, and Saturn on the right of the Moon. NASA (art002e016318).',
    alt: "A solar eclipse photographed from the Orion spacecraft during Artemis II. The Moon is a large dark sphere at right, almost entirely in shadow, with only a thin crescent of its cratered surface lit along the upper edge while the hidden Sun's bright white glow fans out from behind its lower limb. Part of Orion, including a solar array, frames the dark left foreground against a star-filled black sky. The point of light to the left of the Moon is Venus, and a fainter one at lower right is Saturn.",
  },
  {
    id: 'ch5-anorthosite-15415',
    file: 'ch5/anorthosite-15415.jpg',
    source: 'NASA (S71-42951), via Wikimedia Commons',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Apollo_15_Genesis_Rock.jpg',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/0d/Apollo_15_Genesis_Rock.jpg',
    author: 'NASA',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Apollo 15 sample 15415, an anorthosite from Spur Crater dubbed the Genesis Rock. It weighed 269.4 grams and is about 4 billion years old. NASA (S71-42951).',
    alt: 'The Genesis Rock, a pale angular anorthosite with a dark dust-coated area along one side, and a scale block on the right.',
  },
  {
    id: 'ch5-basalt-70017',
    file: 'ch5/basalt-70017.jpg',
    source: 'NASA Lunar Sample Curator (JSC), via Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Lunar_basalt_70017.jpg',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/2c/Lunar_basalt_70017.jpg',
    author: 'NASA',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Apollo 17 sample 70017, a vesicular high-titanium mare basalt dubbed the Goodwill Rock. It weighed 2,957 grams and is about 3.7 billion years old. NASA Lunar Sample Curator, JSC.',
    alt: 'A dark lunar basalt sample from Apollo 17 with a rough, pitted surface, visible vesicles, and a small scale block at the lower right.',
  },
  {
    id: 'ch6-reiner-gamma',
    file: 'ch6/reiner-gamma.jpg',
    source: 'NASA Science, Lunar swirl Reiner Gamma',
    sourceUrl: 'https://science.nasa.gov/resource/lunar-swirl-reiner-gamma/',
    originalImageUrl:
      'https://assets.science.nasa.gov/content/dam/science/psd/lunar-science/2023/09/reiner_gamma.jpg',
    author: 'NASA / GSFC / Arizona State University',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Reiner Gamma lunar swirl, Lunar Reconnaissance Orbiter Camera. NASA / GSFC / Arizona State University.',
    alt: 'A grayscale Lunar Reconnaissance Orbiter view of Reiner Gamma: a bright, tadpole-shaped swirl of high-reflectance material winding across the darker basalt plain of Oceanus Procellarum.',
  },
  {
    id: 'ch6-high-latitude-water',
    file: 'ch6/high-latitude-water.jpg',
    source: 'NASA Image of the Day, via Wikimedia Commons',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Water_Detected_at_High_Latitudes_on_the_Moon.jpg',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/6/67/Water_Detected_at_High_Latitudes_on_the_Moon.jpg',
    author: 'ISRO / NASA / JPL-Caltech / Brown Univ. / USGS',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      'Water and hydroxyl across the lunar near side, mapped in blue by the Moon Mineralogy Mapper (M3) aboard Chandrayaan-1. ISRO / NASA / JPL-Caltech / Brown Univ. / USGS.',
    alt: "False-color full-disc map of the Moon's near side from the Moon Mineralogy Mapper: blue marks water and hydroxyl, green marks surface brightness, and red marks pyroxene-rich rock. The blue water signal is concentrated toward the top and bottom of the disc near the poles and fades across the reddish equatorial middle.",
  },
  {
    id: 'ch6-south-pole-ice',
    file: 'ch6/south-pole-ice.jpg',
    source:
      "JPL news release: Ice confirmed at the Moon's poles (Moon Mineralogy Mapper, M3)",
    sourceUrl:
      'https://www.jpl.nasa.gov/news/ice-confirmed-at-the-moons-poles/',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/9/9d/The_image_shows_the_distribution_of_surface_ice_at_the_Moon%27s_south_pole_%28left%29_and_north_pole_%28right%29.webp',
    author: 'NASA / Moon Mineralogy Mapper (M3) / Li et al. 2018',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      "Surface water ice at the Moon's south pole, Moon Mineralogy Mapper (M3). NASA / JPL-Caltech, Li et al. 2018.",
    alt: "Top-down polar-projection map of the Moon's south pole: a circular disc of grayscale, heavily cratered terrain centered on the pole, overlaid with small cyan dots that mark where the Moon Mineralogy Mapper detected surface-exposed water ice. The detections are relatively abundant and cluster tightly toward the pole, concentrated on the permanently shadowed floors of polar craters.",
  },
  {
    id: 'ch6-north-pole-ice',
    file: 'ch6/north-pole-ice.jpg',
    source:
      "JPL news release: Ice confirmed at the Moon's poles (Moon Mineralogy Mapper, M3)",
    sourceUrl:
      'https://www.jpl.nasa.gov/news/ice-confirmed-at-the-moons-poles/',
    originalImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/9/9d/The_image_shows_the_distribution_of_surface_ice_at_the_Moon%27s_south_pole_%28left%29_and_north_pole_%28right%29.webp',
    author: 'NASA / Moon Mineralogy Mapper (M3) / Li et al. 2018',
    license: 'PD-USGov-NASA',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    attributionText:
      "Surface water ice at the Moon's north pole, Moon Mineralogy Mapper (M3). NASA / JPL-Caltech, Li et al. 2018.",
    alt: "Top-down polar-projection map of the Moon's north pole: a circular disc of grayscale, heavily cratered terrain centered on the pole, overlaid with small cyan dots that mark where the Moon Mineralogy Mapper detected surface-exposed water ice. Here the detections are far sparser, thinly scattered and spread unevenly around the pole rather than gathered into a dense cluster.",
  },
] as const satisfies readonly AssetCredit[];

export type AssetCreditId = (typeof assets)[number]['id'];

export default assets;
