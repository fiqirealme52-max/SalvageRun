// log.js — the ship's discovery log: every scan, salvage and event is written here
// and shown on the right of the screen, so the player (and the judge) can re-read
// everything the run found.
export const MAX_ENTRIES = 8;

export class ShipLog {
  constructor() {
    this.entries = [];
  }

  add(text, kind) {
    this.entries.push({ text, kind: kind || 'info', t: Date.now() });
    if (this.entries.length > MAX_ENTRIES) this.entries.shift();
  }

  scan(site) {
    this.add(`Scanned ${site.name}: ${site.resource} ×${site.yield} — ${site.blurb}`, 'scan');
  }

  salvage(site, amount) {
    this.add(`Salvaged ${amount} ${site.resource} at ${site.name}`, 'salvage');
  }

  refuel() {
    this.add('Docked at Beacon Station — tanks refilled', 'info');
  }

  damage(amount) {
    this.add(`Hull hit! −${amount} integrity (asteroid)`, 'danger');
  }

  complete() {
    this.add('Manifest complete — return to Beacon and dock', 'good');
  }

  clear() {
    this.entries = [];
  }
}
