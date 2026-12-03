/**
 * GlucoWise Live Device Geolocation & Healthcare Facility Proximity Service
 *
 * Implements real GPS device tracking via Web Geolocation API with reverse geocoding
 * and distance calculation (Haversine formula) to connect metabolic patients to the
 * nearest accredited diabetes clinics and tertiary hospitals across Nigeria and beyond.
 */

export interface DeviceLocation {
  latitude: number
  longitude: number
  accuracy?: number
  city?: string
  state?: string
  country?: string
  displayName?: string
  timestamp: number
  isLiveGPS: boolean
}

export interface HospitalRecord {
  id: string
  name: string
  state: string
  city: string
  area: string
  type: string
  latitude: number
  longitude: number
  phone: string
  phoneDisplay: string
  hasEndocrinology: boolean
  emergency247: boolean
  distanceKm?: number
}

const STORAGE_KEY = "glucowise_user_location_v1"

// Default initial location: Lagos, Nigeria (Yabatech research baseline)
export const DEFAULT_LOCATION: DeviceLocation = {
  latitude: 6.5186,
  longitude: 3.3711,
  city: "Yaba, Lagos",
  state: "Lagos",
  country: "Nigeria",
  displayName: "Yaba, Lagos State, Nigeria",
  timestamp: Date.now(),
  isLiveGPS: false,
}

