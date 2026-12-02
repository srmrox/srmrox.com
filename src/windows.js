// Views outside the window: one picture per city or country, in images/window/<id>.webp.
// The visitor's city picks a city view; otherwise their country's view; otherwise the plain night hills.
//
// Add a view: make a night picture of a landmark (about 830 x 1090 px, nothing in front of it),
// save it as images/window/<id>.webp and add one line here.
//   id      file name
//   cc      two-letter country code
//   cities  city names that pick this view (leave empty for the country's default view)
//   label   hover text
export const WINDOWS = [
  { id: "pk-lahore", cc: "PK", cities: ["Lahore"], label: "Lahore, Pakistan" },
  { id: "pk-karachi", cc: "PK", cities: ["Karachi"], label: "Karachi, Pakistan" },
  { id: "pk-islamabad", cc: "PK", cities: ["Islamabad", "Rawalpindi"], label: "Islamabad, Pakistan" },
  { id: "pk", cc: "PK", cities: [], label: "Lahore, Pakistan" },
  { id: "in-delhi", cc: "IN", cities: ["Delhi", "New Delhi"], label: "New Delhi, India" },
  { id: "in-mumbai", cc: "IN", cities: ["Mumbai"], label: "Mumbai, India" },
  { id: "in", cc: "IN", cities: [], label: "Agra, India" },
  { id: "bd", cc: "BD", cities: [], label: "Dhaka, Bangladesh" },
  { id: "ae-dubai", cc: "AE", cities: ["Dubai"], label: "Dubai, UAE" },
  { id: "ae", cc: "AE", cities: [], label: "Abu Dhabi, UAE" },
  { id: "sa", cc: "SA", cities: [], label: "Riyadh, Saudi Arabia" },
  { id: "qa", cc: "QA", cities: [], label: "Doha, Qatar" },
  { id: "tr", cc: "TR", cities: [], label: "Istanbul, Turkey" },
  { id: "eg", cc: "EG", cities: [], label: "Cairo, Egypt" },
  { id: "gb", cc: "GB", cities: [], label: "London, UK" },
  { id: "ie", cc: "IE", cities: [], label: "Dublin, Ireland" },
  { id: "fr", cc: "FR", cities: [], label: "Paris, France" },
  { id: "de", cc: "DE", cities: [], label: "Berlin, Germany" },
  { id: "nl", cc: "NL", cities: [], label: "Amsterdam, Netherlands" },
  { id: "it", cc: "IT", cities: [], label: "Rome, Italy" },
  { id: "es-barcelona", cc: "ES", cities: ["Barcelona"], label: "Barcelona, Spain" },
  { id: "es", cc: "ES", cities: [], label: "Madrid, Spain" },
  { id: "pt", cc: "PT", cities: [], label: "Lisbon, Portugal" },
  { id: "no", cc: "NO", cities: [], label: "Oslo, Norway" },
  { id: "se", cc: "SE", cities: [], label: "Stockholm, Sweden" },
  { id: "dk", cc: "DK", cities: [], label: "Copenhagen, Denmark" },
  { id: "ch", cc: "CH", cities: [], label: "Zermatt, Switzerland" },
  { id: "gr", cc: "GR", cities: [], label: "Athens, Greece" },
  { id: "ru", cc: "RU", cities: [], label: "Moscow, Russia" },
  { id: "us-sf", cc: "US", cities: ["San Francisco", "Oakland", "Daly City", "Sausalito"], label: "San Francisco, USA" },
  { id: "us-seattle", cc: "US", cities: ["Seattle", "Bellevue", "Tacoma"], label: "Seattle, USA" },
  { id: "us-chicago", cc: "US", cities: ["Chicago"], label: "Chicago, USA" },
  { id: "us-la", cc: "US", cities: ["Los Angeles", "Santa Monica", "Pasadena", "Burbank", "Glendale"], label: "Los Angeles, USA" },
  { id: "us-dc", cc: "US", cities: ["Washington", "Arlington", "Alexandria"], label: "Washington DC, USA" },
  { id: "us", cc: "US", cities: [], label: "New York, USA" },
  { id: "ca", cc: "CA", cities: [], label: "Toronto, Canada" },
  { id: "mx", cc: "MX", cities: [], label: "Mexico City, Mexico" },
  { id: "br", cc: "BR", cities: [], label: "Rio de Janeiro, Brazil" },
  { id: "ar", cc: "AR", cities: [], label: "Buenos Aires, Argentina" },
  { id: "jp", cc: "JP", cities: [], label: "Tokyo, Japan" },
  { id: "cn-beijing", cc: "CN", cities: ["Beijing"], label: "Beijing, China" },
  { id: "cn", cc: "CN", cities: [], label: "Shanghai, China" },
  { id: "kr", cc: "KR", cities: [], label: "Seoul, South Korea" },
  { id: "sg", cc: "SG", cities: [], label: "Singapore" },
  { id: "my", cc: "MY", cities: [], label: "Kuala Lumpur, Malaysia" },
  { id: "id", cc: "ID", cities: [], label: "Jakarta, Indonesia" },
  { id: "th", cc: "TH", cities: [], label: "Bangkok, Thailand" },
  { id: "au", cc: "AU", cities: [], label: "Sydney, Australia" },
  { id: "nz", cc: "NZ", cities: [], label: "Auckland, New Zealand" },
  { id: "za", cc: "ZA", cities: [], label: "Cape Town, South Africa" },
];

export function pickWindow(place) {
  if (!place || !place.cc) return null;
  const cc = place.cc.toUpperCase(), city = (place.city || "").toLowerCase();
  const inCountry = WINDOWS.filter((w) => w.cc === cc);
  return inCountry.find((w) => w.cities.some((c) => c.toLowerCase() === city)) ||
    inCountry.find((w) => !w.cities.length) || null;
}
