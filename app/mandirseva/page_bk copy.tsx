"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Image from "@/components/BaseImage";
import {
    MapPinHouse,
    School,
    Navigation,
    X,
    Search,
    Phone,
    Copy,
    Check,
    ExternalLink,
    RotateCcw,
    SlidersHorizontal,
    ChevronDown,
    MapPin,
    Sparkles,
} from "lucide-react";
import { temples } from "@/lib/temples";
import { templeAddressesData } from "@/lib/templenamelisting";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { TextAnimate } from "@/components/ui/text-animate";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    APIProvider,
    Map,
    AdvancedMarker,
    InfoWindow
} from "@vis.gl/react-google-maps";

type Temple = {
    id: number;
    name: string;
    address: string;
    image: string;
    lat: number;
    lng: number;
};

type DirectoryEntry = {
    id: number;
    "address1(gujarati)": string;
    "address1(Hindi)": string;
    "address1(english)": string;
    "phone no": string;
};

type TempleAddressItem = {
    id: number;
    "address1(gujarati)": string;
    "address1(Hindi)": string;
    "address1(english)": string;
    "phone no": string;
};

type TempleDirectory = Record<string, DirectoryEntry[]>;

export default function Page() {
    const [selectedTemple, setSelectedTemple] = useState<Temple | null>(null);
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

    const addressGroups = templeAddressesData as unknown as Record<string, TempleAddressItem[]>[];

    const [listingSearch, setListingSearch] = useState("");
    const [selectedListingState, setSelectedListingState] = useState<string>("ALL");
    const [langMode, setLangMode] = useState<"all" | "hi" | "en" | "gu">("all");
    const [onlyWithPhone, setOnlyWithPhone] = useState(false);
    const [stateDropdownOpen, setStateDropdownOpen] = useState(false);
    const [statePickerQuery, setStatePickerQuery] = useState("");
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const stateDropdownRef = useRef<HTMLDivElement | null>(null);

    // Build state metadata with counts sorted by entry count (or original order)
    const stateMetaList = useMemo(() => {
        const counts: Record<string, number> = {};
        for (const group of addressGroups) {
            for (const [stateName, rawItems] of Object.entries(group)) {
                const items = rawItems as TempleAddressItem[] | undefined;
                counts[stateName] = (counts[stateName] ?? 0) + (items?.length ?? 0);
            }
        }
        return Object.entries(counts).map(([name, count]) => ({ name, count }));
    }, [addressGroups]);

    const totalTemplesCount = useMemo(
        () => stateMetaList.reduce((acc, s) => acc + s.count, 0),
        [stateMetaList]
    );

    // Filtered state list inside the state picker popover
    const filteredStateOptions = useMemo(() => {
        const q = statePickerQuery.trim().toLowerCase();
        if (!q) return stateMetaList;
        return stateMetaList.filter((s) => s.name.toLowerCase().includes(q));
    }, [stateMetaList, statePickerQuery]);

    // Close state dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (
                stateDropdownRef.current &&
                !stateDropdownRef.current.contains(e.target as Node)
            ) {
                setStateDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Press "/" to focus search input when not typing in an input
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (
                e.key === "/" &&
                document.activeElement?.tagName !== "INPUT" &&
                document.activeElement?.tagName !== "TEXTAREA"
            ) {
                e.preventDefault();
                searchInputRef.current?.focus();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    // Pre-compute filtered sections & total matching count
    const filteredSections = useMemo(() => {
        const query = listingSearch.trim().toLowerCase();
        let totalMatches = 0;

        const sections = addressGroups.flatMap((group, groupIdx) =>
            Object.entries(group)
                .map(([stateName, items]) => {
                    if (
                        selectedListingState !== "ALL" &&
                        selectedListingState !== stateName
                    ) {
                        return null;
                    }

                    const filteredItems = (items ?? []).filter((item) => {
                        if (onlyWithPhone && !(item["phone no"] ?? "").trim()) {
                            return false;
                        }
                        if (!query) return true;
                        return (
                            stateName.toLowerCase().includes(query) ||
                            String(item.id).includes(query) ||
                            (item["address1(Hindi)"] ?? "").toLowerCase().includes(query) ||
                            (item["address1(english)"] ?? "").toLowerCase().includes(query) ||
                            (item["address1(gujarati)"] ?? "").toLowerCase().includes(query) ||
                            (item["phone no"] ?? "").toLowerCase().includes(query)
                        );
                    });

                    if (filteredItems.length === 0) return null;
                    totalMatches += filteredItems.length;

                    return {
                        key: `${groupIdx}-${stateName}`,
                        stateName,
                        items: filteredItems,
                    };
                })
                .filter((s): s is NonNullable<typeof s> => s !== null)
        );

        return { sections, totalMatches };
    }, [addressGroups, listingSearch, selectedListingState, onlyWithPhone]);

    const hasActiveFilters =
        listingSearch.trim() !== "" ||
        selectedListingState !== "ALL" ||
        onlyWithPhone;

    const resetAllFilters = () => {
        setListingSearch("");
        setSelectedListingState("ALL");
        setOnlyWithPhone(false);
        setLangMode("all");
    };

    const handleCopyAddress = async (key: string, text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedKey(key);
            setTimeout(
                () => setCopiedKey((prev) => (prev === key ? null : prev)),
                1800
            );
        } catch {
            // Fallback ignored
        }
    };

    // Automatically fetch user's live location on mount
    useEffect(() => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setUserLocation({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                    });
                },
                (error) => {
                    console.warn("Geolocation permission denied or error: ", error.message);
                },
                { enableHighAccuracy: true }
            );
        }
    }, []);

    // Default center view covering India/Temples area if none selected
    const defaultCenter = { lat: 24.7176, lng: 80.2034 };

    // Track the camera position and zoom state for the map
    const [cameraState, setCameraState] = useState({
        center: defaultCenter,
        zoom: 5,
    });

    // Update camera state whenever selectedTemple changes or is cleared
    useEffect(() => {
        if (selectedTemple) {
            setCameraState({
                center: { lat: selectedTemple.lat, lng: selectedTemple.lng },
                zoom: 15,
            });
        } else {
            // This runs when "सभी मंदिर देखें" (Show all temples) is clicked
            setCameraState({
                center: defaultCenter,
                zoom: 5,
            });
        }
    }, [selectedTemple]);

    // Build directions URL dynamically using user's location if available
    const getDirectionsUrl = (temple: Temple) => {
        const destination = `${temple.lat},${temple.lng}`;
        if (userLocation) {
            const origin = `${userLocation.lat},${userLocation.lng}`;
            return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}`;
        }
        return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
    };

    return (
        <section className="mx-auto max-w-370 px-4 lg:px-8 py-10 pt-32">
            <style jsx global>{`
                .gm-style-iw-c {
                background: transparent !important;
                box-shadow: none !important;
                padding: 0 !important;
                max-width: 90vw !important;
                }
                .gm-style-iw-d {
                overflow: hidden !important;
                max-height: none !important;
                }
                .gm-style-iw-tc::after {
                background: #ffffff !important; /* Changed from #111827 to white */
                }
                .gm-ui-hover-effect {
                display: none !important;
                }
            `}</style>
            {/* Heading */}
            <h2 className="flex flex-row text-4xl font-semibold tracking-tight text-gray-900 sm:text-5xl">
                <TextAnimate animation="blurInUp" startOnView delay={0.3}>
                    ज्ञान केंद्र /&nbsp;
                </TextAnimate>
                <span className="text-orange-500">
                    <TextAnimate animation="blurInUp" startOnView delay={0.5}>
                        मंदिर
                    </TextAnimate>
                </span>
            </h2>

            <TextAnimate
                animation="blurInUp"
                by="line"
                delay={0.3}
                segmentClassName="block"
                startOnView
                className="mb-12 mt-4 text-xl text-muted-foreground"
            >
                हमारे देश और विदेश भर में फैले ज्ञान केंद्र व मंदिर
            </TextAnimate>

            <Tabs defaultValue="map-view" className="w-full">
                <TabsList variant="line" className="mb-8">
                    <TabsTrigger className="text-xl relative px-4 py-2
                            data-[state=active]:text-orange-600
                            after:absolute after:left-0 after:bottom-0
                            after:h-0.5 after:w-0
                            data-[state=active]:after:w-full
                            after:bg-orange-500
                            after:transition-all
                             cursor-pointer "  value="map-view" >ज्ञान केंद्र / मंदिर</TabsTrigger>
                    <TabsTrigger className="text-xl relative px-4 py-2
                            data-[state=active]:text-orange-600
                            after:absolute after:left-0 after:bottom-0
                            after:h-0.5 after:w-0
                            data-[state=active]:after:w-full
                            after:bg-orange-500
                            after:transition-all
                             cursor-pointer " value="listing">मंदिर सूची (439) </TabsTrigger>
                </TabsList>

                {/* TAB 1: EXISTING CODE UNCHANGED */}
                <TabsContent value="map-view">
                    <div className="flex flex-col-reverse gap-8 lg:grid lg:grid-cols-[auto_50%]">
                        {/* LEFT : CARD GRID */}
                        <div className="grid sm:gap-6 gap-2 grid-cols-2 sm:grid-cols-2">
                            {temples.map((temple, index) => {
                                const isSelected = selectedTemple?.id === temple.id;

                                return (
                                    <div
                                        key={temple.id}
                                        onClick={() => setSelectedTemple(temple)}
                                        className="relative cursor-pointer"
                                    >
                                        <motion.div
                                            initial={{ y: 60, opacity: 0 }}
                                            whileInView={{ y: 0, opacity: 1 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.4, delay: index * 0.05 }}
                                            className="h-full"
                                        >
                                            <div className="absolute left-4 top-4 z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 border-black bg-orange-500 text-xs text-white lg:h-8 lg:w-8 lg:text-base">
                                                {index + 1}
                                            </div>

                                            <div className="items-start gap-4 lg:block">
                                                <div className="relative h-30 w-full shrink-0 lg:h-56 lg:w-full">
                                                    <Image
                                                        src={temple.image}
                                                        alt={temple.name}
                                                        fill
                                                        className={`object-cover border-2 lg:border-4 rounded-xl lg:rounded-[38px] ${isSelected ? "border-orange-500" : "border-white"
                                                            }`}
                                                    />
                                                </div>
                                                <div className="flex-1 p-2 pt-3 sm:p-5">
                                                    <h3 className="mb-1 flex items-center gap-2 text-base lg:text-xl">
                                                        <School size={14} className="shrink-0 text-red-600" />
                                                        {temple.name}
                                                    </h3>
                                                    <div className="flex items-start gap-2 whitespace-pre-line text-base text-gray-500">
                                                        <MapPinHouse size={14} className="mt-1 shrink-0 text-gray-600" />
                                                        <span>{temple.address}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* RIGHT : MAP */}
                        <motion.div
                            initial={{ y: 60, opacity: 0 }}
                            whileInView={{ y: 0, opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, delay: 0.3 }}
                            className="relative h-[500px] overflow-hidden rounded-3xl sm:sticky sm:top-24 lg:h-[85vh]"
                        >
                            <Button
                                onClick={() => setSelectedTemple(null)}
                                variant="outline"
                                className={`absolute right-6 top-6 z-20 cursor-pointer rounded-full border-2 border-black bg-orange-600 px-6 py-5 text-sm font-medium text-white shadow hover:bg-red-600 hover:text-white ${selectedTemple ? "" : "hidden"
                                    }`}
                            >
                                सभी मंदिर देखें
                            </Button>

                            {/* Native React Google Map Component */}
                            <div className="h-full w-full rounded-3xl border-4 border-white bg-white overflow-hidden">
                                <APIProvider apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || ""}>
                                    <Map
                                        center={cameraState.center}
                                        zoom={cameraState.zoom}
                                        onCameraChanged={(ev) => {
                                            // Keeps track of manual dragging/zooming so the map doesn't freeze
                                            setCameraState(ev.detail);
                                        }}
                                        mapId="DEMO_MAP_ID"
                                        style={{ width: "100%", height: "100%" }}
                                        gestureHandling="greedy"
                                    >
                                        {temples.map((temple) => {
                                            const isSelected = selectedTemple?.id === temple.id;

                                            return (
                                                <div key={temple.id}>
                                                    <AdvancedMarker
                                                        position={{ lat: temple.lat, lng: temple.lng }}
                                                        onClick={() => setSelectedTemple(temple)}
                                                        title={temple.name}
                                                    >
                                                        <div
                                                            className={`flex items-center justify-center transition-all duration-300 ${isSelected ? "scale-125 z-50" : "scale-100"
                                                                }`}
                                                        >
                                                            <Image
                                                                src={temple.image}
                                                                alt={temple.name}
                                                                width={40}
                                                                height={40}
                                                                className={`h-10 w-10 rounded-full object-cover border-2 shadow-lg ${isSelected ? "border-orange-500 ring-4 ring-orange-300" : "border-white"
                                                                    }`}
                                                            />
                                                        </div>
                                                    </AdvancedMarker>

                                                    {/* Responsive InfoWindow Popup */}
                                                    {isSelected && (
                                                        <InfoWindow
                                                            position={{ lat: temple.lat, lng: temple.lng }}
                                                            onCloseClick={() => setSelectedTemple(null)}
                                                            pixelOffset={[0, -10]}
                                                        >
                                                            <div className="relative">
                                                                {/* Main Pill Content - Responsive Width */}
                                                                <div className="font-arya flex items-center gap-2 bg-white backdrop-blur-xl text-white p-2.5 sm:p-3 rounded-2xl shadow-xl border border-white/70 w-[275px] sm:w-85">

                                                                    {/* Left Thumbnail */}
                                                                    <div className="relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-xl overflow-hidden border border-white/10">
                                                                        <Image
                                                                            src={temple.image}
                                                                            alt={temple.name}
                                                                            fill
                                                                            className="object-cover"
                                                                        />
                                                                    </div>

                                                                    {/* Right Content */}
                                                                    <div className="flex-1 min-w-0 pr-1">
                                                                        <h3 className="text-xs sm:text-sm/4 font-semibold tracking-tight text-black truncate">
                                                                            {temple.name}
                                                                        </h3>
                                                                        <div className="text-[11px] sm:text-[13px]/4 text-gray-600 mt-0.5 line-clamp-2">
                                                                            {temple.address}
                                                                        </div>
                                                                    </div>

                                                                    {/* Action Buttons */}
                                                                    <div className="flex flex-col gap-1.5 shrink-0">
                                                                        <button
                                                                            onClick={() => setSelectedTemple(null)}
                                                                            className="z-30 flex h-7 w-7 sm:h-9 sm:w-9 items-center cursor-pointer justify-center rounded-full bg-white text-gray-700 shadow-md border border-gray-200 hover:bg-gray-100 transition-all active:scale-95"
                                                                            title="Close"
                                                                        >
                                                                            <X size={12} />
                                                                        </button>
                                                                        <a
                                                                            href={getDirectionsUrl(temple)}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="bg-orange-500 hover:bg-orange-600 text-white p-2 sm:p-2.5 rounded-full transition-all shadow-md active:scale-95 flex items-center justify-center"
                                                                            title="दिशा निर्देश (Directions)"
                                                                        >
                                                                            <Navigation size={12} />
                                                                        </a>
                                                                    </div>

                                                                </div>
                                                            </div>
                                                        </InfoWindow>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </Map>
                                </APIProvider>
                            </div>
                        </motion.div>
                    </div>
                </TabsContent>

                {/* TAB 2: LISTING ONLY */}
                <TabsContent value="listing" className="mt-0">
                    <div className="space-y-6">
                        {/* DRIBBBLE-STYLE DIRECTORY COMMAND & FILTER BAR */}
                        <div className="rounded-3xl border border-gray-200/80 bg-white p-3.5 sm:p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-3.5">
                            {/* Top Row: Search Capsule + State Selector + Language Segmented Control */}
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                                {/* Search Input Capsule */}
                                <div className="relative flex-1 group">
                                    <Search
                                        size={16}
                                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-orange-500 transition-colors"
                                    />
                                    <input
                                        ref={searchInputRef}
                                        type="text"
                                        value={listingSearch}
                                        onChange={(e) => setListingSearch(e.target.value)}
                                        placeholder="मंदिर, शहर, क्षेत्र या फ़ोन नंबर खोजें..."
                                        aria-label="Search temple addresses"
                                        className="h-11 w-full rounded-2xl border border-gray-200/90 bg-gray-50/70 pl-10 pr-20 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 focus:outline-none transition-all"
                                    />
                                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                                        {listingSearch ? (
                                            <button
                                                type="button"
                                                onClick={() => setListingSearch("")}
                                                aria-label="Clear search"
                                                className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-200/80 text-gray-600 hover:bg-gray-300 hover:text-gray-900 transition-colors cursor-pointer"
                                            >
                                                <X size={13} />
                                            </button>
                                        ) : (
                                            <kbd className="hidden sm:inline-flex h-6 items-center rounded-md border border-gray-200 bg-white px-1.5 font-sans text-[11px] font-medium text-gray-400">
                                                /
                                            </kbd>
                                        )}
                                    </div>
                                </div>

                                {/* Right Controls: Searchable State Dropdown + Phone Filter + Language Pill */}
                                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                                    {/* Searchable State / Region Popover Selector */}
                                    <div ref={stateDropdownRef} className="relative">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setStateDropdownOpen((prev) => !prev);
                                                setStatePickerQuery("");
                                            }}
                                            className={`inline-flex h-11 items-center gap-2 rounded-2xl border px-3.5 text-xs sm:text-sm font-medium transition-all cursor-pointer ${selectedListingState !== "ALL"
                                                ? "border-orange-300 bg-orange-50/80 text-orange-700"
                                                : "border-gray-200/90 bg-gray-50/70 text-gray-700 hover:bg-gray-100/80"
                                                }`}
                                        >
                                            <MapPin size={15} className="text-orange-500 shrink-0" />
                                            <span className="max-w-[130px] truncate">
                                                {selectedListingState === "ALL"
                                                    ? "सभी राज्य (All)"
                                                    : selectedListingState}
                                            </span>
                                            <ChevronDown
                                                size={14}
                                                className={`text-gray-400 transition-transform duration-200 ${stateDropdownOpen ? "rotate-180" : ""
                                                    }`}
                                            />
                                        </button>

                                        {stateDropdownOpen && (
                                            <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-72 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl z-40">
                                                {/* Search inside state list */}
                                                <div className="relative mb-1.5">
                                                    <Search
                                                        size={13}
                                                        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={statePickerQuery}
                                                        onChange={(e) => setStatePickerQuery(e.target.value)}
                                                        placeholder="राज्य चुनें / Filter state..."
                                                        className="w-full rounded-xl border border-gray-200 bg-gray-50 py-1.5 pl-8 pr-3 text-xs text-gray-800 placeholder:text-gray-400 focus:border-orange-400 focus:bg-white focus:outline-none"
                                                    />
                                                </div>

                                                <div className="max-h-64 overflow-y-auto space-y-0.5 pr-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedListingState("ALL");
                                                            setStateDropdownOpen(false);
                                                        }}
                                                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${selectedListingState === "ALL"
                                                            ? "bg-orange-500 text-white"
                                                            : "text-gray-700 hover:bg-gray-100"
                                                            }`}
                                                    >
                                                        <span>सभी राज्य (All Regions)</span>
                                                        <span
                                                            className={`rounded-full px-2 py-0.5 text-[10px] ${selectedListingState === "ALL"
                                                                ? "bg-white/20 text-white"
                                                                : "bg-gray-100 text-gray-500"
                                                                }`}
                                                        >
                                                            {totalTemplesCount}
                                                        </span>
                                                    </button>

                                                    {filteredStateOptions.map((st) => {
                                                        const isSelected = selectedListingState === st.name;
                                                        return (
                                                            <button
                                                                key={st.name}
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedListingState(st.name);
                                                                    setStateDropdownOpen(false);
                                                                }}
                                                                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${isSelected
                                                                    ? "bg-orange-500 text-white"
                                                                    : "text-gray-700 hover:bg-orange-50/70 hover:text-orange-700"
                                                                    }`}
                                                            >
                                                                <span className="truncate">{st.name}</span>
                                                                <span
                                                                    className={`rounded-full px-2 py-0.5 text-[10px] ${isSelected
                                                                        ? "bg-white/20 text-white"
                                                                        : "bg-gray-100 text-gray-500"
                                                                        }`}
                                                                >
                                                                    {st.count}
                                                                </span>
                                                            </button>
                                                        );
                                                    })}

                                                    {filteredStateOptions.length === 0 && (
                                                        <p className="py-4 text-center text-xs text-gray-400">
                                                            कोई राज्य नहीं मिला
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Has Phone Toggle Chip */}
                                    <button
                                        type="button"
                                        onClick={() => setOnlyWithPhone((prev) => !prev)}
                                        className={`inline-flex h-11 items-center gap-1.5 rounded-2xl border px-3.5 text-xs sm:text-sm font-medium transition-all cursor-pointer ${onlyWithPhone
                                            ? "border-orange-500 bg-orange-500 text-white shadow-xs"
                                            : "border-gray-200/90 bg-gray-50/70 text-gray-700 hover:bg-gray-100/80"
                                            }`}
                                    >
                                        <Phone size={14} className={onlyWithPhone ? "text-white" : "text-orange-500"} />
                                        <span>फ़ोन उपलब्ध</span>
                                    </button>

                                    {/* Segmented Language Pill Switcher */}
                                    <div
                                        role="group"
                                        aria-label="Address language filter"
                                        className="inline-flex h-11 items-center gap-1 rounded-2xl border border-gray-200/80 bg-gray-100/90 p-1"
                                    >
                                        {(
                                            [
                                                { id: "all", label: "All 3" },
                                                { id: "hi", label: "हिंदी" },
                                                { id: "en", label: "EN" },
                                                { id: "gu", label: "ગુજરાતી" },
                                            ] as const
                                        ).map((tab) => (
                                            <button
                                                key={tab.id}
                                                type="button"
                                                onClick={() => setLangMode(tab.id)}
                                                className={`h-full rounded-xl px-2.5 sm:px-3 text-xs font-semibold transition-all cursor-pointer ${langMode === tab.id
                                                    ? "bg-white text-gray-900 shadow-xs"
                                                    : "text-gray-500 hover:text-gray-800"
                                                    }`}
                                            >
                                                {tab.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Bottom Row: Quick State Pills + Live Result Counter */}
                            <div className="flex flex-col gap-2.5 border-t border-gray-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                                {/* Top Popular State Quick Pills */}
                                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 mr-1 shrink-0">
                                        <SlidersHorizontal size={12} />
                                        त्वरित:
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedListingState("ALL")}
                                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-all cursor-pointer ${selectedListingState === "ALL"
                                            ? "bg-gray-900 text-white shadow-2xs"
                                            : "bg-gray-100/80 text-gray-600 hover:bg-gray-200/70 hover:text-gray-900"
                                            }`}
                                    >
                                        सभी ({totalTemplesCount})
                                    </button>
                                    {stateMetaList.slice(0, 7).map((st) => {
                                        const active = selectedListingState === st.name;
                                        return (
                                            <button
                                                key={st.name}
                                                type="button"
                                                onClick={() =>
                                                    setSelectedListingState(active ? "ALL" : st.name)
                                                }
                                                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-all cursor-pointer ${active
                                                    ? "bg-orange-500 text-white shadow-2xs"
                                                    : "bg-gray-100/80 text-gray-600 hover:bg-orange-50 hover:text-orange-700"
                                                    }`}
                                            >
                                                {st.name}{" "}
                                                <span className={active ? "text-orange-100" : "text-gray-400"}>
                                                    ({st.count})
                                                </span>
                                            </button>
                                        );
                                    })}
                                    {stateMetaList.length > 7 && (
                                        <button
                                            type="button"
                                            onClick={() => setStateDropdownOpen(true)}
                                            className="shrink-0 rounded-full border border-dashed border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-600 hover:border-orange-400 hover:text-orange-600 transition-colors cursor-pointer"
                                        >
                                            +{stateMetaList.length - 7} और...
                                        </button>
                                    )}
                                </div>

                                {/* Live Result Count & Active Reset */}
                                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                    <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                                        <Sparkles size={13} className="text-orange-500" />
                                        <span>
                                            <strong className="font-semibold text-gray-900">
                                                {filteredSections.totalMatches}
                                            </strong>{" "}
                                            स्थान उपलब्ध
                                        </span>
                                    </span>

                                    {hasActiveFilters && (
                                        <button
                                            type="button"
                                            onClick={resetAllFilters}
                                            className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-600 hover:bg-orange-100 transition-colors cursor-pointer"
                                        >
                                            <RotateCcw size={11} />
                                            <span>रीसेट</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* FILTERED SECTIONS & COMPACT 4-COLUMN CARDS */}
                        {filteredSections.sections.length === 0 ? (
                            <div className="rounded-3xl border border-dashed border-gray-200 bg-white/90 py-14 px-4 text-center space-y-3">
                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
                                    <Search size={20} />
                                </div>
                                <div className="space-y-1">
                                    <h4 className="text-base font-semibold text-gray-900">
                                        कोई मंदिर या पता नहीं मिला
                                    </h4>
                                    <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
                                        आपकी खोज या फ़िल्टर से मेल खाने वाला कोई स्थान नहीं मिला। कृपया शब्द बदलें या सभी फ़िल्टर रीसेट करें।
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={resetAllFilters}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-5 py-2 text-xs sm:text-sm font-medium text-white shadow-xs hover:bg-orange-600 transition-colors cursor-pointer"
                                >
                                    <RotateCcw size={14} />
                                    <span>सभी फ़िल्टर रीसेट करें</span>
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-8">
                                {filteredSections.sections.map(({ key, stateName, items }) => (
                                    <section key={key} className="space-y-3">
                                        {/* Sticky Region / State Header */}
                                        <div className="sticky top-18 sm:top-18 z-20 px-2 py-2.5 flex items-center justify-between border-b bg-white/95 backdrop-blur-xs border-gray-100">
                                            <div className="flex items-center gap-2">
                                                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                                                    <MapPinHouse size={15} />
                                                </span>
                                                <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-gray-900">
                                                    {stateName}
                                                </h3>
                                            </div>
                                            <span className="rounded-full bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-xs font-medium text-orange-700">
                                                {items.length} स्थान
                                            </span>
                                        </div>

                                        {/* Compact 4-Column Responsive Card Grid */}
                                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                            {items.map((item) => {
                                                const hindiParts = item["address1(Hindi)"]?.split(",") ?? [];
                                                const title =
                                                    hindiParts[0]?.trim() ||
                                                    item["address1(english)"]?.split(",")[0]?.trim() ||
                                                    `मंदिर #${item.id}`;
                                                const hindiRest = hindiParts.slice(1).join(",").trim();

                                                const langEntries = [
                                                    {
                                                        key: "hi",
                                                        label: "हिंदी",
                                                        text: hindiRest || item["address1(Hindi)"],
                                                    },
                                                    {
                                                        key: "en",
                                                        label: "EN",
                                                        text: item["address1(english)"],
                                                    },
                                                    {
                                                        key: "gu",
                                                        label: "ગુજરાતી",
                                                        text: item["address1(gujarati)"],
                                                    },
                                                ].filter(
                                                    (entry) =>
                                                        Boolean(entry.text) &&
                                                        (langMode === "all" || langMode === entry.key)
                                                );

                                                const cardKey = `${stateName}-${item.id}`;
                                                const fullCopyText = [
                                                    item["address1(Hindi)"],
                                                    item["address1(english)"],
                                                    item["address1(gujarati)"],
                                                    item["phone no"] ? `Phone: ${item["phone no"]}` : "",
                                                ]
                                                    .filter(Boolean)
                                                    .join("\n");

                                                const mapsQuery = encodeURIComponent(
                                                    item["address1(english)"] ||
                                                    item["address1(Hindi)"] ||
                                                    title
                                                );

                                                return (
                                                    <article
                                                        key={cardKey}
                                                        className="group flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-3.5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md"
                                                    >
                                                        <div className="space-y-2.5">
                                                            {/* Compact Card Header */}
                                                            <div className="flex items-start gap-2.5">
                                                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-500 text-[11px] font-semibold text-white">
                                                                    {item.id}
                                                                </span>
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex items-center justify-between gap-1">
                                                                        <span className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-orange-600 truncate">
                                                                            <School size={11} className="shrink-0" />
                                                                            <span className="truncate">{stateName}</span>
                                                                        </span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                handleCopyAddress(cardKey, fullCopyText)
                                                                            }
                                                                            title="पता कॉपी करें"
                                                                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-gray-500 hover:bg-orange-50 hover:text-orange-600 transition-colors cursor-pointer shrink-0"
                                                                        >
                                                                            {copiedKey === cardKey ? (
                                                                                <>
                                                                                    <Check
                                                                                        size={12}
                                                                                        className="text-emerald-600"
                                                                                    />
                                                                                    <span className="text-emerald-600 font-medium">
                                                                                        Copied
                                                                                    </span>
                                                                                </>
                                                                            ) : (
                                                                                <>
                                                                                    <Copy size={12} />
                                                                                    <span>Copy</span>
                                                                                </>
                                                                            )}
                                                                        </button>
                                                                    </div>
                                                                    <h4
                                                                        title={title}
                                                                        className="mt-0.5 text-xs sm:text-sm font-semibold tracking-tight text-gray-900 truncate group-hover:text-orange-600 transition-colors"
                                                                    >
                                                                        {title}
                                                                    </h4>
                                                                </div>
                                                            </div>

                                                            {/* Multi-Language Addresses with Separators & Uniform Font Size */}
                                                            <div className="rounded-xl border border-gray-100 bg-gray-50/80 px-2.5 py-1">
                                                                <div className="divide-y divide-gray-200/80">
                                                                    {langEntries.map((entry) => (
                                                                        <div
                                                                            key={entry.key}
                                                                            className="flex items-start gap-2 py-1.5 first:pt-1 last:pb-1 text-xs leading-relaxed text-gray-600"
                                                                        >
                                                                            <MapPinHouse
                                                                                size={13}
                                                                                className="mt-0.5 shrink-0 text-orange-500/80"
                                                                            />
                                                                            <p className="min-w-0 flex-1 text-xs leading-relaxed text-gray-600">
                                                                                {langMode === "all" && (
                                                                                    <span className="mr-1.5 inline-block rounded bg-white px-1.5 py-0.2 text-[10px] font-medium text-gray-500 border border-gray-200/70">
                                                                                        {entry.label}
                                                                                    </span>
                                                                                )}
                                                                                {entry.text}
                                                                            </p>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Card Footer: Phone & Maps Action */}
                                                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-gray-100 pt-2">
                                                            {item["phone no"] ? (
                                                                <a
                                                                    href={`tel:${item["phone no"].split(",")[0].trim()}`}
                                                                    className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700 hover:bg-orange-100 transition-colors truncate"
                                                                >
                                                                    <Phone size={12} className="shrink-0 text-orange-600" />
                                                                    <span className="truncate">{item["phone no"]}</span>
                                                                </a>
                                                            ) : (
                                                                <span className="text-[11px] text-gray-400">
                                                                    फ़ोन उपलब्ध नहीं
                                                                </span>
                                                            )}

                                                            <a
                                                                href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                title="Google Maps पर देखें"
                                                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-orange-600 transition-colors shrink-0"
                                                            >
                                                                <span>Maps</span>
                                                                <ExternalLink size={11} />
                                                            </a>
                                                        </div>
                                                    </article>
                                                );
                                            })}
                                        </div>
                                    </section>
                                ))}
                            </div>
                        )}
                    </div>
                </TabsContent>

            </Tabs>
        </section>
    );
}