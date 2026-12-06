"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Fuse from "fuse.js";
import Image from "@/components/BaseImage";
import {
  Search,
  X,
  Sparkles,
  BookOpen,
  Bookmark,
  ArrowRight,
  ChevronLeft,
  CheckCircle2,
  ArrowUp,
  Flame,
  Copy,
  Check,
} from "lucide-react";
import clsx from "clsx";

/* ---------------- TYPES ---------------- */
type ChaupaiItem = {
  id: number;
  sortOrder: number;
  title: string;
  meaning: string;
  prakaranID: number;
  prakaranName: string;
  bookID: number;
  bookName: string;
};

type ProgressMap = Record<string, number>;

const basePath = process.env.NODE_ENV === "production" ? "" : "";

/* ---------------- HELPERS ---------------- */
const DEVANAGARI = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
const ARABIC = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const digitMap: Record<string, string> = {};
DEVANAGARI.forEach((d, i) => (digitMap[d] = ARABIC[i]));

const normalizeDigits = (str: string) =>
  str ? str.replace(/[०-९]/g, (d) => digitMap[d] || d) : "";

function formatChopai(text: string) {
  if (!text) return "";
  const parts = text.split("।");
  if (parts.length >= 2) {
    return parts[0] + "।\n" + parts.slice(1).join("।");
  }
  return text;
}

function formatChopaiListing(text: string) {
  if (!text) return "";
  const index = text.indexOf("।");
  let result = index !== -1 ? text.slice(0, index + 1) : text;
  return result.replace(/[,\u0964]/g, "").trim();
}