// Comprehensive registry of accredited tertiary teaching hospitals and metabolic centers across Nigeria
export const NIGERIAN_HOSPITALS: HospitalRecord[] = [
  // LAGOS STATE
  {
    id: "fmc-ebute-metta",
    name: "Federal Medical Centre (FMC), Ebute-Metta",
    state: "Lagos",
    city: "Ebute-Metta",
    area: "Railway Compound, Ebute-Metta, Lagos",
    type: "Tertiary Federal Hospital · Comprehensive Diabetes Clinic",
    latitude: 6.4883,
    longitude: 3.3768,
    phone: "+23417740808",
    phoneDisplay: "+234 1 774 0808",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "luth-surulere",
    name: "Lagos University Teaching Hospital (LUTH)",
    state: "Lagos",
    city: "Surulere",
    area: "Ishaga Road, Idi-Araba, Surulere, Lagos",
    type: "Teaching Hospital · Advanced Endocrinology & Diabetic Foot Care",
    latitude: 6.5222,
    longitude: 3.3567,
    phone: "+23418974444",
    phoneDisplay: "+234 1 897 4444",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "lasuth-ikeja",
    name: "Lagos State University Teaching Hospital (LASUTH)",
    state: "Lagos",
    city: "Ikeja",
    area: "1-5 Oba Akinjobi Way, GRA, Ikeja, Lagos",
    type: "Metabolic Center · Ayinke House · 24/7 Acute Triage",
    latitude: 6.5925,
    longitude: 3.3444,
    phone: "+23414974531",
    phoneDisplay: "+234 1 497 4531",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "general-hospital-lagos",
    name: "General Hospital Lagos (Odan Marina)",
    state: "Lagos",
    city: "Lagos Island",
    area: "1-3 Broad Street, Lagos Island",
    type: "Secondary Specialist Hospital · Chronic Disease Center",
    latitude: 6.4523,
    longitude: 3.3932,
    phone: "+23412630134",
    phoneDisplay: "+234 1 263 0134",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "gbagada-general-hospital",
    name: "Gbagada General Hospital",
    state: "Lagos",
    city: "Gbagada",
    area: "Hospital Road, Gbagada, Lagos",
    type: "Specialist Hospital · Renal & Metabolic Care Unit",
    latitude: 6.5562,
    longitude: 3.3871,
    phone: "+23417740200",
    phoneDisplay: "+234 1 774 0200",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "st-nicholas-hospital",
    name: "St. Nicholas Hospital",
    state: "Lagos",
    city: "Lagos Island",
    area: "57 Campbell Street, Lagos Island & Victoria Island",
    type: "Premier Private Center · Dialysis & Endocrinology",
    latitude: 6.4533,
    longitude: 3.3942,
    phone: "+2348035251295",
    phoneDisplay: "+234 803 525 1295",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "reddington-hospital",
    name: "Reddington Hospital",
    state: "Lagos",
    city: "Victoria Island",
    area: "12 Idowu Martins St, Victoria Island & GRA Ikeja",
    type: "Cardiovascular & Metabolic Prevention · 24/7 Ambulance",
    latitude: 6.4294,
    longitude: 3.4219,
    phone: "+23412715340",
    phoneDisplay: "+234 1 271 5340",
    hasEndocrinology: true,
    emergency247: true,
  },

  // ABUJA / FEDERAL CAPITAL TERRITORY (FCT)
  {
    id: "national-hospital-abuja",
    name: "National Hospital Abuja",
    state: "Abuja",
    city: "Central Area",
    area: "Plot 132, Central Business District, Garki, Abuja",
    type: "Apex Federal Tertiary Hospital · Department of Internal Medicine & Endocrinology",
    latitude: 9.0435,
    longitude: 7.4721,
    phone: "+23492348500",
    phoneDisplay: "+234 9 234 8500",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "uath-gwagwalada",
    name: "University of Abuja Teaching Hospital (UATH)",
    state: "Abuja",
    city: "Gwagwalada",
    area: "Lokoja-Abuja Expressway, Gwagwalada, Abuja",
    type: "Teaching Hospital · Comprehensive Diabetic Complications Unit",
    latitude: 8.9431,
    longitude: 7.0864,
    phone: "+23498820011",
    phoneDisplay: "+234 9 882 0011",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "asokoro-district-hospital",
    name: "Asokoro District Hospital",
    state: "Abuja",
    city: "Asokoro",
    area: "Nelson Mandela Street, Asokoro, Abuja",
    type: "District Specialist Hospital · Glycemic Wellness & Nutrition Unit",
    latitude: 9.0478,
    longitude: 7.5264,
    phone: "+23493141122",
    phoneDisplay: "+234 9 314 1122",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "maitama-district-hospital",
    name: "Maitama District Hospital",
    state: "Abuja",
    city: "Maitama",
    area: "Aguiyi Ironsi Street, Maitama, Abuja",
    type: "Specialist Hospital · 24/7 Acute Metabolic Triage",
    latitude: 9.0833,
    longitude: 7.4947,
    phone: "+23494132211",
    phoneDisplay: "+234 9 413 2211",
    hasEndocrinology: true,
    emergency247: true,
  },

  // OYO STATE (IBADAN)
  {
    id: "uch-ibadan",
    name: "University College Hospital (UCH) Ibadan",
    state: "Oyo",
    city: "Ibadan",
    area: "Queen Elizabeth Road, Oritamefa, Ibadan",
    type: "Premier Teaching Hospital · Center of Excellence in Endocrinology & Diabetes",
    latitude: 7.4042,
    longitude: 3.9038,
    phone: "+23422410088",
    phoneDisplay: "+234 2 241 0088",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "adeoyo-hospital-ibadan",
    name: "Adeoyo State Hospital",
    state: "Oyo",
    city: "Ibadan",
    area: "Ring Road / Yemetu, Ibadan",
    type: "State Specialist Hospital · Metabolic Screening Center",
    latitude: 7.3789,
    longitude: 3.8765,
    phone: "+23422315544",
    phoneDisplay: "+234 2 231 5544",
    hasEndocrinology: true,
    emergency247: true,
  },

  // RIVERS STATE (PORT HARCOURT)
  {
    id: "upth-port-harcourt",
    name: "University of Port Harcourt Teaching Hospital (UPTH)",
    state: "Rivers",
    city: "Port Harcourt",
    area: "East-West Road, Alakahia, Port Harcourt",
    type: "Federal Teaching Hospital · Endocrinology & Diabetes Care Center",
    latitude: 4.8988,
    longitude: 6.9247,
    phone: "+23484462100",
    phoneDisplay: "+234 84 462 100",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "rsuth-port-harcourt",
    name: "Rivers State University Teaching Hospital (RSUTH)",
    state: "Rivers",
    city: "Port Harcourt",
    area: "Harley Street, Old GRA, Port Harcourt",
    type: "State Teaching Hospital · Metabolic Intensive Care",
    latitude: 4.7781,
    longitude: 7.0135,
    phone: "+23484236080",
    phoneDisplay: "+234 84 236 080",
    hasEndocrinology: true,
    emergency247: true,
  },

  // KANO STATE
  {
    id: "akth-kano",
    name: "Aminu Kano Teaching Hospital (AKTH)",
    state: "Kano",
    city: "Kano",
    area: "Zaria Road, Tarauni, Kano",
    type: "Federal Teaching Hospital · Northern Nigeria Diabetes Referral Center",
    latitude: 11.9612,
    longitude: 8.5421,
    phone: "+23464663300",
    phoneDisplay: "+234 64 663 300",
    hasEndocrinology: true,
    emergency247: true,
  },

  // ENUGU STATE
  {
    id: "unth-enugu",
    name: "University of Nigeria Teaching Hospital (UNTH)",
    state: "Enugu",
    city: "Enugu",
    area: "Ituku-Ozalla, Enugu",
    type: "Teaching Hospital · Regional Endocrine & Metabolic Center",
    latitude: 6.3211,
    longitude: 7.4812,
    phone: "+23442258811",
    phoneDisplay: "+234 42 258 811",
    hasEndocrinology: true,
    emergency247: true,
  },

  // KADUNA STATE
  {
    id: "abuth-zaria-kaduna",
    name: "Ahmadu Bello University Teaching Hospital (ABUTH)",
    state: "Kaduna",
    city: "Zaria",
    area: "Shika, Zaria, Kaduna State",
    type: "Federal Teaching Hospital · Endocrine Diagnostic Complex",
    latitude: 11.1667,
    longitude: 7.6333,
    phone: "+23469550011",
    phoneDisplay: "+234 69 550 011",
    hasEndocrinology: true,
    emergency247: true,
  },

  // EDO STATE (BENIN CITY)
  {
    id: "ubth-benin",
    name: "University of Benin Teaching Hospital (UBTH)",
    state: "Edo",
    city: "Benin City",
    area: "Ugbowo, Benin City, Edo State",
    type: "Teaching Hospital · Comprehensive Metabolic Care Unit & Endocrinology",
    latitude: 6.3982,
    longitude: 5.6174,
    phone: "+23452600444",
    phoneDisplay: "+234 52 600 444",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "central-hospital-benin",
    name: "Central Hospital Benin City",
    state: "Edo",
    city: "Benin City",
    area: "Sapele Road, Benin City, Edo State",
    type: "State Specialist Hospital · Diabetes Screening & Acute Metabolic Care",
    latitude: 6.3298,
    longitude: 5.6256,
    phone: "+23452250123",
    phoneDisplay: "+234 52 250 123",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "stella-obasanjo-hospital",
    name: "Stella Obasanjo Hospital",
    state: "Edo",
    city: "Benin City",
    area: "Country Home Road, Off Sapele Road, Benin City, Edo State",
    type: "Specialist Secondary Hospital · Glycemic Wellness & Chronic Care",
    latitude: 6.2991,
    longitude: 5.6412,
    phone: "+2348037112233",
    phoneDisplay: "+234 803 711 2233",
    hasEndocrinology: true,
    emergency247: true,
  },
  {
    id: "edo-specialist-hospital",
    name: "Edo Specialist Hospital",
    state: "Edo",
    city: "Benin City",
    area: "Sapele Road, Benin City, Edo State",
    type: "Multi-Specialist Hospital · 24/7 Diagnostics & Diabetes Consultation",
    latitude: 6.3312,
    longitude: 5.6241,
    phone: "+2348100003344",
    phoneDisplay: "+234 810 000 3344",
    hasEndocrinology: true,
    emergency247: true,
  },

  // OGUN STATE
  {
    id: "fmc-abeokuta",
    name: "Federal Medical Centre (FMC) Abeokuta",
    state: "Ogun",
    city: "Abeokuta",
    area: "Bisi Onabanjo Way, Idi-Aba, Abeokuta",
    type: "Tertiary Federal Hospital · Diabetes Education & Support Clinic",
    latitude: 7.1557,
    longitude: 3.3456,
    phone: "+23439240400",
    phoneDisplay: "+234 39 240 400",
    hasEndocrinology: true,
    emergency247: true,
  },
]

