"use client";

export function PrintCard() {
  return <button type="button" className="button mt-5" onClick={() => window.print()}>Print the card</button>;
}
