import { Wifi, Car, Flame, Waves, Utensils, PawPrint, Bath, Zap, Droplet, Footprints,
  Mountain, WavesLadder, Cross, Shield, CookingPot, Thermometer, ShowerHead, Check } from 'lucide-react';

const icons = {
  WiFi: Wifi, Parking: Car, Bonfire: Flame, 'Swimming Pool': WavesLadder, 'Food Available': Utensils,
  'Pet Friendly': PawPrint, Bathroom: Bath, Electricity: Zap, 'Drinking Water': Droplet, Hiking: Footprints,
  'Mountain View': Mountain, 'River View': Waves, 'First Aid': Cross, Security: Shield,
  BBQ: CookingPot, 'Hot Water': Thermometer, Toilets: Bath, Showers: ShowerHead, 'Fire Pit': Flame,
};

export default function Amenities({ items, selected }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
    {items.map(name => {
      const Icon = icons[name] || Check;
      const content = <><Icon className="shrink-0 text-forest" size={20} />{name}</>;
      return selected ? <label key={name} className="amenity cursor-pointer has-checked:border-forest has-checked:bg-green-50">
        <input type="checkbox" name="amenities" value={name} defaultChecked={selected.includes(name)} />{content}
      </label> : <div className="amenity" key={name}>{content}</div>;
    })}
  </div>;
}
