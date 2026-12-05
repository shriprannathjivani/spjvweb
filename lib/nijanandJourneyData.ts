// src/data/nijanandJourneyData.ts

export interface JourneyItem {
  id: string;
  title: string;
  subtitle: string;
  era: string;
  description: string;
  image: string;
  color: string;
  cmyk: string;
  rgb: string;
  hex: string;
  pms: string;
}

export const nijanandJourneyData: JourneyItem[] = [
  {
    id: "mahakaran",
    title: "Golden",
    subtitle: "The Divine Game",
    era: "Mahakaran",
    description: "Aksharatit created the game of Maya to show souls the contrast between separation and eternal love.",
    image: "/shrijigame/history/history1.jpg",
    color: "#feca4f",
    cmyk: "0, 20, 69, 0",
    rgb: "254, 202, 79",
    hex: "FECA4F",
    pms: "PMS 135 C"
  },
  {
    id: "yugas",
    title: "Cosmic",
    subtitle: "Cycle of Four Yugas",
    era: "Sat – Kali Yuga",
    description: "History progressed through the four Yugas, preparing humanity for the ultimate era of spiritual awakening.",
    image: "/shrijigame/history/history2.jpg",
    color: "#93c5fd",
    cmyk: "40, 15, 0, 0",
    rgb: "147, 197, 253",
    hex: "93C5FD",
    pms: "PMS 2707 C"
  },
  {
    id: "vraj",
    title: "Emerald",
    subtitle: "Vraj Leela",
    era: "Dwapara Era",
    description: "The first active phase of the divine journey unfolding in the Kaalmaya universe for 11 years and 52 days.",
    image: "/shrijigame/history/history3.jpg",
    color: "#6ee7b7",
    cmyk: "50, 0, 40, 0",
    rgb: "110, 231, 183",
    hex: "6EE7B7",
    pms: "PMS 3375 C"
  },
  {
    id: "raas",
    title: "Vivid",
    subtitle: "Maha Raas",
    era: "Yogmaya Realm",
    description: "Souls directly experienced the deep dynamics of Virah (separation) and Vilas (divine union).",
    image: "/shrijigame/history/history4.jpg",
    color: "#d8b4fe",
    cmyk: "15, 30, 0, 0",
    rgb: "216, 180, 254",
    hex: "D8B4FE",
    pms: "PMS 2635 C"
  }
];