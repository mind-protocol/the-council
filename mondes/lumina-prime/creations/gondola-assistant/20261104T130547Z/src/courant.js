const crypto = require('node:crypto');

function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function digest(value) {
  return crypto.createHash('sha256').update(typeof value === 'string' ? value : stable(value)).digest('hex');
}

function requiredText(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${field} est requis`);
  return value.trim();
}

class Courant {
  constructor({ clock = () => new Date(), timeoutMinutes = 60 } = {}) {
    this.clock = clock;
    this.timeoutMinutes = timeoutMinutes;
    this.transmissions = new Map();
    this.events = [];
    this.sequence = 0;
  }

  record(type, transmission, extra = {}) {
    const event = {
      sequence: ++this.sequence,
      at: this.clock().toISOString(),
      type,
      transmissionId: transmission.id,
      ...extra
    };
    event.proof = digest({ ...event, previousProof: this.events.at(-1)?.proof || null });
    this.events.push(event);
    return event;
  }

  dispatch({ from, to, route, payload, label = 'état' }) {
    from = requiredText(from, 'from');
    to = requiredText(to, 'to');
    route = requiredText(route, 'route');
    label = requiredText(label, 'label');
    if (payload === undefined) throw new Error('payload est requis');
    const sentAt = this.clock();
    const id = crypto.randomUUID();
    const transmission = {
      id, from, to, route, label,
      payloadHash: digest(payload),
      sentAt: sentAt.toISOString(),
      dueAt: new Date(sentAt.getTime() + this.timeoutMinutes * 60_000).toISOString(),
      status: 'in_transit',
      receivedAt: null,
      receiptProof: null
    };
    this.transmissions.set(id, transmission);
    this.record('dispatch', transmission, { route, from, to, payloadHash: transmission.payloadHash });
    return { ...transmission };
  }

  acknowledge(id, payload) {
    const transmission = this.transmissions.get(id);
    if (!transmission) throw new Error('transmission inconnue');
    if (transmission.status !== 'in_transit') throw new Error(`transmission déjà close: ${transmission.status}`);
    const receivedHash = digest(payload);
    transmission.receivedAt = this.clock().toISOString();
    transmission.status = receivedHash === transmission.payloadHash ? 'delivered' : 'corrupted';
    const event = this.record('acknowledgement', transmission, { receivedHash, matched: transmission.status === 'delivered' });
    transmission.receiptProof = event.proof;
    return { ...transmission };
  }

  inspect() {
    const now = this.clock();
    for (const transmission of this.transmissions.values()) {
      if (transmission.status === 'in_transit' && now >= new Date(transmission.dueAt)) {
        transmission.status = 'lost';
        this.record('timeout', transmission, { dueAt: transmission.dueAt });
      }
    }
    return this.map();
  }

  map() {
    const transmissions = [...this.transmissions.values()].map((item) => ({ ...item }));
    const routes = {};
    for (const item of transmissions) {
      const key = `${item.from} → ${item.to} · ${item.route}`;
      routes[key] ||= { route: key, total: 0, inTransit: 0, delivered: 0, corrupted: 0, lost: 0 };
      routes[key].total += 1;
      const field = { in_transit: 'inTransit', delivered: 'delivered', corrupted: 'corrupted', lost: 'lost' }[item.status];
      routes[key][field] += 1;
    }
    return { generatedAt: this.clock().toISOString(), timeoutMinutes: this.timeoutMinutes, routes: Object.values(routes), transmissions };
  }

  export() {
    return { version: 1, timeoutMinutes: this.timeoutMinutes, transmissions: [...this.transmissions.values()], events: this.events };
  }

  import(data) {
    if (!data || data.version !== 1 || !Array.isArray(data.transmissions) || !Array.isArray(data.events)) return;
    this.timeoutMinutes = data.timeoutMinutes || this.timeoutMinutes;
    this.transmissions = new Map(data.transmissions.map((item) => [item.id, item]));
    this.events = data.events;
    this.sequence = Math.max(0, ...this.events.map((event) => event.sequence || 0));
  }
}

module.exports = { Courant, digest };
