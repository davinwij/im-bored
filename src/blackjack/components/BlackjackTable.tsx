"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useBjGame } from "../store/gameStore";
import { CardDeck } from "./CardDeck";
import { DealerArea } from "./DealerArea";
import { PlayerArea } from "./PlayerArea";
import { ResultBanner } from "./ResultBanner";

/** The rules printed on the felt, as on a real table. */
function TablePrint() {
  return (
    <svg className="bj-print" viewBox="0 0 600 130" aria-hidden="true">
      <path id="bj-arc-top" d="M40 22 Q300 128 560 22" fill="none" />
      <path id="bj-arc-bottom" d="M110 58 Q300 140 490 58" fill="none" />
      <text fontSize="30" fontStyle="italic" fontWeight="600">
        <textPath href="#bj-arc-top" startOffset="50%" textAnchor="middle">
          Blackjack pays 3 to 2
        </textPath>
      </text>
      <text fontSize="14" letterSpacing="1.5">
        <textPath href="#bj-arc-bottom" startOffset="50%" textAnchor="middle">
          Dealer must draw to 16 and stand on all 17s
        </textPath>
      </text>
    </svg>
  );
}

export function BlackjackTable() {
  const hands = useBjGame((s) => s.round?.hands.length ?? 1);
  const results = useBjGame((s) => (s.phase === "settled" ? s.results : null));
  const shuffled = useBjGame((s) => s.shuffled && s.phase === "dealing");

  return (
    <section className="bj-table" data-hands={hands} aria-label="Blackjack table">
      <CardDeck />
      <DealerArea />
      {/* The result appears over the printed rules, between the two sides. */}
      <div className="bj-middle">
        <TablePrint />
        <AnimatePresence>{results && <ResultBanner key="result" results={results} />}</AnimatePresence>
      </div>
      <PlayerArea />

      <AnimatePresence>
        {shuffled && (
          <motion.p
            className="bj-status absolute top-3 left-4 z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            Shuffling a new shoe…
          </motion.p>
        )}
      </AnimatePresence>
    </section>
  );
}
