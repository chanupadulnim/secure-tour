export type PoliceStation = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  address: string;
};

const OVERPASS_SERVERS = [
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.vk.com/osm/tools/overpass/api/interpreter",
];

export async function getNearbyPoliceStations(
  latitude: number,
  longitude: number,
  radius = 10000,
): Promise<PoliceStation[]> {
  const query = `
    [out:json][timeout:30];
    nwr(around:${radius},${latitude},${longitude})
      ["amenity"="police"];
    out center tags;
  `;

  let lastError: unknown;

  for (const server of OVERPASS_SERVERS) {
    try {
      const response = await fetch(server, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: `data=${encodeURIComponent(query)}`,
      });

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }

      const data = await response.json();

      if (!Array.isArray(data.elements)) {
        throw new Error("Invalid response from police station service.");
      }

      const stations: PoliceStation[] = data.elements
        .map((element: any) => {
          const lat = element.lat ?? element.center?.lat;
          const lon = element.lon ?? element.center?.lon;
          const tags = element.tags ?? {};

          if (typeof lat !== "number" || typeof lon !== "number") {
            return null;
          }

          const address = [tags["addr:street"], tags["addr:city"]]
            .filter(Boolean)
            .join(", ");

          return {
            id: `${element.type}-${element.id}`,
            name: tags.name || tags["name:en"] || "Police Station",
            latitude: lat,
            longitude: lon,
            address: address || "Address not available",
          };
        })
        .filter(
          (station: PoliceStation | null): station is PoliceStation =>
            station !== null,
        );

      return stations;
    } catch (error) {
      lastError = error;
    }
  }

  console.error("Police station search failed:", lastError);

  throw new Error(
    "All available OpenStreetMap servers failed. Please try again.",
  );
}
