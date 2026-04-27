"use client";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import React, { useEffect, useRef, useState } from "react";

export const TextGenerateEffect = ({
  words,
  className,
  filter = true,
  duration = 0.5,
}: {
  words: string;
  className?: string;
  filter?: boolean;
  duration?: number;
}) => {
  const [scope, setScope] = useState<HTMLParagraphElement | null>(null);
  const wordsArray = words.split(" ");

  return (
    <motion.div
      ref={setScope}
      initial="hidden"
      animate="visible"
      className={cn("font-bold", className)}
    >
      {wordsArray.map((word, idx) => (
        <motion.span
          key={word + idx}
          className="inline-block mr-[0.25em]"
          variants={{
            hidden: { opacity: 0, filter: filter ? "blur(10px)" : "none" },
            visible: {
              opacity: 1,
              filter: filter ? "blur(0px)" : "none",
              transition: { duration, delay: idx * 0.08 },
            },
          }}
        >
          {word}
        </motion.span>
      ))}
    </motion.div>
  );
};