/**
 * Calculates great-circle distance between two GPS coordinates in kilometers (Haversine formula).
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371 // Earth's mean radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * Fallback coordinate bounding box reverse lookup for major Nigerian states.
 */
function estimateLocationFromCoordinates(
  lat: number,
  lon: number
): { city: string; state: string; country: string; displayName: string } {
  // Lagos area approx: lat 6.3 - 6.7, lon 3.1 - 3.7
  if (lat >= 6.3 && lat <= 6.7 && lon >= 3.1 && lon <= 3.7) {
    return {
      city: "Lagos",
      state: "Lagos",
      country: "Nigeria",
      displayName: "Lagos, Lagos State, Nigeria",
    }
  }

  // Abuja / FCT approx: lat 8.7 - 9.3, lon 7.1 - 7.7
  if (lat >= 8.7 && lat <= 9.3 && lon >= 7.1 && lon <= 7.7) {
    return {
      city: "Abuja",
      state: "Abuja",
      country: "Nigeria",
      displayName: "Abuja, Federal Capital Territory, Nigeria",
    }
  }

  // Oyo / Ibadan approx: lat 7.1 - 7.7, lon 3.6 - 4.2
  if (lat >= 7.1 && lat <= 7.7 && lon >= 3.6 && lon <= 4.2) {
    return {
      city: "Ibadan",
      state: "Oyo",
      country: "Nigeria",
      displayName: "Ibadan, Oyo State, Nigeria",
    }
  }

  // Rivers / Port Harcourt approx: lat 4.5 - 5.2, lon 6.7 - 7.3
  if (lat >= 4.5 && lat <= 5.2 && lon >= 6.7 && lon <= 7.3) {
    return {
      city: "Port Harcourt",
      state: "Rivers",
      country: "Nigeria",
      displayName: "Port Harcourt, Rivers State, Nigeria",
    }
  }

  // Kano approx: lat 11.7 - 12.3, lon 8.2 - 8.8
  if (lat >= 11.7 && lat <= 12.3 && lon >= 8.2 && lon <= 8.8) {
    return {
      city: "Kano",
      state: "Kano",
      country: "Nigeria",
      displayName: "Kano, Kano State, Nigeria",
    }
  }

  // Enugu approx: lat 6.1 - 6.6, lon 7.2 - 7.7
  if (lat >= 6.1 && lat <= 6.6 && lon >= 7.2 && lon <= 7.7) {
    return {
      city: "Enugu",
      state: "Enugu",
      country: "Nigeria",
      displayName: "Enugu, Enugu State, Nigeria",
    }
  }

  // Kaduna approx: lat 10.3 - 11.4, lon 7.2 - 7.9
  if (lat >= 10.3 && lat <= 11.4 && lon >= 7.2 && lon <= 7.9) {
    return {
      city: "Kaduna",
      state: "Kaduna",
      country: "Nigeria",
      displayName: "Kaduna, Kaduna State, Nigeria",
    }
  }

  // Edo State / Benin City approx: lat 5.8 - 7.5, lon 5.0 - 6.8
  if (lat >= 5.8 && lat <= 7.5 && lon >= 5.0 && lon <= 6.8) {
    return {
      city: "Benin City",
      state: "Edo",
      country: "Nigeria",
      displayName: "Benin City, Edo State, Nigeria",
    }
  }

  // Ogun / Abeokuta approx: lat 6.9 - 7.4, lon 3.1 - 3.6
  if (lat >= 6.9 && lat <= 7.4 && lon >= 3.1 && lon <= 3.6) {
    return {
      city: "Abeokuta",
      state: "Ogun",
      country: "Nigeria",
      displayName: "Abeokuta, Ogun State, Nigeria",
    }
  }

  // General Nigerian or Global coordinate
  return {
    city: `${lat.toFixed(3)}°N, ${lon.toFixed(3)}°E`,
    state: lat >= 4 && lat <= 14 && lon >= 2.5 && lon <= 14.5 ? "Nigeria" : "Active Location",
    country: lat >= 4 && lat <= 14 && lon >= 2.5 && lon <= 14.5 ? "Nigeria" : "Global",
    displayName: `Coordinates: ${lat.toFixed(4)}, ${lon.toFixed(4)}`,
  }
}

