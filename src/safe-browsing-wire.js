const threatNames = [null, 'MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'];

function reader(bytes) {
  let offset = 0;
  const take = length => {
    if (length > bytes.length - offset) throw new Error('Truncated Safe Browsing response');
    const value = bytes.subarray(offset, offset + length);
    offset += length;
    return value;
  };
  return {
    get done() { return offset === bytes.length; },
    take,
    number() {
      let value = 0;
      for (let shift = 0; shift <= 49; shift += 7) {
        const byte = take(1)[0];
        value += (byte & 127) * 2 ** shift;
        if (!(byte & 128) && Number.isSafeInteger(value)) return value;
      }
      throw new Error('Invalid Safe Browsing numeric field');
    },
  };
}

function* fields(bytes) {
  const input = reader(bytes);
  while (!input.done) {
    const tag = input.number();
    const field = Math.floor(tag / 8);
    const wire = tag % 8;
    if (!field) throw new Error('Invalid Safe Browsing field');
    if (wire === 0) yield [field, wire, input.number()];
    else if (wire === 2) yield [field, wire, input.take(input.number())];
    else if (wire === 1 || wire === 5) input.take(wire === 1 ? 8 : 4);
    else throw new Error('Unsupported Safe Browsing wire format');
  }
}

function threatTypes(bytes) {
  const types = [];
  for (const [field, wire, value] of fields(bytes)) {
    if (field !== 2) continue;
    if (wire === 0) types.push(value);
    if (wire === 2) {
      const packed = reader(value);
      while (!packed.done) types.push(packed.number());
    }
  }
  return types.map(type => threatNames[type]).filter(Boolean);
}

function duration(bytes) {
  let seconds = 0;
  let nanos = 0;
  for (const [field, wire, value] of fields(bytes)) {
    if (wire === 0 && field === 1) seconds = value;
    if (wire === 0 && field === 2) nanos = value;
  }
  if (nanos > 999_999_999) throw new Error('Invalid Safe Browsing cache duration');
  return nanos ? `${seconds}.${String(nanos).padStart(9, '0')}s` : `${seconds}s`;
}

export function decodeSafeBrowsing(bytes) {
  const threats = [];
  let cacheDuration;
  for (const [field, wire, value] of fields(bytes)) {
    if (field === 1 && wire === 2) threats.push({ threatTypes: threatTypes(value) });
    if (field === 2 && wire === 2) cacheDuration = duration(value);
  }
  if (cacheDuration === undefined) throw new Error('Missing Safe Browsing cache duration');
  return { threats, cacheDuration };
}
