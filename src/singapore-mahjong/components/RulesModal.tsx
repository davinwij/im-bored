"use client";

import { Modal } from "@/components/Modal";

export function RulesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="mj-rules-title">
      <div className="mj-dialog">
        <h2 id="mj-rules-title">How to play</h2>
        <p>
          Be the first to complete a hand of four sets and a pair. A set is a <b>Chow</b> (three in a row in one suit), a{" "}
          <b>Pong</b> (three alike) or a <b>Kong</b> (four alike).
        </p>
        <h3>A turn</h3>
        <p>Draw a tile, then discard one. Tap a tile to lift it, then tap it again or press Discard.</p>
        <h3>Claiming a discard</h3>
        <ul>
          <li>
            <b>Hu</b> wins the hand, from anyone.
          </li>
          <li>
            <b>Pong</b> or <b>Kong</b> takes it from anyone, and beats Chow.
          </li>
          <li>
            <b>Chow</b> only from the player just before you.
          </li>
        </ul>
        <h3>Bonus tiles</h3>
        <p>Flowers are set aside and replaced at once. Those matching your seat number score.</p>
        <h3>Tai</h3>
        <p>
          A hand needs at least the minimum Tai to win. Dragon and wind triplets, flowers, all triplets, one suit, drawing
          the winning tile yourself and keeping your hand concealed all count. Each extra Tai doubles the points.
        </p>
      </div>
    </Modal>
  );
}