/**
 * Reverse geocodes latitude/longitude via OpenStreetMap Nominatim with timeout and coordinate fallback.
 */
async function reverseGeocode(
  lat: number,
  lon: number
): Promise<{ city?: string; state?: string; country?: string; displayName?: string }> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3500)

    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=14&addressdetails=1`
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "GlucoWise-Healthcare/1.0",
      },
    })
    clearTimeout(timer)

    if (res.ok) {
      const data = await res.json()
      const addr = data.address || {}
      const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.suburb ||
        addr.neighbourhood ||
        addr.county ||
        "Detected City"
      const state = addr.state || addr.region || addr.province || "Lagos"
      const country = addr.country || "Nigeria"
      const displayName = data.display_name || `${city}, ${state}, ${country}`

      return {
        city: `${city}, ${state}`,
        state: state.replace(/\s+State$/i, ""),
        country,
        displayName,
      }
    }
  } catch {
    // network timeout or offline
  }

  return estimateLocationFromCoordinates(lat, lon)
}

/**
 * Retrieves the saved device location from localStorage or default.
 */
export function getSavedLocation(): DeviceLocation {
  if (typeof window === "undefined") return DEFAULT_LOCATION
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed.latitude === "number" && typeof parsed.longitude === "number") {
        return parsed
      }
    }
  } catch {}
  return DEFAULT_LOCATION
}

/**
 * Stores the device location in localStorage.
 */
export function saveLocation(loc: DeviceLocation): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loc))
  } catch {}
}

/**
 * Sets manual state override for users desiring a specific Nigerian location.
 */
export function setManualState(stateName: string): DeviceLocation {
  const stateCoordinates: Record<string, { lat: number; lon: number; city: string }> = {
    Edo: { lat: 6.3350, lon: 5.6037, city: "Benin City, Edo" },
    Lagos: { lat: 6.5186, lon: 3.3711, city: "Yaba, Lagos" },
    Abuja: { lat: 9.0435, lon: 7.4721, city: "Central Area, Abuja" },
    Oyo: { lat: 7.4042, lon: 3.9038, city: "Ibadan, Oyo" },
    Rivers: { lat: 4.8988, lon: 6.9247, city: "Port Harcourt, Rivers" },
    Kano: { lat: 11.9612, lon: 8.5421, city: "Kano, Kano" },
    Enugu: { lat: 6.3211, lon: 7.4812, city: "Enugu, Enugu" },
    Kaduna: { lat: 11.1667, lon: 7.6333, city: "Kaduna, Kaduna" },
    Ogun: { lat: 7.1557, lon: 3.3456, city: "Abeokuta, Ogun" },
  }
  const match = stateCoordinates[stateName] || stateCoordinates["Edo"]
  const loc: DeviceLocation = {
    latitude: match.lat,
    longitude: match.lon,
    city: match.city,
    state: stateName,
    country: "Nigeria",
    displayName: `${match.city}, Nigeria`,
    timestamp: Date.now(),
    isLiveGPS: false,
  }
  saveLocation(loc)
  return loc
}

/**
 * Detects device location via public IP geolocation without needing user GPS permissions.
 */
export async function detectIPLocation(): Promise<DeviceLocation | null> {
  const ipEndpoints = [
    "https://ipapi.co/json/",
    "https://ipwho.is/",
    "https://freeipapi.com/api/json/",
  ]

  for (const endpoint of ipEndpoints) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 2500)
      const res = await fetch(endpoint, { signal: controller.signal })
      clearTimeout(timer)
      if (res.ok) {
        const data = await res.json()
        const lat = data.latitude || data.lat
        const lon = data.longitude || data.lon
        let city = data.city || ""
        let region = data.region || data.region_name || data.state || ""
        const country = data.country_name || data.country || "Nigeria"

        // Normalize Nigerian states
        if (/edo|benin/i.test(region) || /benin/i.test(city)) {
          region = "Edo"
          if (!city) city = "Benin City"
        } else if (/lagos/i.test(region) || /lagos/i.test(city)) {
          region = "Lagos"
        } else if (/abuja|federal\s+capital/i.test(region)) {
          region = "Abuja"
        } else if (/oyo|ibadan/i.test(region)) {
          region = "Oyo"
        } else if (/rivers|port\s+harcourt/i.test(region)) {
          region = "Rivers"
        } else if (/kano/i.test(region)) {
          region = "Kano"
        } else if (/enugu/i.test(region)) {
          region = "Enugu"
        } else if (/kaduna/i.test(region)) {
          region = "Kaduna"
        } else if (/ogun|abeokuta/i.test(region)) {
          region = "Ogun"
        }

        if (typeof lat === "number" && typeof lon === "number") {
          const loc: DeviceLocation = {
            latitude: lat,
            longitude: lon,
            city: city ? `${city}, ${region}` : region,
            state: region.replace(/\s+State$/i, ""),
            country,
            displayName: `${city ? city + ", " : ""}${region}, ${country}`,
            timestamp: Date.now(),
            isLiveGPS: false,
          }
          saveLocation(loc)
          return loc
        }
      }
    } catch {}
  }
  return null
}

/**
 * Requests real live GPS position from the browser's Geolocation API.
 */
export async function requestLiveGPSLocation(): Promise<DeviceLocation> {
  if (typeof window === "undefined" || !("geolocation" in navigator)) {
    return getSavedLocation()
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords
        const geocoded = await reverseGeocode(latitude, longitude)
        const location: DeviceLocation = {
          latitude,
          longitude,
          accuracy,
          city: geocoded.city,
          state: geocoded.state,
          country: geocoded.country,
          displayName: geocoded.displayName,
          timestamp: Date.now(),
          isLiveGPS: true,
        }
        saveLocation(location)
        resolve(location)
      },
      (err) => {
        console.warn("[Location] GPS permission denied or unavailable:", err.message)
        const fallback = getSavedLocation()
        resolve(fallback)
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 60000,
      }
    )
  })
}

/**
 * Returns hospitals sorted by proximity to the provided device location.
 * Optionally filters by state.
 */
export function getHospitalsNearLocation(
  location: DeviceLocation,
  stateFilter?: string
): HospitalRecord[] {
  const targetState = stateFilter || location.state

  const list = NIGERIAN_HOSPITALS.map((h) => {
    const dist = calculateDistanceKm(
      location.latitude,
      location.longitude,
      h.latitude,
      h.longitude
    )
    return { ...h, distanceKm: dist }
  })

  // Sort by distance
  list.sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0))

  if (targetState && targetState !== "All") {
    // Return hospitals in the target state first, followed by others
    const stateMatches = list.filter(
      (h) => h.state.toLowerCase() === targetState.toLowerCase()
    )
    if (stateMatches.length > 0) {
      return stateMatches
    }
  }

  return list
}