const highlight = (text: string, q: string) => {
  if (!q || !q.trim() || !text) return text;
  const trimmedQ = normalizeDigits(q.trim());
  const escapedQ = trimmedQ.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(${escapedQ})`, "gi");

  return text.replace(
    re,
    `<mark class="bg-amber-200/90 text-amber-950 font-bold px-1 rounded-md border border-amber-300/50 shadow-xs">$1</mark>`
  );
};

/* ---------------- COPY BUTTON COMPONENT ---------------- */
function CopyButton({ textToCopy }: { textToCopy: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  return (
    <button
      onClick={handleCopy}
      title="चौपाई कॉपी करें"
      className={clsx(
        "p-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer shrink-0 active:scale-90",
        copied
          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700"
          : "bg-white/80 hover:bg-white border-gray-200/80 text-gray-600 hover:text-orange-600 shadow-2xs"
      )}
    >
      {copied ? (
        <>
          <Check size={13} className="text-emerald-600 shrink-0" />
          <span className="text-[11px] font-bold text-emerald-700">Copied</span>
        </>
      ) : (
        <>
          <Copy size={13} className="shrink-0" />
          <span className="text-[11px] font-medium hidden sm:inline">Copy</span>
        </>
      )}
    </button>
  );
}

/* ---------------- SEARCH RESULT CARD ---------------- */
function ChaupaiCard({
  item,
  index,
  query,
}: {
  item: ChaupaiItem;
  index: number;
  query: string;
}) {
  const formattedTitle = useMemo(() => {
    const formatted = formatChopai(item.title);
    return highlight(formatted, query);
  }, [item.title, query]);

  return (
    <div className="group relative bg-white/70 backdrop-blur-xl p-4 sm:p-5 rounded-3xl border border-white/60 shadow-lg shadow-orange-500/5 hover:shadow-xl hover:shadow-orange-500/10 hover:-translate-y-1 transition-all duration-300 space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 text-orange-900 border border-orange-500/20 px-3 py-1 rounded-full font-semibold flex items-center gap-1.5 shadow-xs">
          <Sparkles size={12} className="text-orange-600 shrink-0" />
          परिणाम #{index + 1}
        </span>

        <div className="flex items-center gap-1.5">
          {item.bookName && (
            <span className="bg-amber-500/10 text-amber-900 px-3 py-1 rounded-full border border-amber-500/20 font-medium flex items-center gap-1 truncate max-w-[120px] sm:max-w-none">
              <BookOpen size={12} className="shrink-0 text-amber-700" />
              <span className="truncate">{item.bookName}</span>
            </span>
          )}
          {/* COPY BUTTON FOR SEARCH LIST */}
          <CopyButton textToCopy={formatChopai(item.title)} />
        </div>
      </div>

      <div className="py-1">
        <p
          className="text-base sm:text-lg font-semibold text-gray-900 leading-relaxed whitespace-pre-line group-hover:text-amber-950 transition-colors"
          dangerouslySetInnerHTML={{ __html: formattedTitle }}
        />
      </div>

      {item.prakaranName && (
        <div className="pt-3 border-t border-gray-200/60 flex items-center justify-between text-xs text-gray-600">
          <span className="flex items-center gap-1.5 text-amber-900 bg-amber-100/50 px-2.5 py-1 rounded-lg font-medium truncate">
            <Bookmark size={12} className="text-amber-600 shrink-0" />
            प्रकरण: {formatChopaiListing(item.prakaranName)}
          </span>
        </div>
      )}
    </div>
  );
}

/* ---------------- CONTINUOUS SINGLE-BOOK READER VIEW ---------------- */
function BookReaderView({
  bookName,
  allChaupais,
  onBack,
}: {
  bookName: string;
  allChaupais: ChaupaiItem[];
  onBack: () => void;
}) {
  const bookChaupais = useMemo(() => {
    return allChaupais
      .filter((item) => item.bookName === bookName)
      .sort((a, b) => {
        if (a.prakaranID !== b.prakaranID) {
          return (a.prakaranID || 0) - (b.prakaranID || 0);
        }
        return (a.sortOrder || 0) - (b.sortOrder || 0);
      });
  }, [allChaupais, bookName]);

  const totalCount = bookChaupais.length;
  const [readIndex, setReadIndex] = useState<number>(0);
  const [savedLastIndex, setSavedLastIndex] = useState<number>(0);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const raw = localStorage.getItem("chaupai_reading_progress");
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        const lastRead = parsed[bookName] || 0;
        setSavedLastIndex(lastRead);
        setReadIndex(lastRead);
      } catch (e) {
        console.error("Progress read error", e);
      }
    }
  }, [bookName]);

  const saveProgress = (currentGlobalIndex: number) => {
    setReadIndex((prev) => {
      const nextIndex = Math.max(prev, currentGlobalIndex);
      const raw = localStorage.getItem("chaupai_reading_progress");
      const currentMap = raw ? JSON.parse(raw) : {};
      currentMap[bookName] = nextIndex;
      localStorage.setItem("chaupai_reading_progress", JSON.stringify(currentMap));
      return nextIndex;
    });
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const currentGlobalIndex = Number(entry.target.getAttribute("data-globalindex"));
            if (!isNaN(currentGlobalIndex) && currentGlobalIndex > 0) {
              saveProgress(currentGlobalIndex);
            }
          }
        });
      },
      { threshold: 0.5 }
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [bookChaupais]);

  const scrollToLastRead = () => {
    if (savedLastIndex > 0 && cardRefs.current[savedLastIndex - 1]) {
      cardRefs.current[savedLastIndex - 1]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  };

  const percentage =
    totalCount > 0 ? Math.min(100, Math.round((readIndex / totalCount) * 100)) : 0;

  return (
    <div className="min-h-screen relative bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100/60 pb-16">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-orange-300/20 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-amber-400/20 rounded-full blur-3xl" />
      </div>

      <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-2xl border-b border-white/50 shadow-md shadow-orange-900/5">
        <div className="w-full bg-amber-100/50 h-1.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 h-full transition-all duration-300"
            style={{ width: `${percentage}%` }}
          />
        </div>

        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={onBack}
              className="p-2 text-gray-700 hover:text-orange-600 bg-white/80 hover:bg-white rounded-2xl shadow-xs border border-gray-200/50 transition-all cursor-pointer shrink-0 active:scale-95"
            >
              <ChevronLeft size={20} />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-gray-900 truncate tracking-tight">
                {bookName}
              </h1>
              <p className="text-xs text-amber-900/70 font-medium truncate">
                {readIndex} / {totalCount} चौपाई पढ़ी गईं ({percentage}%)
              </p>
            </div>
          </div>

          {savedLastIndex > 0 && savedLastIndex < totalCount && (
            <button
              onClick={scrollToLastRead}
              className="bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/20 hover:shadow-lg px-3.5 py-1.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 active:scale-95"
            >
              <ArrowUp size={14} />
              <span className="hidden sm:inline">अंतिम स्थान पर जाएं</span>
              <span className="sm:hidden"># {savedLastIndex}</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-3 sm:px-4 pt-6 space-y-4 relative z-10">
        {bookChaupais.map((item, idx) => {
          const globalContinuousIndex = idx + 1;
          const isRead = globalContinuousIndex <= readIndex;

          return (
            <div
              key={item.id || idx}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              data-globalindex={globalContinuousIndex}
              className={clsx(
                "bg-white/80 backdrop-blur-xl p-5 sm:p-6 rounded-3xl border transition-all duration-300 space-y-3 shadow-md shadow-amber-950/5",
                isRead ? "border-amber-200/80" : "border-white/60 opacity-90"
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="bg-gradient-to-r from-amber-500/15 to-orange-500/15 text-orange-950 px-3 py-1 rounded-full font-bold flex items-center gap-1.5 border border-orange-500/20">
                    <Sparkles size={12} className="text-orange-600 shrink-0" />
                    चौपाई #{globalContinuousIndex}
                  </span>

                  {isRead && (
                    <span className="bg-emerald-500/10 text-emerald-800 px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 border border-emerald-500/20">
                      <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />
                      पढ़ा गया
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {item.prakaranName && (
                    <span className="text-amber-900 bg-amber-100/60 px-3 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 truncate max-w-[130px] sm:max-w-none border border-amber-200/50">
                      <Bookmark size={12} className="text-amber-600 shrink-0" />
                      {formatChopaiListing(item.prakaranName)}
                    </span>
                  )}
                  {/* COPY BUTTON FOR READING MODE */}
                  <CopyButton textToCopy={formatChopai(item.title)} />
                </div>
              </div>

              <div className="py-1">
                <p className="text-lg sm:text-xl font-bold text-gray-900 leading-relaxed sm:leading-loose whitespace-pre-line">
                  {formatChopai(item.title)}
                </p>
              </div>

              {/* {item.meaning && (
                <div className="pt-3 border-t border-gray-200/60 text-xs sm:text-sm text-gray-700 leading-relaxed bg-amber-500/5 p-3.5 rounded-2xl border border-amber-500/10">
                  <strong className="text-orange-950 font-bold block mb-1">
                    भावार्थ / अर्थ:
                  </strong>
                  {item.meaning}
                </div>
              )} */}
            </div>
          );
        })}
      </main>
    </div>
  );
}

/* ---------------- MAIN PAGE ---------------- */
export default function Page() {
  const [allChaupais, setAllChaupais] = useState<ChaupaiItem[]>([]);
  const [selectedBook, setSelectedBook] = useState<string>("ALL");
  const [results, setResults] = useState<ChaupaiItem[]>([]);
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [isExactMatch, setIsExactMatch] = useState(false);

  const [readingProgress, setReadingProgress] = useState<ProgressMap>({});

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const squery = searchParams.get("q") || "";

  useEffect(() => {
    fetch(`${basePath}/allvani/allinonechaupais.json`)
      .then((r) => r.json())
      .then((data: ChaupaiItem[]) => setAllChaupais(data))
      .catch((err) => console.error("LOAD FAILED", err));

    const savedProgress = localStorage.getItem("chaupai_reading_progress");
    if (savedProgress) {
      try {
        setReadingProgress(JSON.parse(savedProgress));
      } catch (e) {
        console.error("Failed to parse progress", e);
      }
    }
  }, []);

  const refreshProgress = () => {
    const savedProgress = localStorage.getItem("chaupai_reading_progress");
    if (savedProgress) {
      try {
        setReadingProgress(JSON.parse(savedProgress));
      } catch (e) {
        console.error("Failed to parse progress", e);
      }
    }
  };

  const booksMap = useMemo(() => {
    const map = new Map<string, number>();
    allChaupais.forEach((item) => {
      if (item.bookName) {
        map.set(item.bookName, (map.get(item.bookName) || 0) + 1);
      }
    });

    return Array.from(map.entries()).map(([name, total]) => {
      const read = readingProgress[name] || 0;
      const percentage = Math.min(100, Math.round((read / total) * 100));
      return { name, total, read, percentage };
    });
  }, [allChaupais, readingProgress]);

  const runFilter = (
    searchQuery: string,
    bookName: string,
    exact: boolean,
    dataset = allChaupais
  ) => {
    const nq = normalizeDigits(searchQuery.trim());

    if (!nq) {
      if (bookName !== "ALL") {
        const bookChaupais = dataset
          .filter((b) => b.bookName === bookName)
          .sort((a, b) => {
            if (a.prakaranID !== b.prakaranID) {
              return (a.prakaranID || 0) - (b.prakaranID || 0);
            }
            return (a.sortOrder || 0) - (b.sortOrder || 0);
          });
        setResults(bookChaupais);
      } else {
        setResults([]);
      }
      return;
    }

    const datasetToSearch =
      bookName === "ALL"
        ? dataset
        : dataset.filter((b) => b.bookName === bookName);

    if (exact) {
      const filtered = datasetToSearch.filter((item) =>
        normalizeDigits(item.title).toLowerCase().includes(nq.toLowerCase())
      );
      setResults(filtered);
    } else {
      const tempFuse = new Fuse(datasetToSearch, {
        keys: ["title"],
        threshold: 0.35,
        ignoreLocation: true,
        minMatchCharLength: 2,
      });
      const filtered = tempFuse.search(nq).map((res) => res.item);
      setResults(filtered);
    }
  };

  useEffect(() => {
    const trimmedQuery = squery.trim();
    if (allChaupais.length > 0) {
      if (trimmedQuery) {
        setQuery(trimmedQuery);
        setActiveQuery(trimmedQuery);
        runFilter(trimmedQuery, selectedBook, isExactMatch, allChaupais);
      } else if (selectedBook !== "ALL") {
        runFilter("", selectedBook, isExactMatch, allChaupais);
      }
    }
  }, [squery, allChaupais]);

  const handleSearchSubmit = () => {
    setActiveQuery(query);
    runFilter(query, selectedBook, isExactMatch);

    const params = new URLSearchParams(searchParams.toString());
    if (query.trim()) {
      params.set("q", query.trim());
    } else {
      params.delete("q");
    }
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleInputChange = (val: string) => {
    setQuery(val);
    if (!val) {
      setActiveQuery("");
      runFilter("", selectedBook, isExactMatch);
      const params = new URLSearchParams(searchParams.toString());
      params.delete("q");
      router.replace(`${pathname}?${params.toString()}`);
    }
  };

  const clearSearch = () => {
    setQuery("");
    setActiveQuery("");
    runFilter("", selectedBook, isExactMatch);

    const params = new URLSearchParams(searchParams.toString());
    params.delete("q");
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleSelectBook = (book: string) => {
    setSelectedBook(book);
    runFilter(query, book, isExactMatch);
  };

  const toggleExactMatch = () => {
    const nextExact = !isExactMatch;
    setIsExactMatch(nextExact);
    runFilter(query, selectedBook, nextExact);
  };

  if (selectedBook !== "ALL" && !activeQuery) {
    return (
      <BookReaderView
        bookName={selectedBook}
        allChaupais={allChaupais}
        onBack={() => {
          handleSelectBook("ALL");
          refreshProgress();
        }}
      />
    );
  }

  return (
    <section className="min-h-screen pt-20 relative bg-gradient-to-br from-amber-50 via-orange-50/50 to-amber-100/60 pb-16 overflow-hidden">
      <div className="absolute top-[-100px] left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-tr from-orange-400/25 via-amber-300/30 to-yellow-200/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-[300px] right-[-100px] w-[500px] h-[500px] bg-amber-400/15 rounded-full blur-[100px] pointer-events-none" />

      <div className="relative pt-8 sm:pt-12 pb-6 px-4 sm:px-6 max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center mb-4 gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-700 text-xs font-bold tracking-wide shadow-xs">
            <Flame size={13} className="text-orange-600 fill-orange-500" />
            श्री तारतम वाणी एवं चौपाई खोज
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-gray-900 tracking-tight">
            पवित्र चौपाइयां खोजें और पढ़ें
          </h1>
        </div>

        <div className="relative z-30">
          <div className="relative flex items-center bg-white/80 backdrop-blur-2xl border border-white/80 rounded-full p-2 sm:p-2.5 shadow-2xl shadow-orange-500/10 transition-all focus-within:ring-4 focus-within:ring-orange-500/20 focus-within:border-orange-500">
            <Search className="ml-3 text-gray-400 shrink-0" size={22} />

            <input
              type="text"
              value={query}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearchSubmit()}
              placeholder={
                selectedBook === "ALL"
                  ? "चौपाई या कोई शब्द टाइप करें..."
                  : `"${selectedBook}" में खोजें...`
              }
              className="w-full px-3 py-2 text-sm sm:text-lg font-medium text-gray-900 outline-none placeholder:text-gray-400 bg-transparent"
            />

            {query && (
              <button
                onClick={clearSearch}
                className="p-1.5 text-gray-400 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-full cursor-pointer transition-colors mr-2"
              >
                <X size={16} />
              </button>
            )}

            <button
              onClick={toggleExactMatch}
              className={clsx(
                "hidden sm:flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 mr-1.5 active:scale-95",
                isExactMatch
                  ? "bg-green-100 text-green-900 border border-green-600"
                  : "bg-gray-100/80 hover:bg-gray-200/80 text-gray-600"
              )}
            >
              <CheckCircle2
                size={15}
                className={clsx(
                  "transition-opacity shrink-0",
                  isExactMatch ? "text-green-600" : "opacity-40"
                )}
              />
              <span>Exact Match</span>
            </button>

            <button
              onClick={handleSearchSubmit}
              className="bg-linear-to-r from-orange-500 via-amber-500 to-amber-600 hover:brightness-105 text-white px-5 sm:px-7 py-2.5 sm:py-3 rounded-full text-xs sm:text-sm font-bold shadow-lg shadow-orange-500/25 transition-all cursor-pointer flex items-center gap-2 shrink-0 active:scale-95"
            >
              <Search size={16} />
              <span className="hidden sm:inline">खोजें</span>
            </button>
          </div>

          <div className="flex sm:hidden justify-end mt-2">
            <button
              onClick={toggleExactMatch}
              className={clsx(
                "flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all border",
                isExactMatch
                  ? "bg-green-100 text-green-900 border border-green-600"
                  : "bg-gray-100/80 hover:bg-gray-200/80 text-gray-600"
              )}
            >
              <CheckCircle2 size={13} className={isExactMatch ? "text-green-600" : "opacity-40"} />
              <span>Exact Match</span>
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-370 mx-auto px-4 lg:px-8 py-10 space-y-6 relative z-10">
        {!activeQuery && selectedBook === "ALL" && (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-xl font-extrabold text-gray-900 flex items-center gap-2 tracking-tight">
                <div className="p-1.5 bg-orange-500/10 rounded-xl text-orange-600">
                  <BookOpen size={20} />
                </div>
                पढ़ने के लिए ग्रन्थ चुनें:
              </h2>
              <span className="text-xs sm:text-sm font-bold text-amber-900/60 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
                कुल पुस्तकें: {booksMap.length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {booksMap.map((b) => (
                <div
                  key={b.name}
                  onClick={() => handleSelectBook(b.name)}
                  className="group relative bg-white backdrop-blur-xl p-5 rounded-3xl border border-white/60 hover:border-orange-400/50 shadow-lg shadow-orange-500/5 hover:shadow-xl hover:shadow-orange-500/10 hover:-translate-y-1 transition-all duration-300 cursor-pointer space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className=" group-hover:scale-105 transition-transform shrink-0">
                        <div className="w-full h-full bg-white  flex items-center justify-center ">
                          <Image
                            src="/ic_book_search.png"
                            alt=""
                            width={72}
                            height={72}
                            className="object-contain -scale-x-100"
                          />
                        </div>
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-bold text-gray-900 group-hover:text-orange-600 transition-colors truncate">
                          {b.name}
                        </h3>
                        <p className="text-xs font-semibold text-gray-500">
                          {b.total} चौपाई
                        </p>
                      </div>
                    </div>

                    <div className="w-8 h-8 rounded-full bg-gray-100 group-hover:bg-orange-500 group-hover:text-white text-gray-400 flex items-center justify-center transition-all shrink-0">
                      <ArrowRight size={16} />
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-gray-100/80">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-gray-400">प्रगति (Progress)</span>
                      <span className={clsx(b.percentage > 0 ? "text-orange-600" : "text-gray-400")}>
                        {b.percentage}%
                      </span>
                    </div>

                    <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden p-0.5 border border-gray-200/50">
                      <div
                        className="bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${b.percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {results.length > 0 && activeQuery && (
          <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-gray-700 bg-white/60 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/60 shadow-xs">
            <span>
              कुल परिणाम: <strong className="text-orange-600">{results.length}</strong>
            </span>
            <span className="text-gray-500 truncate max-w-[180px] sm:max-w-xs">
              खोज: &quot;{activeQuery}&quot;
            </span>
          </div>
        )}

        {results.length === 0 && activeQuery && (
          <div className="bg-white/80 backdrop-blur-xl p-8 sm:p-10 rounded-3xl border border-white text-center space-y-2 max-w-md mx-auto my-8 shadow-xl shadow-orange-500/5">
            <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mx-auto mb-3">
              <Search size={24} />
            </div>
            <p className="text-base font-bold text-gray-800">कोई चौपाई नहीं मिली</p>
            <p className="text-xs text-gray-500">
              कृपया दूसरा शब्द टाइप करें या Exact Match फ़िल्टर बंद करके देखें।
            </p>
          </div>
        )}

        {activeQuery && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {results.map((item, index) => (
              <ChaupaiCard
                key={item.id || index}
                item={item}
                index={index}
                query={activeQuery}
              />
            ))}
          </div>
        )}
      </main>
    </section>
  );
}