/**
 * Looks up how much sun one roof gets, from Google's Solar API. Server only, so the key stays private.
 *
 * Google's yearly energy already counts shade from trees and buildings. It leaves out equipment losses and snow.
 * Google's terms allow keeping its answers for up to 30 days, so only our own estimate goes to the CRM.
 */
import { AVERAGE_ROOF_KWH_PER_KW, Roof } from './estimate';

const URL = 'https://solar.googleapis.com/v1/buildingInsights:findClosest';
const FIELDS =
  'boundingBox,solarPotential(maxSunshineHoursPerYear,maxArrayPanelsCount,panelCapacityWatts,solarPanelConfigs(panelsCount,yearlyEnergyDcKwh))';

/** Google's own figure for equipment losses in US homes: developers.google.com/maps/documentation/solar/calculate-costs-us */
const DC_TO_AC = 0.85;

/**
 * Yearly power lost to snow on panels tilted 20 degrees: Portland 5.6%, Caribou 14.4%.
 * NREL TP-6A20-68705. Aroostook County zips use the second one.
 */
const snowLoss = (zip: string) => (zip.startsWith('047') ? 0.144 : 0.056);

/** About 20 meters, for a pin placed just off the edge of the roof */
const PIN_MARGIN = 0.0002;

interface LatLng { latitude: number; longitude: number }
interface PanelLayout { panelsCount: number; yearlyEnergyDcKwh: number }
interface BuildingInsights {
  boundingBox?: { sw: LatLng; ne: LatLng };
  solarPotential?: {
    maxSunshineHoursPerYear?: number;
    maxArrayPanelsCount?: number;
    panelCapacityWatts?: number;
    solarPanelConfigs?: PanelLayout[];
  };
}

/** Null when Google has nothing for this spot, the lookup isn't set up, or the pin isn't on a building. */
export async function lookUpRoof(lat: number, lng: number, zip: string, kwhPerYear: number): Promise<Roof | null> {
  const key = process.env.GOOGLE_SOLAR_API_KEY;
  const inMaine = lat > 42.9 && lat < 47.5 && lng > -71.2 && lng < -66.8;
  if (!key || !inMaine) return null;

  let building: BuildingInsights;
  try {
    const query = new URLSearchParams({
      'location.latitude': lat.toFixed(5),
      'location.longitude': lng.toFixed(5),
      requiredQuality: 'MEDIUM',
      fields: FIELDS,
    });
    const response = await fetch(`${URL}?${query}`, {
      headers: { 'X-Goog-Api-Key': key },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Google answered ${response.status}`);
    building = await response.json();
  } catch (error) {
    console.error('Roof lookup failed:', error instanceof Error ? error.message : 'unknown error');
    return null;
  }

  // Google answers with the nearest building, which can be a neighbor's
  const box = building.boundingBox;
  const onBuilding =
    box &&
    lat > box.sw.latitude - PIN_MARGIN && lat < box.ne.latitude + PIN_MARGIN &&
    lng > box.sw.longitude - PIN_MARGIN && lng < box.ne.longitude + PIN_MARGIN;
  const sun = building.solarPotential;
  const layouts = sun?.solarPanelConfigs;
  if (!onBuilding || !sun?.panelCapacityWatts || !layouts?.length) return null;

  // Layouts go from the sunniest few panels up to a full roof. Take the first that covers the home.
  const afterSnow = 1 - snowLoss(zip);
  const makes = (layout: PanelLayout) => layout.yearlyEnergyDcKwh * DC_TO_AC * afterSnow;
  const layout = layouts.find((option) => makes(option) >= kwhPerYear) ?? layouts[layouts.length - 1];
  const kwhPerKw = makes(layout) / ((layout.panelsCount * sun.panelCapacityWatts) / 1000);

  return {
    kwhPerKw: Math.round(kwhPerKw),
    // Google's panels are about the same size as the 440 watt ones we price
    maxPanels: sun.maxArrayPanelsCount || layouts[layouts.length - 1].panelsCount,
    sunHours: Math.round(sun.maxSunshineHoursPerYear || 0),
    // The same snow falls on the average roof, so it's left out of both sides
    comparedToAverage: kwhPerKw / afterSnow / AVERAGE_ROOF_KWH_PER_KW - 1,
  };
}
