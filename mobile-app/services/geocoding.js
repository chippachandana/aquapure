// OpenStreetMap Nominatim: free and keyless. Its usage policy allows at most one
// request per second, so we only call it when the user finishes an action.
const BASE = 'https://nominatim.openstreetmap.org';
const headers = { 'User-Agent': 'AquaPureDemo/1.0', 'Accept-Language': 'en' };

async function request(path) {
  const response = await fetch(BASE + path, { headers });
  if (!response.ok) throw new Error('The map service is busy. Please type the address instead.');
  return response.json();
}

export async function addressFromCoordinates(latitude, longitude) {
  const result = await request(`/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${latitude}&lon=${longitude}`);
  const parts = result.address || {};
  const first = (...keys) => keys.map((key) => parts[key]).find(Boolean) || '';
  return {
    line1: [first('house_number'), first('building', 'amenity', 'shop'), first('road', 'pedestrian', 'residential')].filter(Boolean).join(', '),
    area: first('suburb', 'neighbourhood', 'quarter', 'village', 'city_district'),
    city: first('city', 'town', 'municipality', 'county', 'state_district'),
    state: first('state'),
    pincode: (first('postcode').match(/\d{6}/) || [''])[0],
    latitude,
    longitude,
  };
}

export async function searchPlace(text) {
  const [place] = await request(`/search?format=jsonv2&limit=1&countrycodes=in&q=${encodeURIComponent(text)}`);
  if (!place) throw new Error('Place not found. Try a nearby landmark or area name.');
  return { latitude: Number(place.lat), longitude: Number(place.lon) };
}
