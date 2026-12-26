import { ArrowUpRight, Compass } from 'lucide-react'
import santorini from './assets/santorini.webp'
import alpine from './assets/alpine.webp'
import pool from './assets/pool-villa.webp'
import interior from './assets/interior.webp'
import resort from './assets/resort.webp'

const experiences = [
  { title: 'A coastal morning', text: 'Wake up to sea views and terrace breakfasts.', category: 'Coastal', image: santorini },
  { title: 'The quiet escape', text: 'Find a cabin for fireside evenings and slow days.', category: 'Cabins', image: alpine },
  { title: 'Island afternoons', text: 'Explore stays with pools and open-air living.', category: 'Islands', image: resort },
]
const collections = [
  { title: 'Architectural stays', text: 'Distinctive forms and considered interiors.', category: 'Design Icons', image: interior },
  { title: 'Private pool villas', text: 'Space to unwind in your own outdoor retreat.', category: 'Villas', image: pool },
  { title: 'Historic hideaways', text: 'Courtyards and character in historic settings.', category: 'Historic Riads', image: interior },
]
export function DiscoveryCollections({ kind, onChoose }: {
  kind: 'experiences' | 'collections'; onChoose: (category: string) => void
}) {
  const items = kind === 'experiences' ? experiences : collections
  return <section className="discovery-page">
    <div className="eyebrow"><Compass size={15} /> THE HAVENLY EDIT</div>
    <h1>{kind === 'experiences' ? 'Explore experiences' : 'Curated collections'}</h1>
    <p>{kind === 'experiences' ? 'Choose a mood and discover stays for the moments you want.' : 'Thoughtfully grouped stays for every kind of journey.'}</p>
    <div className="discovery-grid">{items.map(item => <button className="discovery-card" key={item.title} onClick={() => onChoose(item.category)}>
      <img src={item.image} alt="" /><span><strong>{item.title}</strong><small>{item.text}</small><b>Explore stays <ArrowUpRight size={15} /></b></span>
    </button>)}</div>
  </section>
}
