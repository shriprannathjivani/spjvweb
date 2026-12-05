"use client";

import Link from "next/link"
import { Button } from "@/components/ui/button";
import Testimonials from "@/public/Testimonials.json";
import Lottie from "lottie-react";
import React from "react";
import { useState } from "react"
import { satgurus } from "@/lib/satguru-data"
import useEmblaCarousel from "embla-carousel-react"
import Image from "@/components/BaseImage";
import {
  Carousel,
  CarouselContent,
  CarouselApi,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { CarouselDots } from "@/components/carousel-dots";
import { QuoteIcon } from "lucide-react";
import { Ripple } from "@/components/ui/ripple"
import { TextAnimate } from "@/components/ui/text-animate";
import { motion } from "framer-motion";



export default function nijanandJourney() {


  return (

    <div className="relative max-w-370 mx-auto px-4 lg:px-8 py-10 overflow-hidden pt-0 text-center font-arya ">
      <div className=" relative flex h-125 w-full flex-col items-center justify-center ">
        <h2 className="text-4xl flex flex-row font-semibold tracking-tight text-balance text-orange-500 sm:text-5xl">
          <TextAnimate animation="blurInUp" startOnView delay={0.3}>
            निजानंद
          </TextAnimate>{"    "}
          <span className="text-black pl-2">
            <TextAnimate animation="blurInUp" startOnView delay={0.5}>
              यात्रा
            </TextAnimate>
          </span>
        </h2>
        <TextAnimate animation="blurInUp" by="line"
          delay={0.3}
          segmentClassName="block" startOnView className="mt-4 text-muted-foreground text-xl  mb-12">
          {`जिनके शब्द, विचार और दृष्टिकोण, इस दुनिया को निरंतर पहले से बेहतर बना रहे हैं। \nवे जिनकी लेखनी, वाणी और सोच इस संसार को और सुख-शीतल बना रही है।`}
        </TextAnimate>
        <Ripple />
      </div>


    </div>
  );
}