import { getImage } from 'astro:assets'
import confession from '../assets/confession.png'
import hug from '../assets/hug.png'

const originals = [confession, hug]
const names = ['走廊里的告白', '黛尔的拥抱']
export const works = await Promise.all(
  originals.map(async (art, i) => ({
    name: names[i],
    full: art.src,
    cover: (await getImage({ src: art, format: 'webp', width: 760, quality: 89 })).src,
    width: art.width,
    height: art.height,
  })),
)
