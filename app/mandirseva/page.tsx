"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Image from "@/components/BaseImage";
import { MapPinHouse, School, Navigation, X, ChevronDown, MapPin, SlidersHorizontal, ExternalLink, Motorbike } from "lucide-react";
import { temples, type Temple } from "@/lib/alltemples";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { TextAnimate } from "@/components/ui/text-animate";
import {
    APIProvider,
    Map,
    AdvancedMarker,
    InfoWindow,
} from "@vis.gl/react-google-maps";

export default function Page() {
    const [selectedListingState, setSelectedListingState] = useState<string>("ALL");
    const [stateDropdownOpen, setStateDropdownOpen] = useState<boolean>(false);
    const [selectedTemple, setSelectedTemple] = useState<Temple | null>(null);
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
    const stateDropdownRef = useRef<HTMLDivElement>(null);

    const totalTemplesCount = temples.length;

    // Build state options with counts from temple data
    const stateOptions = useMemo(() => {
        const counts: Record<string, number> = {};
        for (const temple of temples) {
            const cleanState = temple.state?.trim();
            if (!cleanState) continue;
            counts[cleanState] = (counts[cleanState] ?? 0) + 1;
        }
        return Object.entries(counts)
            .map(([state, count]) => ({ state, count }))
            .sort((a, b) => a.state.localeCompare(b.state));
    }, []);

    // Filter temples based on selectedListingState ("ALL" shows everything)
    const filteredTemples = useMemo(() => {
        if (selectedListingState === "ALL") return temples;
        return temples.filter((temple) => temple.state?.trim() === selectedListingState);
    }, [selectedListingState]);

    // Close dropdown on outside click or Escape key
    useEffect(() => {
        if (!stateDropdownOpen) return;

        const handleOutsideClick = (event: MouseEvent) => {
            if (
                stateDropdownRef.current &&
                !stateDropdownRef.current.contains(event.target as Node)
            ) {
                setStateDropdownOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setStateDropdownOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [stateDropdownOpen]);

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

    // Update camera state when selectedTemple or selectedListingState changes
    useEffect(() => {
        if (selectedTemple) {
            setCameraState({
                center: { lat: selectedTemple.lat, lng: selectedTemple.lng },
                zoom: 15,
            });
        } else if (selectedListingState !== "ALL" && filteredTemples.length > 0) {
            const avgLat =
                filteredTemples.reduce((sum, t) => sum + t.lat, 0) / filteredTemples.length;
            const avgLng =
                filteredTemples.reduce((sum, t) => sum + t.lng, 0) / filteredTemples.length;
            setCameraState({
                center: { lat: avgLat, lng: avgLng },
                zoom: filteredTemples.length === 1 ? 12 : 7,
            });
        } else {
            setCameraState({
                center: defaultCenter,
                zoom: 5,
            });
        }
    }, [selectedTemple, selectedListingState, filteredTemples]);

    // Build directions URL dynamically using user's location if available
    const getDirectionsUrl = (temple: Temple) => {
        const destination = `${temple.lat},${temple.lng}`;
        if (userLocation) {
            const origin = `${userLocation.lat},${userLocation.lng}`;
            return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}`;
        }
        return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
    };

    const isFiltered = selectedListingState !== "ALL";

    return (
        <section className="mx-auto max-w-370 px-4 lg:px-8 py-10 pt-32">
            {/* Global Style Override to remove Google's default InfoWindow container styling and default close button */}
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
                background: #ffffff !important;
                }
                .gm-ui-hover-effect {
                display: none !important;
                }
            `}</style>



            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="flex-1">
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
                        className="sm:mb-8 mb-2  mt-4 text-xl text-muted-foreground"
                    >
                        हमारे देश और विदेश भर में फैले ज्ञान केंद्र व मंदिर
                    </TextAnimate>
                </div>

                {/* Dribbble-Style State Filter Bar (Inline on Page) */}
                <div className="mb-2 flex flex-wrap items-center justify-between gap-3 sticky top-24 z-20  py-3 backdrop-blur-md lg:top-24">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <div ref={stateDropdownRef} className="relative">

                            <button
                                type="button"
                                onClick={() => setStateDropdownOpen((prev) => !prev)}
                                className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-base font-poppins font-medium transition-all sm:text-sm ${isFiltered
                                    ? "border-orange-500 bg-orange-50/70 text-gray-900 shadow-2xs"
                                    : "border-gray-200 bg-white text-gray-800 hover:border-gray-300 hover:bg-gray-50"
                                    }`}
                            >
                                <MapPin size={14} className="text-orange-500" />
                                <span>
                                    {isFiltered ? selectedListingState : "सभी राज्य (All Regions)"}
                                </span>
                                <ChevronDown
                                    size={15}
                                    className={`text-gray-500 transition-transform duration-200 ${stateDropdownOpen ? "rotate-180" : ""
                                        }`}
                                />
                            </button>

                            {stateDropdownOpen && (
                                <div className="absolute left-0 z-40 mt-2 w-72 origin-top-left rounded-2xl border border-gray-200 bg-white p-1.5 shadow-xl ring-1 ring-black/5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedListingState("ALL");
                                            setSelectedTemple(null);
                                            setStateDropdownOpen(false);
                                        }}
                                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-base font-medium transition-colors cursor-pointer ${selectedListingState === "ALL"
                                            ? "bg-orange-500 text-white"
                                            : "text-gray-700 hover:bg-gray-100"
                                            }`}
                                    >
                                        <span>सभी राज्य (All Regions)</span>
                                        <span
                                            className={`rounded-full px-2 py-0.5 font-poppins text-base ${selectedListingState === "ALL"
                                                ? "bg-white/20 text-white"
                                                : "bg-gray-100 text-gray-500"
                                                }`}
                                        >
                                            {totalTemplesCount}
                                        </span>
                                    </button>

                                    <div className="my-1 border-t border-gray-100" />

                                    <div className="max-h-64 space-y-0.5 overflow-y-auto pr-0.5">
                                        {stateOptions.map(({ state, count }) => {
                                            const isStateSelected = selectedListingState === state;
                                            return (
                                                <button
                                                    key={state}
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedListingState(state);
                                                        setSelectedTemple(null);
                                                        setStateDropdownOpen(false);
                                                    }}
                                                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${isStateSelected
                                                        ? "bg-orange-500 text-white"
                                                        : "text-gray-700 hover:bg-gray-100"
                                                        }`}
                                                >
                                                    <span className="truncate text-base font-poppins">{state}</span>
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-base font-poppins ${isStateSelected
                                                            ? "bg-white/20 text-white"
                                                            : "bg-gray-100 text-gray-500"
                                                            }`}
                                                    >
                                                        {count}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {isFiltered && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedListingState("ALL");
                                    setSelectedTemple(null);
                                    setStateDropdownOpen(false);
                                }}
                                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full bg-red-500 px-3 text-xs font-medium text-white transition-colors hover:bg-red-600"
                            >
                                <X size={13} />
                                <span>रीसेट</span>
                            </button>
                        )}
                    </div>
                    <div className="flex items-center gap-2.5">
                        <span className="text-xs font-medium text-gray-500 sm:text-sm">
                            {filteredTemples.length} / {totalTemplesCount} मंदिर
                        </span>
                    </div>
                </div>
            </div>

            {/* Main Layout */}
            <div className="flex flex-col-reverse gap-8 lg:grid lg:grid-cols-[auto_50%]">

                {/* LEFT : CARD GRID */}
                {filteredTemples.length === 0 ? (
                    <div className="flex min-h-64 flex-col items-center justify-center rounded-3xl border border-dashed border-gray-300 p-8 text-center">
                        <p className="text-base font-medium text-gray-700">
                            इस राज्य के लिए कोई मंदिर नहीं मिला।
                        </p>
                        <Button
                            type="button"
                            onClick={() => {
                                setSelectedListingState("ALL");
                                setSelectedTemple(null);
                            }}
                            className="mt-4 bg-orange-500 text-white hover:bg-orange-600"
                        >
                            सभी मंदिर देखें
                        </Button>
                    </div>
                ) : (
                    <div className="grid sm:gap-2 gap-2 grid-cols-2 sm:grid-cols-3">
                        {filteredTemples.map((temple, index) => {
                            const isSelected = selectedTemple?.id === temple.id;
                            const mapsQuery = encodeURIComponent(
                                temple["address"]
                            );
                            return (
                                <div
                                    key={temple.id}
                                    onClick={() => setSelectedTemple(temple)}
                                    className="relative h-full cursor-pointer"
                                >
                                    <motion.div
                                        initial={{ y: 60, opacity: 0 }}
                                        whileInView={{ y: 0, opacity: 1 }}
                                        viewport={{ once: true }}
                                        transition={{ duration: 0.4, delay: index * 0.01 }}
                                        className="h-full"
                                    >
                                        <div className="flex h-full flex-col">
                                            {/* Image */}
                                            <div className="relative h-30 w-full shrink-0 lg:h-34 lg:w-full">
                                                <Image
                                                    src={temple.image}
                                                    alt={temple.name}
                                                    fill
                                                    className={`object-cover border-2 lg:border-4 rounded-xl lg:rounded-[32px] ${isSelected ? "border-orange-500" : "border-white"
                                                        }`}
                                                />
                                            </div>

                                            {/* Text Column with Bottom-Pinned Action Row */}
                                            <div className="flex flex-1 flex-col p-2 pt-3 sm:p-2">
                                                <h3 className="mb-1 flex items-start gap-2 text-base font-medium text-gray-900">
                                                    <School size={14} className="mt-1 shrink-0 text-red-600" />
                                                    <span>{temple.name}</span>
                                                </h3>

                                                <div className="flex items-start gap-2 whitespace-pre-line text-gray-500">
                                                    <MapPinHouse size={14} className="mt-1 shrink-0 text-gray-600" />
                                                    <span className="text-sm">
                                                        {temple.address}
                                                    </span>
                                                </div>

                                                {/* Always pinned to the bottom of the text column */}
                                                <div className="mt-auto flex items-center gap-1.5 pt-3">
                                                    <Motorbike size={14} className="shrink-0 text-gray-600" />
                                                    <a
                                                        href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        onClick={(e) => e.stopPropagation()}
                                                        title="Google Maps पर देखें"
                                                        className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-orange-600"
                                                    >
                                                        <span>Open Map</span>
                                                        <ExternalLink size={11} />
                                                    </a>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                </div>
                            );
                        })}
                    </div>
                )}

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
                                {filteredTemples.map((temple) => {
                                    const isSelected = selectedTemple?.id === temple.id;
                                    const isComingSoonImage =
                                        !temple.image ||
                                        decodeURIComponent(temple.image).replace(/^\/+/, "") ===
                                        "temples/coming_soon.png";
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
                                                    {isComingSoonImage ? (
                                                        <Image
                                                            src={"/temples/temple.avif"}
                                                            alt={temple.name}
                                                            width={40}
                                                            height={40}
                                                            className="h-10 w-10 object-cover"
                                                        />
                                                    ) : (
                                                        <Image
                                                            src={temple.image}
                                                            alt={temple.name}
                                                            width={40}
                                                            height={40}
                                                            className={`h-10 w-10 rounded-full border-2 object-cover shadow-lg ${isSelected
                                                                ? "border-orange-500 ring-4 ring-orange-300"
                                                                : "border-white"
                                                                }`}
                                                        />
                                                    )}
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
                                                        <div className="font-arya flex items-center gap-2 bg-white backdrop-blur-xl text-white p-2.5 sm:p-3 rounded-2xl shadow-xl border border-white/70 w-[275px] sm:w-85">
                                                            <div className="relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-xl overflow-hidden border border-white/10">
                                                                <Image
                                                                    src={temple.image}
                                                                    alt={temple.name}
                                                                    fill
                                                                    className="object-cover"
                                                                />
                                                            </div>

                                                            <div className="flex-1 min-w-0 pr-1">
                                                                <h3 className="text-xs sm:text-sm/4 font-semibold tracking-tight text-black truncate">
                                                                    {temple.name}
                                                                </h3>
                                                                <div className="text-[11px] sm:text-[13px]/4 text-gray-600 mt-0.5 line-clamp-2">
                                                                    {temple.address}
                                                                </div>
                                                            </div>

                                                            <div className="flex flex-col gap-1.5 shrink-0">
                                                                <button
                                                                    onClick={() => setSelectedTemple(null)}
                                                                    className="z-30 flex h-7 w-7 sm:h-9 sm:w-9 items-center cursor-pointer justify-center rounded-full bg-white text-gray-700 shadow-md border border-gray-200 hover:bg-gray-100 transition-all active:scale-95"
                                                                    title="Close"
                                                                >
                                                                    <X size={12} />
                                                                </button>
                                                                <a
                                                                    href={`https://www.google.com/maps/search/?api=1&query=${temple.address}`}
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
        </section>
    );
}