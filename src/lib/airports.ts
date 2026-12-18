import type { Location } from "./types";

const airport = (
  iataCode: string,
  name: string,
  city: string,
  country: string,
  latitude: number,
  longitude: number,
): Location => ({
  id: `A${iataCode}`,
  iataCode,
  name,
  city,
  country,
  subType: "AIRPORT",
  latitude,
  longitude,
});

export const AIRPORTS: Location[] = [
  airport("JFK", "John F. Kennedy International", "New York", "United States", 40.6413, -73.7781),
  airport("EWR", "Newark Liberty International", "Newark", "United States", 40.6895, -74.1745),
  airport("BOS", "Logan International", "Boston", "United States", 42.3656, -71.0096),
  airport("IAD", "Washington Dulles International", "Washington", "United States", 38.9531, -77.4565),
  airport("ATL", "Hartsfield–Jackson International", "Atlanta", "United States", 33.6407, -84.4277),
  airport("MIA", "Miami International", "Miami", "United States", 25.7959, -80.287),
  airport("ORD", "O'Hare International", "Chicago", "United States", 41.9742, -87.9073),
  airport("DFW", "Dallas Fort Worth International", "Dallas", "United States", 32.8998, -97.0403),
  airport("IAH", "George Bush Intercontinental", "Houston", "United States", 29.9844, -95.4071),
  airport("DEN", "Denver International", "Denver", "United States", 39.8561, -104.6737),
  airport("LAS", "Harry Reid International", "Las Vegas", "United States", 36.084, -115.1537),
  airport("LAX", "Los Angeles International", "Los Angeles", "United States", 33.9416, -118.4085),
  airport("SFO", "San Francisco International", "San Francisco", "United States", 37.7749, -122.4194),
  airport("SEA", "Seattle–Tacoma International", "Seattle", "United States", 47.4502, -122.3088),
  airport("YYZ", "Toronto Pearson International", "Toronto", "Canada", 43.6777, -79.6248),
  airport("YVR", "Vancouver International", "Vancouver", "Canada", 49.1967, -123.1815),
  airport("MEX", "Benito Juárez International", "Mexico City", "Mexico", 19.4363, -99.0721),
  airport("BOG", "El Dorado International", "Bogotá", "Colombia", 4.7016, -74.1469),
  airport("GRU", "São Paulo Guarulhos International", "São Paulo", "Brazil", -23.4356, -46.4731),
  airport("EZE", "Ministro Pistarini International", "Buenos Aires", "Argentina", -34.8222, -58.5358),
  airport("LHR", "Heathrow", "London", "United Kingdom", 51.47, -0.4543),
  airport("LGW", "Gatwick", "London", "United Kingdom", 51.1537, -0.1821),
  airport("CDG", "Charles de Gaulle", "Paris", "France", 49.0097, 2.5479),
  airport("ORY", "Orly", "Paris", "France", 48.7262, 2.3652),
  airport("AMS", "Schiphol", "Amsterdam", "Netherlands", 52.3105, 4.7683),
  airport("FRA", "Frankfurt Airport", "Frankfurt", "Germany", 50.0379, 8.5622),
  airport("MUC", "Munich Airport", "Munich", "Germany", 48.3538, 11.7861),
  airport("MAD", "Adolfo Suárez Madrid–Barajas", "Madrid", "Spain", 40.4719, -3.5626),
  airport("BCN", "Josep Tarradellas Barcelona–El Prat", "Barcelona", "Spain", 41.2974, 2.0833),
  airport("FCO", "Leonardo da Vinci–Fiumicino", "Rome", "Italy", 41.8003, 12.2389),
  airport("ZRH", "Zurich Airport", "Zurich", "Switzerland", 47.4647, 8.5492),
  airport("IST", "Istanbul Airport", "Istanbul", "Türkiye", 41.2753, 28.7519),
  airport("CAI", "Cairo International", "Cairo", "Egypt", 30.1219, 31.4056),
  airport("JNB", "O. R. Tambo International", "Johannesburg", "South Africa", -26.1367, 28.2411),
  airport("DXB", "Dubai International", "Dubai", "United Arab Emirates", 25.2532, 55.3657),
  airport("AUH", "Zayed International", "Abu Dhabi", "United Arab Emirates", 24.433, 54.6511),
  airport("DOH", "Hamad International", "Doha", "Qatar", 25.2731, 51.6081),
  airport("DEL", "Indira Gandhi International", "Delhi", "India", 28.5562, 77.1),
  airport("BOM", "Chhatrapati Shivaji Maharaj International", "Mumbai", "India", 19.0896, 72.8656),
  airport("BKK", "Suvarnabhumi", "Bangkok", "Thailand", 13.69, 100.7501),
  airport("SIN", "Changi", "Singapore", "Singapore", 1.3644, 103.9915),
  airport("HKG", "Hong Kong International", "Hong Kong", "Hong Kong", 22.308, 113.9185),
  airport("PVG", "Shanghai Pudong International", "Shanghai", "China", 31.1443, 121.8083),
  airport("ICN", "Incheon International", "Seoul", "South Korea", 37.4602, 126.4407),
  airport("HND", "Haneda", "Tokyo", "Japan", 35.5494, 139.7798),
  airport("NRT", "Narita International", "Tokyo", "Japan", 35.772, 140.3929),
  airport("SYD", "Sydney Kingsford Smith", "Sydney", "Australia", -33.9399, 151.1753),
  airport("MEL", "Melbourne Airport", "Melbourne", "Australia", -37.669, 144.841),
  airport("AKL", "Auckland Airport", "Auckland", "New Zealand", -37.0082, 174.785),
];

export const AIRPORT_BY_IATA = new Map(AIRPORTS.map((airport) => [airport.iataCode, airport]));

export function getAirport(iataCode: string): Location | undefined {
  return AIRPORT_BY_IATA.get(iataCode.toUpperCase());
}

export function searchAirports(query: string, limit = 8): Location[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return AIRPORTS.slice(0, limit);
  }

  return AIRPORTS.filter((airport) =>
    [airport.iataCode, airport.name, airport.city, airport.country].some((value) =>
      value.toLowerCase().includes(normalized),
    ),
  )
    .sort((a, b) => {
      const rank = (airport: Location) => {
        if (airport.iataCode.toLowerCase() === normalized) {
          return 0;
        }
        if (airport.iataCode.toLowerCase().startsWith(normalized)) {
          return 1;
        }
        if (airport.city.toLowerCase().startsWith(normalized)) {
          return 2;
        }
        if (airport.name.toLowerCase().startsWith(normalized)) {
          return 3;
        }
        return 4;
      };
      const rankDifference = rank(a) - rank(b);
      return rankDifference || a.city.localeCompare(b.city);
    })
    .slice(0, limit);
}
